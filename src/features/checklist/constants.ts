import path from "node:path";

/** Display label for the built-in SRA checklist used by all analyses */
export const DEFAULT_SRA_CHECKLIST_VERSION = "SRA Checklist 2024 v1";

/** On-disk filename under data/checklists/ */
export const DEFAULT_SRA_CHECKLIST_FILE_NAME = "sra-checklist-2024-v1.xlsm";

export const DEFAULT_SRA_CHECKLIST_PATH = path.join(
  process.cwd(),
  "data",
  "checklists",
  DEFAULT_SRA_CHECKLIST_FILE_NAME,
);
