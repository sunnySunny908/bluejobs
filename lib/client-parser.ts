// lib/client-parser.ts
import mammoth from 'mammoth';
import { db } from './dexie';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

// Safe SHA-256 Hashing with pure-JS fallback (works in WebViews & older mobile browsers)
async function hashText(text: string): Promise<string> {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const encoder = new TextEncoder();
      const data = encoder.encode(text);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    // Fallback below
  }
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(16, '0');
}

// Universal Session ID generator (works on all mobile browsers & WebViews)
function generateSessionId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {
    // Fallback below
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// Polyfill Promise.withResolvers for older iOS Safari / Android WebViews
function ensurePromiseWithResolvers() {
  const P = Promise as unknown as {
    withResolvers?: <T>() => {
      promise: Promise<T>;
      resolve: (value: T | PromiseLike<T>) => void;
      reject: (reason?: unknown) => void;
    };
  };
  if (typeof P.withResolvers !== 'function') {
    P.withResolvers = <T>() => {
      let resolve!: (value: T | PromiseLike<T>) => void;
      let reject!: (reason?: unknown) => void;
      const promise = new Promise<T>((res, rej) => {
        resolve = res;
        reject = rej;
      });
      return { promise, resolve, reject };
    };
  }
}

// Preserve newlines so section-aware CV matching (CERTIFICATIONS / ACADEMIC PROJECTS) works
function normalizeResumeText(raw: string): string {
  return raw
    .replace(/\u0000/g, ' ')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t\f\v]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function withTimeout<T>(promise: Promise<T>, ms: number, errorMessage: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(errorMessage)), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

// Works even on older mobile WebViews lacking file.arrayBuffer()
function readFileAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  if (typeof file.arrayBuffer === 'function') {
    return file.arrayBuffer();
  }
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(new Error('Could not read file from your device.'));
    reader.readAsArrayBuffer(file);
  });
}

// Detects file type from magic bytes first (handles extensionless Android/WhatsApp files)
function detectFileKind(file: File, buffer: ArrayBuffer): 'pdf' | 'docx' | 'legacy_doc' | 'unknown' {
  const bytes = new Uint8Array(buffer.slice(0, 8));
  const fileName = (file.name || '').toLowerCase();
  const mime = (file.type || '').toLowerCase();

  // %PDF-
  if (bytes.length >= 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
    return 'pdf';
  }
  // PK.. (ZIP archive used by .docx)
  if (bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
    return 'docx';
  }
  // D0 CF 11 E0 (OLE2 binary used by legacy .doc)
  if (bytes.length >= 4 && bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0) {
    return 'legacy_doc';
  }

  if (fileName.endsWith('.pdf') || mime === 'application/pdf' || mime === 'application/x-pdf') {
    return 'pdf';
  }
  if (
    fileName.endsWith('.docx') ||
    mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return 'docx';
  }
  if (fileName.endsWith('.doc') || mime === 'application/msword') {
    return 'legacy_doc';
  }
  return 'unknown';
}

async function extractPdfWithPdfJs(rawBuffer: ArrayBuffer): Promise<string> {
  ensurePromiseWithResolvers();
  const pdfjsLib = await import('pdfjs-dist');

  // Same-origin worker first (zero CORS/CDN blocks), CDN as backup
  const workerCandidates = [
    '/pdf.worker.min.mjs',
    `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`,
  ];

  let lastError: unknown = null;

  for (const workerSrc of workerCandidates) {
    let loadingTask: { promise: Promise<any>; destroy?: () => Promise<void> } | null = null;
    try {
      pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;
      // Always pass a fresh sliced copy so worker transfer never detaches rawBuffer
      const params = {
        data: new Uint8Array(rawBuffer.slice(0)),
        isEvalSupported: false,
        disableFontFace: true,
        useSystemFonts: true,
        verbosity: 0,
      } as Parameters<typeof pdfjsLib.getDocument>[0];

      loadingTask = pdfjsLib.getDocument(params);
      const pdf = await withTimeout(loadingTask.promise, 5500, 'PDF worker timed out');

      let fullText = '';
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        let pageText = '';
        let lastY: number | null = null;

        for (const item of textContent.items as Array<{
          str?: string;
          hasEOL?: boolean;
          transform?: number[];
        }>) {
          if (typeof item?.str !== 'string') continue;
          const y = Array.isArray(item.transform) ? item.transform[5] : null;
          if (lastY !== null && y !== null && Math.abs(y - lastY) > 4 && !pageText.endsWith('\n')) {
            pageText += '\n';
          }
          pageText += item.str + (item.hasEOL ? '\n' : ' ');
          if (y !== null) lastY = y;
        }
        fullText += pageText + '\n\n';
      }

      try {
        await pdf.destroy?.();
      } catch {
        // Ignore cleanup failure
      }

      const normalized = normalizeResumeText(fullText);
      if (normalized.length >= 20) return normalized;
    } catch (err) {
      lastError = err;
      try {
        await loadingTask?.destroy?.();
      } catch {
        // Ignore cleanup failure
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Client-side PDF parsing failed');
}

async function parseOnServer(file: File): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 11000);
  try {
    const formData = new FormData();
    formData.append('file', file, file.name || 'resume.pdf');

    const res = await fetch('/api/parse-cv', {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });

    if (res.status === 413) {
      throw new Error('This file is too large for fallback parsing. Please compress it under 4MB and try again.');
    }

    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success || typeof data?.text !== 'string') {
      throw new Error(data?.error || 'Could not extract readable text from this file.');
    }

    return normalizeResumeText(data.text);
  } finally {
    clearTimeout(timer);
  }
}

