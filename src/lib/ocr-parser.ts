import fs from "node:fs";
import path from "node:path";
import type {
  AwardTier,
  InstitutionLevel,
  MarkSheetSubject,
} from "@/lib/types";

export interface ExtractedTextResult {
  text: string;
  confidence: number | null;
  source: "pdf_text" | "tesseract_ocr" | "none";
  note?: string;
}

export interface ParsedCertificateDraft {
  title: string;
  issuer: string;
  location: string;
  issue_date: string | null;
  credential_id: string;
  description: string;
  institution_level: InstitutionLevel;
  award_tier: AwardTier;
  category: string;
  tags: string[];
  ocr_raw_text: string;
  ocr_confidence: number | null;
  ocr_source: string;
}

export interface ParsedMarkSheetDraft {
  title: string;
  semester: string;
  academic_year: string;
  institution_level: InstitutionLevel;
  sgpa: string;
  cgpa: string;
  percentage: string;
  total_marks: number | null;
  max_total_marks: number | null;
  subjects: MarkSheetSubject[];
  auto_calculated: boolean;
  remarks: string;
  ocr_raw_text: string;
  ocr_confidence: number | null;
  ocr_source: string;
}

const MONTH_MAP: Record<string, string> = {
  jan: "01",
  january: "01",
  feb: "02",
  february: "02",
  mar: "03",
  march: "03",
  apr: "04",
  april: "04",
  may: "05",
  jun: "06",
  june: "06",
  jul: "07",
  july: "07",
  aug: "08",
  august: "08",
  sep: "09",
  sept: "09",
  september: "09",
  oct: "10",
  october: "10",
  nov: "11",
  november: "11",
  dec: "12",
  december: "12",
};

const GRADE_POINT_MAP: Record<string, number> = {
  O: 10,
  S: 10,
  "A+": 9,
  A: 8,
  "B+": 7,
  B: 6,
  "C+": 5,
  C: 5,
  D: 4,
  P: 4,
  PASS: 5,
};

const KNOWN_LOCATIONS = [
  "Chennai",
  "Coimbatore",
  "Madurai",
  "Trichy",
  "Tiruchirappalli",
  "Salem",
  "Tirunelveli",
  "Erode",
  "Vellore",
  "Thanjavur",
  "Kanyakumari",
  "Tuticorin",
  "Thoothukudi",
  "Dindigul",
  "Karur",
  "Bengaluru",
  "Bangalore",
  "Hyderabad",
  "Kochi",
  "Mumbai",
  "Pune",
  "Delhi",
  "New Delhi",
  "Kolkata",
  "Tamil Nadu",
  "Karnataka",
  "Kerala",
  "Online",
];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function normalizeYear(y: string): number {
  const num = Number(y);
  if (y.length === 2) return num >= 50 ? 1900 + num : 2000 + num;
  return num;
}

export function extractIsoDate(text: string): string | null {
  // 1. YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = text.match(/\b(20\d{2})[-/.](0?[1-9]|1[0-2])[-/.](0?[1-9]|[12]\d|3[01])\b/);
  if (isoMatch) {
    return `${isoMatch[1]}-${pad2(Number(isoMatch[2]))}-${pad2(Number(isoMatch[3]))}`;
  }

  // 2. DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = text.match(/\b(0?[1-9]|[12]\d|3[01])[-/.](0?[1-9]|1[0-2])[-/.]((?:19|20)\d{2}|\d{2})\b/);
  if (dmyMatch) {
    const year = normalizeYear(dmyMatch[3]);
    if (year >= 2000 && year <= 2035) {
      return `${year}-${pad2(Number(dmyMatch[2]))}-${pad2(Number(dmyMatch[1]))}`;
    }
  }

  // 3. "15 March 2025" or "March 15, 2025"
  const monthNames = Object.keys(MONTH_MAP).join("|");
  const dMonY = new RegExp(
    `\\b(0?[1-9]|[12]\\d|3[01])(?:st|nd|rd|th)?\\s+(${monthNames})[,\\s]+(20\\d{2})\\b`,
    "i",
  );
  const m1 = text.match(dMonY);
  if (m1) {
    return `${m1[3]}-${MONTH_MAP[m1[2].toLowerCase()]}-${pad2(Number(m1[1]))}`;
  }

  const monDY = new RegExp(
    `\\b(${monthNames})\\s+(0?[1-9]|[12]\\d|3[01])(?:st|nd|rd|th)?[,\\s]+(20\\d{2})\\b`,
    "i",
  );
  const m2 = text.match(monDY);
  if (m2) {
    return `${m2[3]}-${MONTH_MAP[m2[1].toLowerCase()]}-${pad2(Number(m2[2]))}`;
  }

  // 4. "March 2025"
  const monY = new RegExp(`\\b(${monthNames})[,\\s]+(20\\d{2})\\b`, "i");
  const m3 = text.match(monY);
  if (m3) {
    return `${m3[2]}-${MONTH_MAP[m3[1].toLowerCase()]}-01`;
  }

  return null;
}

