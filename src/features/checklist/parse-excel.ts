import * as XLSX from "xlsx";

import {
  isMkbChecklistWorkbook,
  parseSraMkbChecklistWorkbook,
} from "@/features/checklist/parse-sra-mkb-xlsm";
import { ParsingError } from "@/lib/errors";
import type {
  ChecklistColumnMapping,
  ParsedChecklistRow,
} from "@/features/checklist/types";

const DEFAULT_COLUMN_ALIASES: Record<keyof ChecklistColumnMapping, string[]> = {
  companyType: [
    "bedrijfstype",
    "company type",
    "companytype",
    "type",
    "soort",
  ],
  description: [
    "omschrijving",
    "description",
    "vereiste",
    "requirement",
    "controlepunt",
  ],
  requirementCode: [
    "code",
    "requirement code",
    "requirementcode",
    "nr",
    "nummer",
    "ref",
  ],
};

export function parseSraChecklist(
  buffer: Buffer,
  columnMapping?: Partial<ChecklistColumnMapping>,
): ParsedChecklistRow[] {
  let workbook: XLSX.WorkBook;

  try {
    workbook = XLSX.read(buffer, { type: "buffer" });
  } catch (cause) {
    throw new ParsingError("Could not read the Excel checklist file.", cause);
  }

  if (isMkbChecklistWorkbook(workbook)) {
    const mkbRows = parseSraMkbChecklistWorkbook(workbook);

    if (mkbRows.length === 0) {
      throw new ParsingError(
        "No checklist rows could be parsed from the SRA MKB workbook.",
      );
    }

    return mkbRows;
  }

  const firstSheetName = workbook.SheetNames[0];

  if (!firstSheetName) {
    throw new ParsingError("The Excel file does not contain any sheets.");
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: null,
    raw: false,
  });

  if (rows.length === 0) {
    throw new ParsingError("The Excel checklist sheet is empty.");
  }

  const resolvedMapping = resolveColumnMapping(rows[0], columnMapping);
  const parsedRows: ParsedChecklistRow[] = [];

  rows.forEach((row, index) => {
    const companyType = readCell(row, resolvedMapping.companyType);
    const description = readCell(row, resolvedMapping.description);

    if (!companyType && !description) {
      return;
    }

    if (!companyType || !description) {
      return;
    }

    const requirementCode = resolvedMapping.requirementCode
      ? readCell(row, resolvedMapping.requirementCode)
      : null;

    parsedRows.push({
      rowIndex: index + 2,
      requirementCode: requirementCode || null,
      description,
      companyType,
      rawRowData: stringifyRow(row),
    });
  });

  if (parsedRows.length === 0) {
    throw new ParsingError(
      "No checklist rows could be parsed. Check the Excel column headers.",
    );
  }

  return parsedRows;
}

function resolveColumnMapping(
  sampleRow: Record<string, unknown>,
  overrides?: Partial<ChecklistColumnMapping>,
): ChecklistColumnMapping {
  const headers = Object.keys(sampleRow);

  const companyType =
    overrides?.companyType ??
    findHeader(headers, DEFAULT_COLUMN_ALIASES.companyType);
  const description =
    overrides?.description ??
    findHeader(headers, DEFAULT_COLUMN_ALIASES.description);
  const requirementCode =
    overrides?.requirementCode ??
    findHeader(headers, DEFAULT_COLUMN_ALIASES.requirementCode);

  if (!companyType || !description) {
    throw new ParsingError(
      "Could not detect required Excel columns for company type and description.",
    );
  }

  return {
    companyType,
    description,
    requirementCode: requirementCode ?? undefined,
  };
}

function findHeader(headers: string[], aliases: string[]): string | undefined {
  const normalizedHeaders = new Map(
    headers.map((header) => [normalizeHeader(header), header]),
  );

  for (const alias of aliases) {
    const match = normalizedHeaders.get(normalizeHeader(alias));
    if (match) {
      return match;
    }
  }

  return undefined;
}

function normalizeHeader(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function readCell(row: Record<string, unknown>, header: string): string {
  const value = row[header];

  if (value === null || value === undefined) {
    return "";
  }

  return String(value).trim();
}

function stringifyRow(
  row: Record<string, unknown>,
): Record<string, string | number | boolean | null> {
  const result: Record<string, string | number | boolean | null> = {};

  for (const [key, value] of Object.entries(row)) {
    if (value === null || value === undefined) {
      result[key] = null;
      continue;
    }

    if (
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      result[key] = value;
      continue;
    }

    result[key] = String(value);
  }

  return result;
}
