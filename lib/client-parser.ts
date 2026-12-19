// lib/client-parser.ts
import { db } from './dexie';

const MAX_FILE_SIZE = 3.5 * 1024 * 1024; // 3.5MB (safe under Vercel's 4.5MB limit)

async function hashText(text: string): Promise<string> {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const data = new TextEncoder().encode(text);
      const buf = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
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

function getOrCreateSessionId(): string {
  try {
    let sessionId = localStorage.getItem('session_id') || '';
    if (!sessionId || sessionId.length < 10) {
      sessionId = generateSessionId();
      localStorage.setItem('session_id', sessionId);
    }
    return sessionId;
  } catch {
    return generateSessionId();
  }
}

export async function buildParsedResumeFromText(rawText: string, fileName = 'pasted-resume.txt') {
  const cleanText = rawText
    .replace(/\u0000/g, ' ')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t\f\v]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (cleanText.length < 40) {
    throw new Error('Please provide more resume text (at least 40 characters).');
  }

  return {
    text: cleanText,
    hash: await hashText(cleanText),
    sessionId: getOrCreateSessionId(),
    fileName,
  };
}

export async function parseFileLocally(file: File) {
  if (!file || file.size === 0) {
    throw new Error('This file looks empty or not fully downloaded. Save it to your phone and try again.');
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new Error('File is larger than 3.5MB. Please upload a smaller PDF or DOCX.');
  }

  const lowerName = (file.name || '').toLowerCase();
  const mime = (file.type || '').toLowerCase();
  if (lowerName.endsWith('.doc') && !lowerName.endsWith('.docx')) {
    throw new Error('Old .doc format is not supported. Save your resume as PDF or .docx and try again.');
  }
  if (mime.startsWith('image/')) {
    throw new Error('Image files cannot be read. Please upload a text-based PDF or DOCX resume.');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  let text = '';

  try {
    const formData = new FormData();
    const safeName = lowerName.endsWith('.docx') ? 'resume.docx' : lowerName.endsWith('.pdf') ? 'resume.pdf' : 'resume.bin';
    formData.append('file', file, safeName);

    const res = await fetch('/api/parse-cv', {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });

    if (res.status === 413) {
      throw new Error('File is too large. Please upload a PDF or DOCX under 3.5MB.');
    }

    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success || typeof data?.text !== 'string') {
      throw new Error(
        data?.error || 'Could not read this resume. Please upload a text-based PDF or DOCX.'
      );
    }

    text = data.text.trim();
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Reading your resume timed out on this connection. Please tap retry.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }

  const parsed = await buildParsedResumeFromText(text, file.name || 'resume.pdf');

  // Non-blocking IndexedDB save (never hangs Safari Private Mode / WebViews)
  try {
    Promise.resolve(
      db.files.add({
        sessionId: parsed.sessionId,
        fileName: parsed.fileName,
        fileBlob: file,
        uploadedAt: new Date(),
      })
    ).catch(() => {});
  } catch {
    // ignore
  }

  return parsed;
}