export function classifyInstitutionLevel(text: string): InstitutionLevel {
  const lower = text.toLowerCase();
  const schoolHits =
    /\b(school|high\s*school|higher\s*secondary|hsc|sslc|10th|12th|matric|matriculation|cbse|icse|primary|class\s*(?:x|xii|10|11|12)|std\b|plus\s*two)\b/i.test(
      lower,
    );
  const collegeHits =
    /\b(college|polytechnic|diploma|university|engineering|institute\s*of\s*tech|semester|sem\s*[1-6]|department\s*of\s*ece|electronics\s*and\s*communication|dote|anna\s*univ|symposium|aicte|ieee\s*student|nss|ncc)\b/i.test(
      lower,
    );

  if (collegeHits && !/\b(sslc|hsc|matriculation|higher\s*secondary\s*school)\b/i.test(lower)) {
    return "college";
  }
  if (schoolHits) return "school";
  if (/\b(coursera|udemy|nptel|swayam|linkedin\s*learning|aws|google\s*career|cisco|infosys\s*springboard)\b/i.test(lower)) {
    return "external";
  }
  return "college";
}

export function classifyAwardTier(text: string): AwardTier {
  const lower = text.toLowerCase();
  if (
    /\b(1st\s*(?:prize|place|position|rank)|first\s*(?:prize|place|position|rank)|winner|gold\s*medal|champion|rank\s*1\b|topper)\b/i.test(
      lower,
    )
  ) {
    return "first_prize";
  }
  if (
    /\b(2nd\s*(?:prize|place|position|rank)|second\s*(?:prize|place|position|rank)|runner[\s-]*up|silver\s*medal)\b/i.test(
      lower,
    )
  ) {
    return "second_prize";
  }
  if (
    /\b(3rd\s*(?:prize|place|position|rank)|third\s*(?:prize|place|position|rank)|bronze\s*medal)\b/i.test(
      lower,
    )
  ) {
    return "third_prize";
  }
  if (/\b(merit|distinction|excellence|honour|honor|outstanding|appreciation)\b/i.test(lower)) {
    return "merit";
  }
  if (/\b(completion|completed|certified|successfully\s+completed|internship)\b/i.test(lower)) {
    return "completion";
  }
  return "participation";
}

function detectCategory(text: string): string {
  const lower = text.toLowerCase();
  if (/\b(embedded|arduino|stm32|esp32|microcontroller|iot|pcb|vlsi|robotics|circuit)\b/.test(lower)) {
    return "Embedded & ECE";
  }
  if (/\b(hackathon|coding|programming|python|java|web|ai|ml|quiz|paper\s*present|symposium)\b/.test(lower)) {
    return "Technical Competition";
  }
  if (/\b(workshop|seminar|bootcamp|training|hands[\s-]*on)\b/.test(lower)) {
    return "Workshop";
  }
  if (/\b(internship|inplant|industrial\s*training|ipt)\b/.test(lower)) {
    return "Internship";
  }
  if (/\b(sports|athletic|cricket|kabaddi|chess|badminton|relay|marathon)\b/.test(lower)) {
    return "Sports";
  }
  if (/\b(debate|essay|elocution|cultural|drawing|music|dance|nss|ncc)\b/.test(lower)) {
    return "Co-Curricular";
  }
  if (/\b(nptel|coursera|course|udemy|swayam|diploma)\b/.test(lower)) {
    return "Course & Certification";
  }
  return "General";
}

