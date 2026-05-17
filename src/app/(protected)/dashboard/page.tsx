import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { listAnalysesAction } from "@/server/actions/analyses";

export const metadata: Metadata = {
  title: "Dashboard | Bonsai Case",
};

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("nl-NL", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

export default async function DashboardPage() {
  const result = await listAnalysesAction();

  if (!result.success) {
    return (
      <ErrorState
        message={result.error}
        action={
          <Link href="/dashboard">
            <Button variant="secondary">Opnieuw proberen</Button>
          </Link>
        }
      />
    );
  }

  const analyses = result.data;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard"
        description="Bekijk jaarrekeninganalyses en open voltooide checklistresultaten."
        actions={
          <Link href="/analyses/new">
            <Button>Nieuwe analyse</Button>
          </Link>
        }
      />

      {analyses.length === 0 ? (
        <EmptyState
          title="Nog geen analyses"
          description="Upload een jaarrekening-PDF om je eerste controle tegen de ingebouwde SRA-checklist te starten."
          action={
            <Link href="/analyses/new">
              <Button>Start je eerste analyse</Button>
            </Link>
          }
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Titel</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Checklistitems</TableHead>
              <TableHead>Resultaten</TableHead>
              <TableHead>Bijgewerkt</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {analyses.map((analysis) => (
              <TableRow key={analysis.id}>
                <TableCell>
                  <Link
                    href={`/analyses/${analysis.id}`}
                    className="font-medium text-primary hover:underline"
                  >
                    {analysis.title ?? `Analyse ${analysis.id.slice(0, 8)}`}
                  </Link>
                  {analysis.errorMessage ? (
                    <p className="mt-1 text-xs text-[var(--status-error)]">
                      {analysis.errorMessage}
                    </p>
                  ) : null}
                </TableCell>
                <TableCell>
                  <StatusBadge kind="analysis" status={analysis.status} />
                </TableCell>
                <TableCell>{analysis.checklistItemCount}</TableCell>
                <TableCell>{analysis.checkResultCount}</TableCell>
                <TableCell className="whitespace-nowrap text-muted-foreground">
                  {formatDate(analysis.updatedAt)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
