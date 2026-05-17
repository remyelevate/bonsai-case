import type {
  AnalysisDetailView,
  ChecklistItemView,
} from "@/features/analyses/types";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export type AnalysisResultsTableProps = {
  checklistItems: ChecklistItemView[];
  checkResults: AnalysisDetailView["checkResults"];
};

function formatConfidence(confidence: number): string {
  return `${Math.round(confidence * 100)}%`;
}

export function AnalysisResultsTable({
  checklistItems,
  checkResults,
}: AnalysisResultsTableProps) {
  const resultsByItemId = new Map(
    checkResults.map((result) => [result.checklistItemId, result]),
  );

  if (checklistItems.length === 0) {
    return null;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Vereiste</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Betrouwbaarheid</TableHead>
          <TableHead>Onderbouwing</TableHead>
          <TableHead>Bewijs</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {checklistItems.map((item) => {
          const result = resultsByItemId.get(item.id);

          return (
            <TableRow key={item.id}>
              <TableCell className="max-w-xs">
                <div className="space-y-1">
                  {item.requirementCode ? (
                    <p className="text-xs font-medium text-muted-foreground">
                      {item.requirementCode}
                    </p>
                  ) : null}
                  <p className="text-sm">{item.description}</p>
                </div>
              </TableCell>
              <TableCell className="w-0 whitespace-nowrap">
                {result ? (
                  <StatusBadge kind="checkResult" status={result.status} />
                ) : (
                  <span className="text-sm text-muted-foreground">—</span>
                )}
              </TableCell>
              <TableCell className="whitespace-nowrap">
                {result ? formatConfidence(result.confidence) : "—"}
              </TableCell>
              <TableCell className="max-w-md">
                <p className="text-sm leading-relaxed text-foreground">
                  {result?.reasoning ?? "Nog geen resultaat."}
                </p>
              </TableCell>
              <TableCell className="max-w-lg">
                {result && result.evidence.length > 0 ? (
                  <ul className="space-y-3">
                    {result.evidence.map((evidence) => (
                      <li
                        key={evidence.id}
                        className="rounded-md border border-border bg-muted/30 p-3 text-sm"
                      >
                        <p className="mb-1 text-xs font-medium text-muted-foreground">
                          Pagina {evidence.pageNumber}
                        </p>
                        <blockquote className="border-l-2 border-primary/30 pl-3 italic text-foreground">
                          {evidence.quote}
                        </blockquote>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <span className="text-sm text-muted-foreground">
                    Geen bewijs genoemd.
                  </span>
                )}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
