import { NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb, PDFFont, PDFPage } from "pdf-lib";

interface TailoredCV {
  name: string;
  contact: string;
  summary: string;
  skills: string[];
  experience: {
    role: string;
    company: string;
    duration: string;
    bullets: string[];
  }[];
  education: string[];
}

function sanitize(str: string): string {
  return String(str || "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2022/g, "*")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanJsonResponse(raw: string): string {
  return raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
}

// Smart section-aware parser that works even when cvText is a single continuous line
function parseCvLocallyFallback(
  cvText: string,
  cvData: { name?: string; contact?: string },
  companyName: string,
  jobTitle: string,
  jobKeywords: string[]
): TailoredCV {
  const flat = sanitize(cvText);

  // 1. Extract Contact Info
  const email = flat.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/)?.[0] || cvData?.contact || "";
  const phone = flat.match(/(?:\+?\d{1,3}[\s-]?)?\d{4,5}[\s-]?\d{2,3}[\s-]?\d{3,4}/)?.[0]?.trim() || "";
  const linkedin = flat.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i)?.[0] || "";
  const location = flat.match(/\b(Noida|Delhi|Gurgaon|Gurugram|Mumbai|Bangalore|Bengaluru|Hyderabad|Pune|Chennai|Kolkata|India)\b(?:,\s*India)?/i)?.[0] || "";

  const contact = [email, phone, location, linkedin].filter(Boolean).join("  |  ") || "Contact details on file";

  // 2. Extract Name (text before email or first 2-3 capitalized words)
  let name = cvData?.name && cvData.name !== "Candidate" ? cvData.name : "";
  if (!name && email) {
    const beforeEmail = flat.split(email)[0].trim();
    if (beforeEmail.length > 2 && beforeEmail.length < 40) name = beforeEmail;
  }
  if (!name) name = "Candidate";

  // 3. Slice into sections using common resume headings
  const extractSection = (startPattern: RegExp, endPattern: RegExp): string => {
    const startMatch = flat.match(startPattern);
    if (!startMatch || startMatch.index === undefined) return "";
    const afterStart = flat.slice(startMatch.index + startMatch[0].length);
    const endMatch = afterStart.match(endPattern);
    return (endMatch && endMatch.index !== undefined ? afterStart.slice(0, endMatch.index) : afterStart).trim();
  };

  const summaryRaw = extractSection(
    /\b(?:Professional\s+Summary|Summary|Profile|Career\s+Objective)\b[:\-\s]*/i,
    /\b(?:Core\s+Skills|Key\s+Skills|Skills|Core\s+Competencies|Technical\s+Skills|Professional\s+Experience|Work\s+Experience|Experience)\b/i
  );

  const skillsRaw = extractSection(
    /\b(?:Core\s+Skills|Key\s+Skills|Technical\s+Skills|Core\s+Competencies|Skills)\b[:\-\s]*/i,
    /\b(?:Professional\s+Experience|Work\s+Experience|Employment\s+History|Experience|Education)\b/i
  );

  const expRaw = extractSection(
    /\b(?:Professional\s+Experience|Work\s+Experience|Employment\s+History|Experience)\b[:\-\s]*/i,
    /\b(?:Education|Academic\s+Qualification|Certifications|Projects)\b/i
  );

  const eduRaw = extractSection(
    /\b(?:Education|Academic\s+Qualification)\b[:\-\s]*/i,
    /\b(?:Certifications|Languages|Hobbies|Declaration|References|$)\b/i
  );

  // 4. Tailor Summary
  const topKeywords = jobKeywords.filter(Boolean).slice(0, 4);
  const summary = summaryRaw
    ? `${summaryRaw} Uniquely aligned for the ${jobTitle} role at ${companyName}${topKeywords.length ? `, bringing hands-on expertise in ${topKeywords.join(", ")}` : ""}.`
    : `Results-driven professional applying for the ${jobTitle} role at ${companyName}, with proven expertise in ${topKeywords.join(", ") || "core operations"}.`;

  // 5. Merge Real CV Skills + Target Job Keywords (deduplicated)
  const parsedSkills = skillsRaw
    ? skillsRaw
        .split(/[,|•;]|\s{2,}/)
        .map((s) => s.replace(/^(?:Tools|Taxation Forms)\s*[-:]\s*/i, "").trim())
        .filter((s) => s.length > 1 && s.length < 45)
    : [];

  const mergedSkills = Array.from(
    new Set([
      ...jobKeywords.map((k) => k.charAt(0).toUpperCase() + k.slice(1)),
      ...parsedSkills,
    ])
  ).slice(0, 14);

  // 6. Parse Experience Entries (Role | Company, Date - Date)
  const experience: TailoredCV["experience"] = [];
  if (expRaw) {
    // Split on patterns like "Role | Company, Month Year - Month Year/Present/Till date"
    const roleRegex = /([A-Za-z0-9()/\-\s&]+?)\s*\|\s*([A-Za-z0-9().,\s&]+?),\s*((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}\s*-\s*(?:Present|Till\s*date|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}))/gi;
    const matches = Array.from(expRaw.matchAll(roleRegex));

    if (matches.length > 0) {
      matches.forEach((m, idx) => {
        const startIdx = (m.index ?? 0) + m[0].length;
        const endIdx = idx + 1 < matches.length ? (matches[idx + 1].index ?? expRaw.length) : expRaw.length;
        const body = expRaw
          .slice(startIdx, endIdx)
          .replace(/^(?:Role\s+and\s+Responsibilit(?:y|ies)|Responsibilities)\s*[-:]?\s*/i, "")
          .trim();

        const bullets = body
          .split(/(?<=[.!?])\s+/)
          .map((s) => s.trim())
          .filter((s) => s.length > 12)
          .slice(0, 6);

        experience.push({
          role: m[1].trim(),
          company: m[2].trim(),
          duration: m[3].trim(),
          bullets: bullets.length > 0 ? bullets : [body],
        });
      });
    } else {
      const bullets = expRaw
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 15)
        .slice(0, 8);
      experience.push({
        role: jobTitle,
        company: "Professional Experience",
        duration: "",
        bullets,
      });
    }
  }

  // 7. Parse Education
  const education = eduRaw
    ? [eduRaw.replace(/^[-:\s]+/, "").trim()]
    : [];

  return {
    name,
    contact,
    summary,
    skills: mergedSkills.length > 0 ? mergedSkills : ["Payroll", "Compliance", "Documentation"],
    experience,
    education,
  };
}

