// app/api/parse-cv/route.ts
import { NextRequest, NextResponse } from 'next/server';
import mammoth from 'mammoth';
// @ts-ignore pdf2json types omit constructor args
import PDFParser from 'pdf2json';

export const runtime = 'nodejs';
export const maxDuration = 30;

const MAX_FILE_SIZE = 3.5 * 1024 * 1024;

function normalizeResumeText(raw: string): string {
  return raw
    .replace(/\u0000/g, ' ')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t\f\v]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function hasReadableResumeText(text: string): boolean {
  const cleaned = text
    .replace(/scanned\s+(?:with|by)\s+(?:camscanner|tapscanner|adobe\s+scan|kaagaz|vflat)/gi, '')
    .replace(/[^a-zA-Z0-9]/g, '');
  return cleaned.length >= 40;
}

function safeDecode(token: string): string {
  try {
    return decodeURIComponent(token);
  } catch {
    return token;
  }
}

function extractPdfWithPdf2Json(buffer: Buffer): Promise<string> {
  return new Promise((resolve, reject) => {
    const ParserCtor =
      (PDFParser as unknown as { default?: new (ctx: null, needRawText: number) => any })?.default ||
      (PDFParser as unknown as new (ctx: null, needRawText: number) => any);

    const pdfParser = new ParserCtor(null, 1);
    let settled = false;

    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        pdfParser.removeAllListeners?.();
        pdfParser.destroy?.();
      } catch {
        // ignore cleanup error
      }
      fn();
    };

    const timer = setTimeout(() => {
      finish(() => reject(new Error('PDF parsing timed out.')));
    }, 12000);

    pdfParser.on('pdfParser_dataError', (errData: { parserError?: unknown }) => {
      finish(() => reject(new Error(String(errData?.parserError || 'Failed to parse PDF.'))));
    });

    pdfParser.on('pdfParser_dataReady', (pdfData: any) => {
      finish(() => {
        try {
          const pages = Array.isArray(pdfData?.Pages) ? pdfData.Pages : [];
          let fullText = '';

          for (const page of pages) {
            const texts = Array.isArray(page?.Texts) ? page.Texts : [];
            const sorted = [...texts].sort((a: any, b: any) => {
              const yDiff = (a?.y ?? 0) - (b?.y ?? 0);
              if (Math.abs(yDiff) > 0.35) return yDiff;
              return (a?.x ?? 0) - (b?.x ?? 0);
            });

            let lastY: number | null = null;
            let pageText = '';
            for (const item of sorted) {
              const y = typeof item?.y === 'number' ? item.y : null;
              if (lastY !== null && y !== null && Math.abs(y - lastY) > 0.35) {
                pageText += '\n';
              }
              const runs = Array.isArray(item?.R) ? item.R : [];
              const chunk = runs.map((r: any) => safeDecode(String(r?.T || ''))).join('');
              if (chunk) pageText += chunk + ' ';
              if (y !== null) lastY = y;
            }
            fullText += pageText + '\n\n';
          }

          const structured = normalizeResumeText(fullText);
          if (hasReadableResumeText(structured)) {
            resolve(structured);
            return;
          }

          const rawFallback =
            typeof pdfParser.getRawTextContent === 'function'
              ? normalizeResumeText(String(pdfParser.getRawTextContent() || ''))
              : '';

          resolve(rawFallback.length >= structured.length ? rawFallback : structured);
        } catch (err) {
          reject(err);
        }
      });
    });

    try {
      pdfParser.parseBuffer(buffer);
    } catch (err) {
      finish(() => reject(err));
    }
  });
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json({ success: false, error: 'Missing resume file.' }, { status: 400 });
    }
    if (file.size === 0) {
      return NextResponse.json({ success: false, error: 'Uploaded file is empty.' }, { status: 400 });
    }
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { success: false, error: 'File exceeds the 3.5MB limit. Please upload a smaller PDF or DOCX.' },
        { status: 400 }
      );
    }

    const rawAb = await file.arrayBuffer();
    let buffer: Buffer = Buffer.from(rawAb);
    if (buffer.byteOffset !== 0 || buffer.byteLength !== buffer.buffer.byteLength) {
      const copy = new Uint8Array(buffer.byteLength);
      copy.set(buffer);
      buffer = Buffer.from(copy.buffer, 0, copy.byteLength);
    }

    const fileName = (file.name || '').toLowerCase();
    const mime = (file.type || '').toLowerCase();

    const isLegacyDoc =
      (buffer.length >= 4 &&
        buffer[0] === 0xd0 &&
        buffer[1] === 0xcf &&
        buffer[2] === 0x11 &&
        buffer[3] === 0xe0) ||
      (fileName.endsWith('.doc') && !fileName.endsWith('.docx'));

    if (isLegacyDoc) {
      return NextResponse.json(
        {
          success: false,
          error: 'Old .doc format is not supported. Please save your resume as PDF or .docx and try again.',
        },
        { status: 400 }
      );
    }

    const isPdf =
      (buffer.length >= 4 &&
        buffer[0] === 0x25 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x44 &&
        buffer[3] === 0x46) ||
      fileName.endsWith('.pdf') ||
      mime.includes('pdf');

    const isDocx =
      (buffer.length >= 4 &&
        buffer[0] === 0x50 &&
        buffer[1] === 0x4b &&
        buffer[2] === 0x03 &&
        buffer[3] === 0x04) ||
      fileName.endsWith('.docx') ||
      mime.includes('wordprocessingml');

    let text = '';
    if (isPdf) {
      text = await extractPdfWithPdf2Json(buffer);
    } else if (isDocx) {
      const result = await mammoth.extractRawText({ buffer });
      text = normalizeResumeText(result.value || '');
    } else {
      return NextResponse.json(
        { success: false, error: 'Unsupported format. Please upload a PDF or DOCX resume.' },
        { status: 400 }
      );
    }

    if (!hasReadableResumeText(text)) {
      return NextResponse.json(
        {
          success: false,
          error: 'This PDF looks like a photo or scanned image (no selectable text). Please upload a text-based PDF or DOCX.',
        },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true, text });
  } catch (err) {
    console.error('Server CV parse error:', err);
    return NextResponse.json(
      {
        success: false,
        error: 'Could not read this resume file. Please re-save it as a standard PDF or DOCX and try again.',
      },
      { status: 400 }
    );
  }
}