function titleFromFileName(fileName: string): string {
  return fileName
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
}

function detectLocation(text: string): string {
  for (const loc of KNOWN_LOCATIONS) {
    const regex = new RegExp(`\\b${loc.replace(/\s+/g, "\\s+")}\\b`, "i");
    if (regex.test(text)) return loc;
  }
  return "";
}

export function calculateMarkSheetTotals(subjects: MarkSheetSubject[]): {
  total_marks: number | null;
  max_total_marks: number | null;
  percentage: string;
  sgpa: string;
  auto_calculated: boolean;
} {
  let obtainedSum = 0;
  let maxSum = 0;
  let marksCount = 0;
  let gpSum = 0;
  let gpCount = 0;

  for (const s of subjects) {
    if (
      typeof s.marks_obtained === "number" &&
      Number.isFinite(s.marks_obtained) &&
      typeof s.max_marks === "number" &&
      Number.isFinite(s.max_marks) &&
      s.max_marks > 0
    ) {
      obtainedSum += s.marks_obtained;
      maxSum += s.max_marks;
      marksCount += 1;
    }

    if (typeof s.grade_point === "number" && Number.isFinite(s.grade_point)) {
      gpSum += s.grade_point;
      gpCount += 1;
    } else if (s.grade) {
      const normalized = s.grade.trim().toUpperCase();
      if (normalized in GRADE_POINT_MAP) {
        gpSum += GRADE_POINT_MAP[normalized];
        gpCount += 1;
      }
    }
  }

  const total_marks = marksCount > 0 ? Math.round(obtainedSum * 100) / 100 : null;
  const max_total_marks = marksCount > 0 ? Math.round(maxSum * 100) / 100 : null;
  const percentage =
    total_marks !== null && max_total_marks && max_total_marks > 0
      ? `${((total_marks / max_total_marks) * 100).toFixed(2)}%`
      : "";
  const pctNum =
    total_marks !== null && max_total_marks && max_total_marks > 0
      ? (total_marks / max_total_marks) * 100
      : null;
  const sgpa =
    gpCount > 0
      ? `${(gpSum / gpCount).toFixed(2)}`
      : pctNum !== null
        ? `${Math.min(10, pctNum / 9.5).toFixed(2)}`
        : "";

  return {
    total_marks,
    max_total_marks,
    percentage,
    sgpa,
    auto_calculated: marksCount > 0 || gpCount > 0,
  };
}

export async function extractTextFromFile(
  buffer: Buffer,
  mimeType: string,
): Promise<ExtractedTextResult> {
  if (mimeType === "application/pdf") {
    try {
      const pdfParse = (await import("pdf-parse/lib/pdf-parse.js")).default;
      const result = await pdfParse(buffer);
      const cleaned = (result.text || "").trim();
      if (cleaned.length >= 25) {
        return {
          text: cleaned.slice(0, 18000),
          confidence: 95,
          source: "pdf_text",
        };
      }
      return {
        text: cleaned,
        confidence: cleaned.length > 0 ? 40 : null,
        source: "pdf_text",
        note: "PDF appears to be scanned/image-only. Upload a PNG/JPG photo for Tesseract OCR or fill details manually.",
      };
    } catch (err) {
      return {
        text: "",
        confidence: null,
        source: "none",
        note: err instanceof Error ? err.message : "PDF text extraction failed.",
      };
    }
  }

  if (mimeType.startsWith("image/")) {
    const cachePath =
      process.env.TESSERACT_CACHE_DIR || path.join("/tmp", "tesseract-cache");
    try {
      fs.mkdirSync(cachePath, { recursive: true });
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("eng", 1, {
        cachePath,
        logger: () => {},
      });
      try {
        const ret = await worker.recognize(buffer);
        const text = (ret.data?.text || "").trim().slice(0, 18000);
        const conf =
          typeof ret.data?.confidence === "number"
            ? Math.round(ret.data.confidence * 100) / 100
            : null;
        return {
          text,
          confidence: conf,
          source: "tesseract_ocr",
        };
      } finally {
        await worker.terminate();
      }
    } catch (err) {
      return {
        text: "",
        confidence: null,
        source: "none",
        note:
          err instanceof Error
            ? `OCR unavailable: ${err.message}. You can review and enter fields manually.`
            : "OCR unavailable.",
      };
    }
  }

  return { text: "", confidence: null, source: "none" };
}