export async function parseFileLocally(file: File) {
  if (!file || file.size === 0) {
    throw new Error('This file appears empty or not fully downloaded. Please save it to your phone and try again.');
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new Error('File is larger than 5MB. Please upload a smaller PDF or DOCX.');
  }

  const rawBuffer = await readFileAsArrayBuffer(file);
  const kind = detectFileKind(file, rawBuffer);

  if (kind === 'legacy_doc') {
    throw new Error('Old .doc format is not supported. Please save your resume as PDF or .docx and upload again.');
  }
  if (kind === 'unknown') {
    throw new Error('Unsupported file format. Please upload a PDF or DOCX resume.');
  }

  let cleanText = '';

  if (kind === 'pdf') {
    try {
      cleanText = await extractPdfWithPdfJs(rawBuffer);
    } catch {
      cleanText = '';
    }

    // Automatic server-side fallback for WhatsApp/Safari/WebView worker failures or CMap-heavy PDFs
    if (cleanText.length < 50) {
      try {
        const serverText = await parseOnServer(file);
        if (serverText.length >= cleanText.length) {
          cleanText = serverText;
        }
      } catch (serverErr) {
        if (cleanText.length < 20) {
          const msg = serverErr instanceof Error ? serverErr.message : '';
          throw new Error(
            msg || 'Could not read this PDF on your browser. Try saving as DOCX or opening in Chrome/Safari.'
          );
        }
      }
    }
  } else if (kind === 'docx') {
    try {
      const result = await mammoth.extractRawText({ arrayBuffer: rawBuffer.slice(0) });
      cleanText = normalizeResumeText(result.value || '');
    } catch {
      cleanText = '';
    }

    if (cleanText.length < 50) {
      try {
        cleanText = await parseOnServer(file);
      } catch {
        throw new Error('Could not read this Word file. Please save it as a PDF and try again.');
      }
    }
  }

  if (cleanText.length < 50) {
    throw new Error(
      'This file looks like a scanned image or is empty. Please upload a text-based PDF or DOCX.'
    );
  }

  const textHash = await hashText(cleanText);

  // Safe localStorage access (never crashes in Private Mode / WebViews)
  let sessionId = '';
  try {
    sessionId = localStorage.getItem('session_id') || '';
    if (!sessionId || sessionId.length < 10) {
      sessionId = generateSessionId();
      localStorage.setItem('session_id', sessionId);
    }
  } catch {
    sessionId = generateSessionId();
  }

  // Strictly non-blocking IndexedDB write (never awaited — prevents iOS Safari/WebView hangs)
  try {
    Promise.resolve(
      db.files.add({
        sessionId,
        fileName: file.name || (kind === 'pdf' ? 'resume.pdf' : 'resume.docx'),
        fileBlob: file,
        uploadedAt: new Date(),
      })
    ).catch((dbErr) => {
      console.warn('IndexedDB save skipped (non-critical):', dbErr);
    });
  } catch {
    // Ignore synchronous IndexedDB errors
  }

  return {
    text: cleanText,
    hash: textHash,
    sessionId,
    fileName: file.name || (kind === 'pdf' ? 'resume.pdf' : 'resume.docx'),
  };
}