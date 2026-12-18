// app/api/parse-cv/route.ts
import { NextRequest, NextResponse } from 'next/server';
import mammoth from 'mammoth';
// @ts-ignore pdf2json types vary across releases
import PDFParser from 'pdf2json';

export const runtime = 'nodejs';
export const maxDuration = 30;

const MAX_FILE_SIZE = 5 * 1024 * 1024;

function normalizeResumeText(raw: string): string {
  return raw
    .replace(/\u0000/g, ' ')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t\f\v]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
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
    const ParserCtor = (PDFParser as unknown as { default?: new () => any })?.default || (PDFParser as unknown as new () => any);
    const pdfParser = new ParserCtor();

    const timer = setTimeout(() => {
      try {
        pdfParser.removeAllListeners?.();
      } catch {
        // ignore
      }
      reject(new Error('Server PDF parsing timed out'));
    }, 10000);

    pdfParser.on('pdfParser_dataError', (errData: { parserError?: unknown }) => {
      clearTimeout(timer);
      try {
        pdfParser.removeAllListeners?.();
      } catch {
        // ignore
      }
      reject(new Error(String(errData?.parserError || 'Failed to parse PDF')));
    });

    pdfParser.on('pdfParser_dataReady', (pdfData: any) => {
      clearTimeout(timer);
      try {
        pdfParser.removeAllListeners?.();
      } catch {
        // ignore
      }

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

        const cleaned = normalizeResumeText(fullText);
        if (cleaned.length >= 20) {
          resolve(cleaned);
          return;
        }

        const rawFallback =
          typeof pdfParser.getRawTextContent === 'function'
            ? normalizeResumeText(String(pdfParser.getRawTextContent() || ''))
            : '';
        resolve(rawFallback);
      } catch (err) {
        reject(err);
      }
    });

    pdfParser.parseBuffer(buffer);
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
        { success: false, error: 'File exceeds the 5MB limit.' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const fileName = (file.name || '').toLowerCase();
    const mime = (file.type || '').toLowerCase();

    const isPdf =
      (buffer.length >= 4 && buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46) ||
      fileName.endsWith('.pdf') ||
      mime.includes('pdf');
    const isDocx =
      (buffer.length >= 4 && buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04) ||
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

    if (text.length < 50) {
      return NextResponse.json(
        {
          success: false,
          error: 'This file looks like a scanned image or contains no selectable text. Please upload a text-based PDF or DOCX.',
        },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true, text });
  } catch (err) {
    console.error('Server CV parse error:', err);
    return NextResponse.json(
      { success: false, error: 'Could not read this resume file. Please save it as a standard PDF or DOCX and try again.' },
      { status: 500 }
    );
  }
}