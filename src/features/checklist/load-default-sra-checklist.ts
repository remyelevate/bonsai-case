import { readFile } from "node:fs/promises";

import {
  DEFAULT_SRA_CHECKLIST_FILE_NAME,
  DEFAULT_SRA_CHECKLIST_PATH,
  DEFAULT_SRA_CHECKLIST_VERSION,
} from "@/features/checklist/constants";
import { ParsingError } from "@/lib/errors";

export type DefaultSraChecklistLoadResult = {
  buffer: Buffer;
  version: string;
  sourceName: string;
};

/**
 * Loads the built-in SRA checklist Excel file from disk (server-only).
 */
export async function loadDefaultSraChecklist(): Promise<DefaultSraChecklistLoadResult> {
  try {
    const buffer = await readFile(DEFAULT_SRA_CHECKLIST_PATH);

    return {
      buffer,
      version: DEFAULT_SRA_CHECKLIST_VERSION,
      sourceName: DEFAULT_SRA_CHECKLIST_FILE_NAME,
    };
  } catch (cause) {
    throw new ParsingError(
      `Could not load the default SRA checklist from ${DEFAULT_SRA_CHECKLIST_PATH}.`,
      cause,
    );
  }
}
