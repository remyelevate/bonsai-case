"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import type { UserSettingsView } from "@/features/settings/types";
import { updateCheckItemLimitAction } from "@/server/actions/settings";

type CheckItemLimitFormProps = {
  initialSettings: UserSettingsView;
};

export function CheckItemLimitForm({ initialSettings }: CheckItemLimitFormProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [value, setValue] = useState(
    initialSettings.checkItemLimit?.toString() ?? "",
  );

  return (
    <form
      className="flex max-w-md flex-col gap-4"
      onSubmit={async (event) => {
        event.preventDefault();
        setError(null);
        setSavedMessage(null);
        setIsLoading(true);

        const result = await updateCheckItemLimitAction({
          checkItemLimit: value.trim(),
        });

        setIsLoading(false);

        if (!result.success) {
          setError(result.error);
          return;
        }

        setValue(result.data.checkItemLimit?.toString() ?? "");
        setSavedMessage("Instellingen opgeslagen.");
        router.refresh();
      }}
    >
      {error ? <ErrorState message={error} /> : null}
      {savedMessage ? (
        <p className="text-sm text-[var(--status-success)]" role="status">
          {savedMessage}
        </p>
      ) : null}
      <Input
        label="Limiet checklistitems"
        name="checkItemLimit"
        type="number"
        min={1}
        step={1}
        inputMode="numeric"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Volledige checklist"
        hint="Laat leeg om elk checklistitem uit te voeren. Stel een getal in om het aantal beoordeelde items per analyse te beperken (handig voor lokaal testen)."
      />
      <div className="flex gap-3">
        <Button type="submit" isLoading={isLoading}>
          Instellingen opslaan
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={isLoading}
          onClick={() => {
            setValue("");
            setError(null);
            setSavedMessage(null);
          }}
        >
          Limiet wissen
        </Button>
      </div>
    </form>
  );
}