async function refineWithOptionalLlm<T>(
  kind: "certificate" | "marksheet",
  rawText: string,
): Promise<Partial<T> | null> {
  const apiUrl = (process.env.OCR_LLM_API_URL || "").trim();
  const apiKey = (process.env.OCR_LLM_API_KEY || "").trim();
  const model = (process.env.OCR_LLM_MODEL || "gpt-4o-mini").trim();

  if (!apiUrl || !apiKey || rawText.trim().length < 20) return null;

  const schemaPrompt =
    kind === "certificate"
      ? `Return ONLY valid JSON with keys: title, issuer, location, issue_date (YYYY-MM-DD or null), credential_id, description, institution_level ("school"|"college"|"external"), award_tier ("first_prize"|"second_prize"|"third_prize"|"merit"|"completion"|"participation"), category, tags (string[]).`
      : `Return ONLY valid JSON with keys: title, semester, academic_year, institution_level ("school"|"college"), sgpa, cgpa, percentage, remarks, subjects (array of {code, name, marks_obtained, max_marks, grade, grade_point, status}).`;

  try {
    const res = await fetch(apiUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        messages: [
          {
            role: "system",
            content: `You extract structured fields from OCR text of Indian student ${kind}s. ${schemaPrompt}`,
          },
          { role: "user", content: rawText.slice(0, 6000) },
        ],
      }),
    });

    if (!res.ok) return null;
    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = json.choices?.[0]?.message?.content?.trim();
    if (!content) return null;

    const cleaned = content.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
    return JSON.parse(cleaned) as Partial<T>;
  } catch {
    return null;
  }
}

export async function parseCertificateDocument(
  extracted: ExtractedTextResult,
  fileName: string,
): Promise<ParsedCertificateDraft> {
  const combined = `${fileName}\n${extracted.text}`;
  const lines = extracted.text
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l.length >= 3);

  const fallbackTitle = titleFromFileName(fileName) || "Uploaded Certificate";

  // Pick a meaningful certificate title line
  const eventLine = lines.find((l) =>
    /\b(certificate\s+of|workshop|symposium|hackathon|internship|competition|awarded\s+for|first\s+prize|1st\s+prize|course|training)\b/i.test(
      l,
    ),
  );
  const issuerLine = lines.find((l) =>
    /\b(college|polytechnic|university|institute|school|academy|ieee|nptel|coursera|board|department|govt|government)\b/i.test(
      l,
    ),
  );
  const credMatch = extracted.text.match(
    /(?:cert(?:ificate)?\s*(?:id|no|number)|credential\s*(?:id|no)|ref(?:erence)?\s*no|serial\s*no)[:\s#.-]*([A-Z0-9][A-Z0-9/-]{3,32})/i,
  );

  const institution_level = classifyInstitutionLevel(combined);
  const award_tier = classifyAwardTier(combined);
  const category = detectCategory(combined);
  const location = detectLocation(combined);
  const issue_date = extractIsoDate(combined);

  const tags = new Set<string>([category]);
  tags.add(institution_level === "school" ? "School" : institution_level === "college" ? "College" : "Online / External");
  if (award_tier === "first_prize") tags.add("First Prize");
  else if (award_tier === "second_prize") tags.add("Second Prize");
  else if (award_tier === "third_prize") tags.add("Third Prize");
  else if (award_tier === "merit") tags.add("Merit");

  let draft: ParsedCertificateDraft = {
    title: (eventLine || fallbackTitle).slice(0, 150),
    issuer: (issuerLine || "Issuing Organization (Review Draft)").slice(0, 150),
    location,
    issue_date,
    credential_id: credMatch?.[1] || "",
    description: extracted.text
      ? lines.slice(0, 4).join(" · ").slice(0, 400)
      : extracted.note || "Review extracted fields before publishing.",
    institution_level,
    award_tier,
    category,
    tags: Array.from(tags).slice(0, 8),
    ocr_raw_text: extracted.text.slice(0, 15000),
    ocr_confidence: extracted.confidence,
    ocr_source: extracted.source,
  };

  const llm = await refineWithOptionalLlm<ParsedCertificateDraft>(
    "certificate",
    extracted.text,
  );
  if (llm) {
    draft = {
      ...draft,
      ...llm,
      ocr_raw_text: draft.ocr_raw_text,
      ocr_confidence: draft.ocr_confidence,
      ocr_source: `${draft.ocr_source}+llm`,
      tags: Array.isArray(llm.tags) && llm.tags.length > 0 ? llm.tags.slice(0, 10) : draft.tags,
    };
  }

  return draft;
}

