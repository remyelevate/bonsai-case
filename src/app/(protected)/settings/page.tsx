import type { Metadata } from "next";

import { CheckItemLimitForm } from "@/components/settings/check-item-limit-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { PageHeader } from "@/components/ui/page-header";
import { getUserSettingsAction } from "@/server/actions/settings";

export const metadata: Metadata = {
  title: "Instellingen | Bonsai Case",
};

export default async function SettingsPage() {
  const result = await getUserSettingsAction();

  if (!result.success) {
    return <ErrorState message={result.error} />;
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Instellingen"
        description="Stel in hoe analyses op je account worden uitgevoerd."
      />

      <Card>
        <CardHeader>
          <CardTitle>Checklistcontroles</CardTitle>
          <CardDescription>
            Bepaal hoeveel checklistitems per analyse worden beoordeeld. Geldt
            voor nieuwe controles en voortgangstellingen op bestaande analyses.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CheckItemLimitForm initialSettings={result.data} />
        </CardContent>
      </Card>
    </div>
  );
}
