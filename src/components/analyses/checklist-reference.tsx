import { MIN_EXPECTED_I_PLUS_D_CHECKLIST_ROWS } from "@/features/analyses/constants";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type ChecklistReferenceProps = {
  version: string;
  sourceName?: string | null;
  idPlusItemCount?: number;
};

export function ChecklistReference({
  version,
  sourceName,
  idPlusItemCount,
}: ChecklistReferenceProps) {
  const checklistLooksIncomplete =
    idPlusItemCount !== undefined &&
    idPlusItemCount < MIN_EXPECTED_I_PLUS_D_CHECKLIST_ROWS;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Checklistreferentie</CardTitle>
        <CardDescription>
          Alle analyses gebruiken de ingebouwde SRA-checklist. Alleen rijen met
          bedrijfstype i+d worden beoordeeld.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <p>
          <span className="text-muted-foreground">Versie: </span>
          <span className="font-medium">{version}</span>
        </p>
        {sourceName ? (
          <p>
            <span className="text-muted-foreground">Bronbestand: </span>
            <span className="font-medium">{sourceName}</span>
          </p>
        ) : null}
        {idPlusItemCount !== undefined ? (
          <p>
            <span className="text-muted-foreground">i+d-checklistitems: </span>
            <span className="font-medium">{idPlusItemCount}</span>
          </p>
        ) : null}
        {checklistLooksIncomplete ? (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-amber-950">
            Het ingebouwde checklistbestand bevat slechts {idPlusItemCount}{" "}
            i+d-rij(en). Vervang{" "}
            <span className="font-mono text-xs">data/checklists/{sourceName}</span>{" "}
            door de volledige SRA-Excel-export (kolommen voor bedrijfstype,
            code en omschrijving) en start een nieuwe analyse om elke i+d-controle
            te beoordelen.
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
