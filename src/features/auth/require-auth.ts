import { headers } from "next/headers";

import { auth } from "@/features/auth/auth";
import { UnauthorizedError } from "@/lib/errors";

export async function getSession() {
  return auth.api.getSession({
    headers: await headers(),
  });
}

export async function requireAuth() {
  const session = await getSession();

  if (!session?.user) {
    throw new UnauthorizedError();
  }

  return session;
}
