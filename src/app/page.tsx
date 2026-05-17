import { redirect } from "next/navigation";

import { getSession } from "@/features/auth/require-auth";

export default async function HomePage() {
  const session = await getSession();

  if (session?.user) {
    redirect("/dashboard");
  }

  redirect("/sign-in");
}