function parseSubjectLines(text: string): MarkSheetSubject[] {
  const subjects: MarkSheetSubject[] = [];
  const lines = text.split(/\r?\n/);

  // Matches lines like:
  // "EC3401 Analog Circuits 84 100 A+ PASS"
  // "4021 Digital Electronics 78/100 PASS"
  // "Mathematics 92 100"
  const marksRegex =
    /^([A-Z]{2,5}\d{2,5}|\d{3,5})?\s*([A-Za-z][A-Za-z0-9 &(),./-]{2,60}?)\s+(\d{1,3})\s*(?:\/|\s+)\s*(\d{2,3})(?:\s+([OABCDFSP][+-]?))?(?:\s+(PASS|FAIL|P|F|AB|RA))?$/i;

  for (const raw of lines) {
    const line = raw.replace(/\s+/g, " ").trim();
    if (line.length < 6) continue;
    if (/^(total|grand\s+total|sgpa|cgpa|percentage|date|reg(?:ister)?\s*no|page\s+\d)/i.test(line)) {
      continue;
    }

    const m = line.match(marksRegex);
    if (!m) continue;

    const obtained = Number(m[3]);
    const maxMarks = Number(m[4]);
    if (maxMarks < 20 || maxMarks > 500 || obtained > maxMarks) continue;

    const grade = (m[5] || "").toUpperCase();
    subjects.push({
      code: (m[1] || "").toUpperCase(),
      name: m[2].trim(),
      marks_obtained: obtained,
      max_marks: maxMarks,
      grade,
      grade_point: grade && grade in GRADE_POINT_MAP ? GRADE_POINT_MAP[grade] : null,
      status: (m[6] || (obtained / maxMarks >= 0.35 ? "Pass" : "Fail")).replace(
        /^PASS$/i,
        "Pass",
      ),
    });
  }

  return subjects.slice(0, 30);
}

