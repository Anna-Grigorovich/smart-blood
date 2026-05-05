import type { ExtractedBiomarker } from "@/shared/schemas/biomarker";

/**
 * Expected CSV format (header row required, case-insensitive):
 *
 *   name,value,unit,reference_min,reference_max
 *   Hemoglobin,14.5,g/dL,12,16
 *   Glucose,95,mg/dL,70,100
 *
 * - reference_min / reference_max are optional and may be blank
 * - rows with missing required fields (name, value, unit) are skipped
 *   and added to `warnings`
 */

export interface CsvParseResult {
  biomarkers: ExtractedBiomarker[];
  warnings: string[];
}

const REQUIRED_HEADERS = ["name", "value", "unit"] as const;
const OPTIONAL_HEADERS = ["reference_min", "reference_max"] as const;

function splitCsvLine(line: string): string[] {
  // Minimal CSV: handles double-quoted fields and escaped quotes.
  const out: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      out.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  out.push(current);
  return out.map((cell) => cell.trim());
}

function parseNumber(raw: string): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/,/g, "").trim();
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

export function parseBiomarkerCsv(text: string): CsvParseResult {
  const warnings: string[] = [];
  const biomarkers: ExtractedBiomarker[] = [];

  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    return { biomarkers, warnings: ["CSV is empty."] };
  }

  const headerCells = splitCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, "_"));
  const headerIndex = (name: string) => headerCells.indexOf(name);

  for (const required of REQUIRED_HEADERS) {
    if (headerIndex(required) === -1) {
      return {
        biomarkers: [],
        warnings: [
          `Missing required column "${required}". Headers: ${REQUIRED_HEADERS.join(", ")} (and optionally ${OPTIONAL_HEADERS.join(", ")}).`,
        ],
      };
    }
  }

  const idxName = headerIndex("name");
  const idxValue = headerIndex("value");
  const idxUnit = headerIndex("unit");
  const idxMin = headerIndex("reference_min");
  const idxMax = headerIndex("reference_max");

  for (let i = 1; i < lines.length; i += 1) {
    const cells = splitCsvLine(lines[i]);
    const rowLabel = `Row ${i + 1}`;

    const name = (cells[idxName] || "").trim();
    const value = parseNumber(cells[idxValue] || "");
    const unit = (cells[idxUnit] || "").trim();

    if (!name || !unit || value === null) {
      warnings.push(`${rowLabel}: skipped (missing name, value, or unit).`);
      continue;
    }

    const referenceMin = idxMin >= 0 ? parseNumber(cells[idxMin] || "") : null;
    const referenceMax = idxMax >= 0 ? parseNumber(cells[idxMax] || "") : null;

    biomarkers.push({
      name,
      value,
      unit,
      referenceMin,
      referenceMax,
      confidence: "high",
    });
  }

  return { biomarkers, warnings };
}