// AI-powered tailoring (supports Gemini, OpenAI, or Groq via env vars)
async function tailorWithAI(
  cvText: string,
  companyName: string,
  jobTitle: string,
  jobDescription: string,
  jobKeywords: string[]
): Promise<TailoredCV | null> {
  const prompt = `You are an expert ATS resume writer. Rewrite and tailor the candidate's REAL resume below for the target job.
RULES:
1. NEVER invent fake companies, fake job titles, or fake degrees. Use ONLY the candidate's real history from the CV text.
2. Keep all real experience entries, companies, and dates. Sharpen bullet points with strong action verbs and naturally weave in relevant keywords from the target job.
3. Combine the candidate's real skills with relevant target keywords (10-14 concise skills).
4. Return ONLY valid JSON matching this exact schema (no markdown, no backticks):
{
  "name": "Full Name from CV",
  "contact": "email | phone | location | linkedin (only what exists in CV)",
  "summary": "2-3 sentence ATS-optimized summary tailored to the target role and company",
  "skills": ["Skill 1", "Skill 2"],
  "experience": [
    {
      "role": "Real Role Title",
      "company": "Real Company Name",
      "duration": "Start - End",
      "bullets": ["Action-oriented ATS bullet 1", "Action-oriented ATS bullet 2"]
    }
  ],
  "education": ["Degree - Institution (Year)"]
}

TARGET ROLE: ${jobTitle}
TARGET COMPANY: ${companyName}
TARGET KEYWORDS: ${jobKeywords.join(", ")}
JOB DESCRIPTION: ${jobDescription.slice(0, 2000)}

CANDIDATE'S REAL CV:
${cvText.slice(0, 6000)}`;

  try {
    const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (geminiKey) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json", temperature: 0.3 },
          }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (raw) return JSON.parse(cleanJsonResponse(raw));
      }
    }

    if (process.env.OPENAI_API_KEY) {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          response_format: { type: "json_object" },
          temperature: 0.3,
          messages: [{ role: "user", content: prompt }],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const raw = data?.choices?.[0]?.message?.content;
        if (raw) return JSON.parse(cleanJsonResponse(raw));
      }
    }

    if (process.env.GROQ_API_KEY) {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          response_format: { type: "json_object" },
          temperature: 0.3,
          messages: [{ role: "user", content: prompt }],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const raw = data?.choices?.[0]?.message?.content;
        if (raw) return JSON.parse(cleanJsonResponse(raw));
      }
    }
  } catch (err) {
    console.error("AI rewrite failed, using local fallback:", err);
  }
  return null;
}

