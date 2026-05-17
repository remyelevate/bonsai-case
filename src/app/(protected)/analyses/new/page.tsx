import type { Metadata } from "next";

import { ChecklistReference } from "@/components/analyses/checklist-reference";
import { NewAnalysisForm } from "@/components/analyses/new-analysis-form";
import { PageHeader } from "@/components/ui/page-header";
import { checklistService } from "@/server/services/checklist-service";

export const metadata: Metadata = {
  title: "Nieuwe analyse | Bonsai Case",
};

export default async function NewAnalysisPage() {
  const checklistRef = checklistService.getDefaultReference();
  const idPlusItemCount = await checklistService.countDefaultIdPlusItems();

  return (
    <div className="space-y-8">
      <PageHeader
        title="Nieuwe analyse"
        description="Upload je jaarrekening-PDF. De pipeline laadt de ingebouwde SRA-checklist, verwerkt het document en voert AI-checklistcontroles uit."
      />
      <ChecklistReference
        version={checklistRef.version}
        sourceName={checklistRef.sourceName}
        idPlusItemCount={idPlusItemCount}
      />
      <NewAnalysisForm />
    </div>
  );
}
