import { redirect } from "next/navigation";

import { getSession } from "@/features/auth/require-auth";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  if (session?.user) {
    redirect("/dashboard");
  }

  return (
    <div className="flex min-h-full flex-col items-center justify-center px-4 py-12">
      <div className="mb-8 text-center">
        <p className="text-sm font-semibold uppercase tracking-wider text-primary">
          Bonsai Case
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Annual account checklist review
        </p>
      </div>
      {children}
    </div>
  );
}