export async function parseMarkSheetDocument(
  extracted: ExtractedTextResult,
  fileName: string,
): Promise<ParsedMarkSheetDraft> {
  const combined = `${fileName}\n${extracted.text}`;
  const institution_level: InstitutionLevel =
    classifyInstitutionLevel(combined) === "school" ? "school" : "college";

  const semMatch = combined.match(
    /\b(?:sem(?:ester)?[\s:-]*([1-8]|I{1,3}|IV|V|VI|VII|VIII)|(10th|12th|SSLC|HSC))\b/i,
  );
  const yearMatch = combined.match(/\b(20\d{2})\s*[-–/]\s*(20\d{2}|\d{2})\b/);
  const sgpaMatch = extracted.text.match(/\bSGPA[:\s=-]*(\d(?:\.\d{1,2})?)\b/i);
  const cgpaMatch = extracted.text.match(/\bCGPA[:\s=-]*(\d(?:\.\d{1,2})?)\b/i);
  const pctMatch = extracted.text.match(/\b(\d{2}(?:\.\d{1,2})?)\s*%/);
  const totalMatch = extracted.text.match(
    /\b(?:grand\s*)?total[:\s=-]*(\d{2,4})\s*(?:\/|out\s*of)\s*(\d{2,4})\b/i,
  );

  const subjects = parseSubjectLines(extracted.text);
  const calc = calculateMarkSheetTotals(subjects);

  const detectedSemester = semMatch
    ? semMatch[2]
      ? semMatch[2].toUpperCase()
      : `Semester ${semMatch[1].toUpperCase()}`
    : "Semester (Review)";

  const academic_year = yearMatch
    ? `${yearMatch[1]}-${yearMatch[2].length === 2 ? `20${yearMatch[2]}` : yearMatch[2]}`
    : "";

  const rawPct = pctMatch ? `${pctMatch[1]}%` : calc.percentage;
  const parsedPctNum = rawPct ? Number(rawPct.replace("%", "")) : NaN;
  const derivedGpaFromPct =
    Number.isFinite(parsedPctNum) && parsedPctNum > 0
      ? Math.min(10, parsedPctNum / 9.5).toFixed(2)
      : "";

  const resolvedSgpa = sgpaMatch?.[1] || calc.sgpa || derivedGpaFromPct;
  const resolvedCgpa = cgpaMatch?.[1] || resolvedSgpa;

  let draft: ParsedMarkSheetDraft = {
    title:
      titleFromFileName(fileName) ||
      `${institution_level === "school" ? "School" : "Diploma ECE"} ${detectedSemester} Mark Sheet`,
    semester: detectedSemester,
    academic_year,
    institution_level,
    sgpa: resolvedSgpa,
    cgpa: resolvedCgpa,
    percentage: rawPct,
    total_marks: totalMatch ? Number(totalMatch[1]) : calc.total_marks,
    max_total_marks: totalMatch ? Number(totalMatch[2]) : calc.max_total_marks,
    subjects,
    auto_calculated:
      Boolean(!pctMatch && calc.percentage) ||
      Boolean(!totalMatch && calc.total_marks !== null) ||
      Boolean(!sgpaMatch && resolvedSgpa) ||
      Boolean(!cgpaMatch && resolvedCgpa),
    remarks: extracted.note || (subjects.length > 0 ? `Auto-parsed ${subjects.length} subjects.` : ""),
    ocr_raw_text: extracted.text.slice(0, 18000),
    ocr_confidence: extracted.confidence,
    ocr_source: extracted.source,
  };

  const llm = await refineWithOptionalLlm<ParsedMarkSheetDraft>(
    "marksheet",
    extracted.text,
  );
  if (llm) {
    const mergedSubjects =
      Array.isArray(llm.subjects) && llm.subjects.length > 0
        ? llm.subjects
        : draft.subjects;
    const recalc = calculateMarkSheetTotals(mergedSubjects);
    draft = {
      ...draft,
      ...llm,
      subjects: mergedSubjects,
      total_marks: llm.total_marks ?? recalc.total_marks ?? draft.total_marks,
      max_total_marks:
        llm.max_total_marks ?? recalc.max_total_marks ?? draft.max_total_marks,
      percentage: llm.percentage || recalc.percentage || draft.percentage,
      sgpa: llm.sgpa || recalc.sgpa || draft.sgpa,
      auto_calculated: recalc.auto_calculated || draft.auto_calculated,
      ocr_raw_text: draft.ocr_raw_text,
      ocr_confidence: draft.ocr_confidence,
      ocr_source: `${draft.ocr_source}+llm`,
    };
  }

  return draft;
}
