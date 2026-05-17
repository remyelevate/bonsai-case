/** SRA checklist company type filter for this MVP */
export const CHECKLIST_COMPANY_TYPE_FILTER = "i+d";

/** Warn when the built-in checklist has fewer i+d rows than this (full SRA files have many more). */
export const MIN_EXPECTED_I_PLUS_D_CHECKLIST_ROWS = 10;

export const ALLOWED_UPLOAD_MIME_TYPES = {
  pdf: ["application/pdf"],
} as const;
