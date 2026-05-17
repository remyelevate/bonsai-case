"use client";

import { useId, useRef, useState } from "react";

import { cn } from "@/lib/utils/cn";

export type FileUploadProps = {
  label: string;
  accept: string;
  hint?: string;
  name: string;
  required?: boolean;
  disabled?: boolean;
  onFileChange?: (file: File | null) => void;
};

export function FileUpload({
  label,
  accept,
  hint,
  name,
  required,
  disabled,
  onFileChange,
}: FileUploadProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={inputId} className="text-sm font-medium text-foreground">
        {label}
        {required ? <span className="text-[var(--status-error)]"> *</span> : null}
      </label>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        name={name}
        accept={accept}
        required={required}
        disabled={disabled}
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0] ?? null;
          setFileName(file?.name ?? null);
          onFileChange?.(file);
        }}
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        className={cn(
          "flex min-h-[7rem] w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-card px-4 py-6 text-center transition-colors",
          "hover:border-primary hover:bg-accent/40",
          "disabled:cursor-not-allowed disabled:opacity-50",
          fileName && "border-primary bg-accent/30",
        )}
      >
        <span className="text-sm font-medium text-foreground">
          {fileName ?? "Choose a file"}
        </span>
        <span className="text-xs text-muted-foreground">
          {fileName ? "Click to replace" : "Click to browse"}
        </span>
      </button>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
