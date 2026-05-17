import {
  DEFAULT_SRA_CHECKLIST_FILE_NAME,
  DEFAULT_SRA_CHECKLIST_VERSION,
} from "@/features/checklist/constants";
import { loadDefaultSraChecklist } from "@/features/checklist/load-default-sra-checklist";
import { parseSraChecklist } from "@/features/checklist/parse-excel";
import { filterChecklistItemsByCompanyType } from "@/features/checklist/filter-company-type";
import { CHECKLIST_COMPANY_TYPE_FILTER } from "@/features/analyses/constants";
import type { ParsedChecklistRow } from "@/features/checklist/types";

export type ChecklistReference = {
  version: string;
  sourceName: string;
};

export class ChecklistService {
  getDefaultReference(): ChecklistReference {
    return {
      version: DEFAULT_SRA_CHECKLIST_VERSION,
      sourceName: DEFAULT_SRA_CHECKLIST_FILE_NAME,
    };
  }

  async loadDefaultSraChecklist() {
    return loadDefaultSraChecklist();
  }

  parseSraChecklist(buffer: Buffer): ParsedChecklistRow[] {
    return parseSraChecklist(buffer);
  }

  filterForCompanyType(
    items: ParsedChecklistRow[],
    companyType: string = CHECKLIST_COMPANY_TYPE_FILTER,
  ): ParsedChecklistRow[] {
    return filterChecklistItemsByCompanyType(items, companyType);
  }

  async countDefaultIdPlusItems(): Promise<number> {
    const { buffer } = await this.loadDefaultSraChecklist();
    const parsed = this.parseSraChecklist(buffer);
    return this.filterForCompanyType(parsed).length;
  }
}

export const checklistService = new ChecklistService();
