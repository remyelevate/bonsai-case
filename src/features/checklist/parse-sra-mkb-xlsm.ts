import * as XLSX from "xlsx";

import type { ParsedChecklistRow } from "@/features/checklist/types";

const SKIP_SHEETS = new Set(["Start", "Menu", "Klantgegevens"]);

const SIZE_COLUMN_LABELS = ["groot", "midden", "klein"] as const;

type SizeColumnIndices = {
  groot: number;
  midden: number;
  klein: number;
};

export function isMkbChecklistWorkbook(workbook: XLSX.WorkBook): boolean {
  for (const sheetName of workbook.SheetNames) {
    if (SKIP_SHEETS.has(sheetName)) {
      continue;
    }

    const headerRowIndex = findSizeColumnHeaderRow(workbook.Sheets[sheetName]);
    if (headerRowIndex !== null) {
      return true;
    }
  }

  return false;
}

export function parseSraMkbChecklistWorkbook(
  workbook: XLSX.WorkBook,
): ParsedChecklistRow[] {
  const parsedRows: ParsedChecklistRow[] = [];

  for (const sheetName of workbook.SheetNames) {
    if (SKIP_SHEETS.has(sheetName)) {
      continue;
    }

    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: "",
      raw: false,
    });

    const headerRowIndex = findSizeColumnHeaderRow(sheet);
    if (headerRowIndex === null) {
      continue;
    }

    const sizeColumns = resolveSizeColumnIndices(rows[headerRowIndex] ?? []);

    for (let rowIndex = headerRowIndex + 1; rowIndex < rows.length; rowIndex++) {
      const row = rows[rowIndex] ?? [];
      const description = String(row[0] ?? "").trim();

      if (!isLikelyChecklistRequirement(description)) {
        continue;
      }

      const groot = cellValue(row, sizeColumns.groot);
      const midden = cellValue(row, sizeColumns.midden);
      const klein = cellValue(row, sizeColumns.klein);
      const companyType = resolveCompanyTypeFromSizeColumns(groot, midden, klein);

      if (!companyType) {
        continue;
      }

      const excelRowNumber = rowIndex + 1;
      const bron = cellValue(row, 4);

      parsedRows.push({
        rowIndex: excelRowNumber,
        requirementCode: toRequirementCode(sheetName, excelRowNumber),
        description: bron ? `${description} (Bron: ${bron})` : description,
        companyType,
        rawRowData: {
          sheet: sheetName,
          groot,
          midden,
          klein,
          bron: bron || null,
        },
      });
    }
  }

  return parsedRows;
}

function findSizeColumnHeaderRow(sheet: XLSX.WorkSheet): number | null {
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: "",
    raw: false,
  });

  for (let index = 0; index < Math.min(rows.length, 20); index++) {
    const row = rows[index] ?? [];
    const normalized = row.map((cell) =>
      String(cell ?? "")
        .trim()
        .toLowerCase(),
    );

    const hasAllSizeColumns = SIZE_COLUMN_LABELS.every((label) =>
      normalized.some((cell) => cell === label || cell.startsWith(`${label}`)),
    );

    if (hasAllSizeColumns) {
      return index;
    }
  }

  return null;
}

function resolveSizeColumnIndices(headerRow: unknown[]): SizeColumnIndices {
  const normalized = headerRow.map((cell) =>
    String(cell ?? "")
      .trim()
      .toLowerCase(),
  );

  const findIndex = (label: string) =>
    normalized.findIndex((cell) => cell === label || cell.startsWith(`${label}`));

  return {
    groot: findIndex("groot"),
    midden: findIndex("midden"),
    klein: findIndex("klein"),
  };
}

function cellValue(row: unknown[], columnIndex: number): string {
  if (columnIndex < 0) {
    return "";
  }

  return String(row[columnIndex] ?? "").trim();
}

export function normalizeApplicabilityMarker(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/\*+$/, "");
}

export function isIdPlusApplicabilityMarker(value: string): boolean {
  if (!value.trim()) {
    return false;
  }

  return normalizeApplicabilityMarker(value) === "i+d";
}

function resolveCompanyTypeFromSizeColumns(
  groot: string,
  midden: string,
  klein: string,
): string {
  if (
    [groot, midden, klein].some((marker) => isIdPlusApplicabilityMarker(marker))
  ) {
    return "i+d";
  }

  return groot || midden || klein || "";
}

function isLikelyChecklistRequirement(description: string): boolean {
  const text = description.trim();

  if (text.length < 15) {
    return false;
  }

  if (text.length < 25 && text === text.toUpperCase() && !text.includes(",")) {
    return false;
  }

  return true;
}

function toRequirementCode(sheetName: string, excelRowNumber: number): string {
  const slug = sheetName
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);

  return `${slug}-${excelRowNumber}`;
}
