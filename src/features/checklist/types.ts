export type ParsedChecklistRow = {
  rowIndex: number;
  requirementCode: string | null;
  description: string;
  companyType: string;
  rawRowData: Record<string, string | number | boolean | null>;
};

export type ChecklistColumnMapping = {
  companyType: string;
  description: string;
  requirementCode?: string;
};
