import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

export type ErrorStateProps = {
  title?: string;
  message: string;
  action?: ReactNode;
  className?: string;
};

export function ErrorState({
  title = "Er is iets misgegaan",
  message,
  action,
  className,
}: ErrorStateProps) {
  return (
    <div
      className={cn(
        "rounded-lg border border-[var(--status-error-border)] bg-[var(--status-error-bg)] px-6 py-5",
        className,
      )}
      role="alert"
    >
      <h3 className="text-base font-semibold text-[var(--status-error)]">
        {title}
      </h3>
      <p className="mt-2 text-sm text-foreground">{message}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
