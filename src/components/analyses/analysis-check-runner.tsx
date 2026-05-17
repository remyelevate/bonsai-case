"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import type { AnalysisCheckProgress } from "@/features/analyses/check-progress";
import { needsCheckRun } from "@/features/analyses/needs-check-run";
import type { AnalysisStatus } from "@/features/analyses/types";
import { ErrorState } from "@/components/ui/error-state";

type AnalysisCheckRunnerProps = {
  analysisId: string;
  status: AnalysisStatus;
  checkTargetCount: number;
  checkResultCount: number;
  autostart?: boolean;
};

export function AnalysisCheckRunner({
  analysisId,
  status,
  checkTargetCount,
  checkResultCount,
  autostart = false,
}: AnalysisCheckRunnerProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<AnalysisCheckProgress | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!needsCheckRun(status, checkTargetCount, checkResultCount, autostart)) {
      abortRef.current?.abort();
      abortRef.current = null;
      return;
    }

    abortRef.current?.abort();
    const abortController = new AbortController();
    abortRef.current = abortController;

    async function runBatches() {
      setError(null);

      try {
        while (!abortController.signal.aborted) {
          const response = await fetch(`/api/analyses/${analysisId}/check`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ restart: false }),
            signal: abortController.signal,
          });

          const payload = (await response.json()) as
            | { data: AnalysisCheckProgress }
            | { error: string };

          if (abortController.signal.aborted) {
            return;
          }

          if (!response.ok) {
            throw new Error(
              "error" in payload ? payload.error : "Checkbatch mislukt.",
            );
          }

          if (!("data" in payload)) {
            throw new Error("Onverwacht antwoord van de check-API.");
          }

          setProgress(payload.data);

          if (payload.data.done) {
            router.refresh();
            break;
          }

          if (payload.data.rateLimited && payload.data.retryAfterMs) {
            await sleep(payload.data.retryAfterMs, abortController.signal);
          }
        }
      } catch (cause) {
        if (
          abortController.signal.aborted ||
          (cause instanceof DOMException && cause.name === "AbortError")
        ) {
          return;
        }

        const message =
          cause instanceof Error
            ? cause.message
            : "Checklistcontroles uitvoeren mislukt.";
        setError(
          message === "Failed to fetch"
            ? "Verbinding verbroken tijdens de controles. Laat deze pagina open om te hervatten, of vernieuw om opnieuw te proberen."
            : message,
        );
      }
    }

    void runBatches();

    return () => {
      abortController.abort();
    };
  }, [analysisId, autostart, checkTargetCount, router, status]);

  const completedCount = progress?.completedCount ?? checkResultCount;
  const totalCount = progress?.totalCount ?? checkTargetCount;

  if (!needsCheckRun(status, checkTargetCount, checkResultCount, autostart)) {
    return error ? <ErrorState message={error} /> : null;
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        AI-checklistcontroles uitvoeren:{" "}
        <span className="font-medium text-foreground">
          {completedCount} / {totalCount}
        </span>
        . Elk item is één modelaanroep
        {totalCount > 1 ? " (je instellingen beperken hoeveel er draaien)" : ""}.{" "}
        {progress?.rateLimited
          ? "Wachten op API-quota — controles worden automatisch hervat."
          : "Laat deze pagina open tot alle items klaar zijn."}
      </p>
      <CheckProgressBar
        completedCount={completedCount}
        totalCount={totalCount}
      />
      {error ? <ErrorState message={error} /> : null}
    </div>
  );
}

function CheckProgressBar({
  completedCount,
  totalCount,
}: {
  completedCount: number;
  totalCount: number;
}) {
  return (
    <div
      className="h-2 overflow-hidden rounded-full bg-muted"
      role="progressbar"
      aria-valuenow={completedCount}
      aria-valuemin={0}
      aria-valuemax={totalCount}
    >
      <div
        className="h-full bg-primary transition-all duration-300"
        style={{
          width:
            totalCount > 0
              ? `${Math.round((completedCount / totalCount) * 100)}%`
              : "0%",
        }}
      />
    </div>
  );
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  if (signal.aborted) {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);

    function onAbort() {
      window.clearTimeout(timeout);
      signal.removeEventListener("abort", onAbort);
      reject(new DOMException("Aborted", "AbortError"));
    }

    signal.addEventListener("abort", onAbort, { once: true });
  });
}
