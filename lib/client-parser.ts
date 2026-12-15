// lib/client-parser.ts
import * as pdfjsLib from 'pdfjs-dist';
import mammoth from 'mammoth';
import { db } from './dexie';
// ✅ getSessionId import removed as we now use the universal generateSessionId()

// Primary CDN (matches exact installed pdfjs-dist version)
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

// Safe SHA-256 Hashing with pure-JS fallback (works in WebViews & older mobile browsers)
async function hashText(text: string): Promise<string> {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const encoder = new TextEncoder();
      const data = encoder.encode(text);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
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

// ✅ UNIVERSAL SESSION ID GENERATOR (Works on ALL browsers including old mobile browsers)
function generateSessionId(): string {
  try {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
  } catch (e) {
    // crypto.randomUUID not available
  }
  // Fallback for older browsers (Safari < 15.4, old Android browsers, etc.)
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export async function parseFileLocally(file: File) {
  const fileName = file.name.toLowerCase();
  const mime = (file.type || '').toLowerCase();
  let text = '';

  if (file.size > 5 * 1024 * 1024) {
    throw new Error('File is larger than 5MB. Please upload a smaller PDF or DOCX.');
  }

  const isPdf = fileName.endsWith('.pdf') || mime === 'application/pdf';
  const isDocx =
    fileName.endsWith('.docx') ||
    mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  const isLegacyDoc = fileName.endsWith('.doc') && !fileName.endsWith('.docx');

  if (isLegacyDoc) {
    throw new Error('Old .doc format is not supported. Please save as PDF or .docx and upload again.');
  }

  if (isPdf) {
    const arrayBuffer = await file.arrayBuffer();
    let pdf;
    try {
      const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
      pdf = await loadingTask.promise;
    } catch {
      // Retry with fallback CDN if unpkg is blocked
      pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;
      const retryTask = pdfjsLib.getDocument({ data: arrayBuffer });
      pdf = await retryTask.promise;
    }

    let fullText = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map((item: any) => item.str).join(' ');
      fullText += pageText + '\n';
    }
    text = fullText;
  } else if (isDocx) {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer });
      text = result.value;
    } catch {
      throw new Error('Could not read this Word file. Please save it as a PDF and try again.');
    }
  } else {
    throw new Error('Unsupported file format. Please upload PDF or DOCX.');
  }

  const cleanText = text.replace(/\s+/g, ' ').trim();

  if (cleanText.length < 50) {
    throw new Error('This file looks like a scanned image or is empty. Please upload a text-based PDF or DOCX.');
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

  // Non-blocking IndexedDB save (never aborts upload if blocked in Private Mode)
  try {
    await db.files.add({
      sessionId,
      fileName: file.name,
      fileBlob: file,
      uploadedAt: new Date()
    });
  } catch (dbErr) {
    console.warn('IndexedDB save skipped (non-critical):', dbErr);
  }

  return {
    text: cleanText,
    hash: textHash,
    sessionId,
    fileName: file.name
  };
}