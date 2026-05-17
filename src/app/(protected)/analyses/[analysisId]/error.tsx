"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { PageHeader } from "@/components/ui/page-header";

export default function AnalysisDetailError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="space-y-8">
      <PageHeader title="Analyse" />
      <ErrorState
        message={error.message || "Kan deze analyse niet laden."}
        action={
          <div className="flex flex-wrap gap-2">
            <Button onClick={reset}>Opnieuw proberen</Button>
            <Link href="/dashboard">
              <Button variant="secondary">Terug naar dashboard</Button>
            </Link>
          </div>
        }
      />
    </div>
  );
}
