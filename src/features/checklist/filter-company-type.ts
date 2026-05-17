import { CHECKLIST_COMPANY_TYPE_FILTER } from "@/features/analyses/constants";
import { isIdPlusApplicabilityMarker } from "@/features/checklist/parse-sra-mkb-xlsm";
import type { ParsedChecklistRow } from "@/features/checklist/types";

export function normalizeCompanyType(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

/** Splits compound values such as "BV, I+D" or "i+d; bv" into tokens. */
export function companyTypeTokens(value: string): string[] {
  const normalized = normalizeCompanyType(value);

  if (!normalized) {
    return [];
  }

  const parts = normalized
    .split(/[,;|/]+/)
    .map((part) => part.trim())
    .filter(Boolean);

  return parts.length > 0 ? parts : [normalized];
}

export function rowMatchesCompanyType(
  companyType: string,
  target: string = CHECKLIST_COMPANY_TYPE_FILTER,
): boolean {
  const targetNormalized = normalizeCompanyType(target);

  if (isIdPlusApplicabilityMarker(companyType)) {
    return targetNormalized === "i+d";
  }

  const tokens = companyTypeTokens(companyType);

  return tokens.some((token) => {
    if (isIdPlusApplicabilityMarker(token)) {
      return targetNormalized === "i+d";
    }

    return normalizeCompanyType(token) === targetNormalized;
  });
}

export function filterChecklistItemsByCompanyType(
  rows: ParsedChecklistRow[],
  companyType: string = CHECKLIST_COMPANY_TYPE_FILTER,
): ParsedChecklistRow[] {
  return rows.filter((row) => rowMatchesCompanyType(row.companyType, companyType));
}