export async function POST(req: Request) {
  try {
    const {
      cvText = "",
      cvData = {},
      jobKeywords = [],
      companyName = "Target Company",
      jobTitle = "Target Role",
      jobDescription = "",
    } = await req.json();

    const safeCompany = companyName && companyName !== "Unknown Company" ? companyName : "Target Company";
    const safeTitle = jobTitle && jobTitle !== "Unknown Role" ? jobTitle : "Target Role";

    let tailored: TailoredCV | null = null;
    if (cvText && cvText.trim().length > 50) {
      tailored = await tailorWithAI(cvText, safeCompany, safeTitle, jobDescription, jobKeywords);
    }
    if (!tailored) {
      tailored = parseCvLocallyFallback(cvText, cvData, safeCompany, safeTitle, jobKeywords);
    }

    const pdfDoc = await PDFDocument.create();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const PAGE_W = 612;
    const PAGE_H = 792;
    const MARGIN = 46;

    let page: PDFPage = pdfDoc.addPage([PAGE_W, PAGE_H]);
    let y = PAGE_H - 48;

    const ensureSpace = (needed: number) => {
      if (y - needed < 48) {
        page = pdfDoc.addPage([PAGE_W, PAGE_H]);
        y = PAGE_H - 48;
      }
    };

    const drawWrapped = (
      text: string,
      size: number,
      usedFont: PDFFont,
      color = rgb(0.12, 0.14, 0.18),
      xOffset = MARGIN,
      lineGap = 4
    ) => {
      const clean = sanitize(text);
      if (!clean) return;
      const availW = PAGE_W - MARGIN - xOffset;
      const words = clean.split(" ");
      let line = "";

      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (usedFont.widthOfTextAtSize(test, size) > availW && line) {
          ensureSpace(size + lineGap);
          page.drawText(line, { x: xOffset, y, size, font: usedFont, color });
          y -= size + lineGap;
          line = word;
        } else {
          line = test;
        }
      }
      if (line) {
        ensureSpace(size + lineGap);
        page.drawText(line, { x: xOffset, y, size, font: usedFont, color });
        y -= size + lineGap;
      }
    };

    const drawSectionHeader = (title: string) => {
      y -= 8;
      ensureSpace(24);
      page.drawText(sanitize(title).toUpperCase(), {
        x: MARGIN,
        y,
        size: 10.5,
        font: boldFont,
        color: rgb(0.06, 0.28, 0.58),
      });
      y -= 5;
      page.drawLine({
        start: { x: MARGIN, y },
        end: { x: PAGE_W - MARGIN, y },
        thickness: 0.8,
        color: rgb(0.82, 0.85, 0.9),
      });
      y -= 13;
    };

    // 1. Header
    drawWrapped(tailored.name.toUpperCase(), 19, boldFont, rgb(0.06, 0.09, 0.16), MARGIN, 5);
    drawWrapped(tailored.contact, 9, font, rgb(0.35, 0.4, 0.48), MARGIN, 6);
    y -= 2;

    // 2. Summary
    if (tailored.summary) {
      drawSectionHeader("Professional Summary");
      drawWrapped(tailored.summary, 9.5, font, rgb(0.15, 0.18, 0.22), MARGIN, 4);
      y -= 2;
    }

    // 3. Skills
    if (tailored.skills?.length > 0) {
      drawSectionHeader("Core Competencies");
      drawWrapped(tailored.skills.join("  |  "), 9.2, boldFont, rgb(0.12, 0.16, 0.24), MARGIN, 4.5);
      y -= 2;
    }

    // 4. Experience
    if (tailored.experience?.length > 0) {
      drawSectionHeader("Professional Experience");
      for (const exp of tailored.experience) {
        ensureSpace(34);
        drawWrapped(exp.role, 10.5, boldFont, rgb(0.06, 0.09, 0.16), MARGIN, 2.5);
        const sub = [exp.company, exp.duration].filter(Boolean).join("  |  ");
        if (sub) drawWrapped(sub, 9, font, rgb(0.4, 0.45, 0.52), MARGIN, 5);

        for (const bullet of exp.bullets || []) {
          drawWrapped(`-  ${bullet}`, 9.2, font, rgb(0.15, 0.18, 0.22), MARGIN + 10, 3.5);
        }
        y -= 5;
      }
    }

    // 5. Education
    if (tailored.education?.length > 0) {
      drawSectionHeader("Education");
      for (const edu of tailored.education) {
        drawWrapped(edu, 9.5, font, rgb(0.15, 0.18, 0.22), MARGIN, 4);
      }
    }

    const pdfBytes = await pdfDoc.save();
    const safeFileName = sanitize(safeCompany).replace(/[^a-zA-Z0-9]/g, "_") || "Tailored";

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="Tailored_CV_${safeFileName}.pdf"`,
      },
    });
  } catch (error) {
    console.error("ATS Rewrite error:", error);
    return NextResponse.json({ error: "Failed to generate optimized CV." }, { status: 500 });
  }
}