"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { authClient } from "@/features/auth/client";
import { Button } from "@/components/ui/button";

export function SignOutButton() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      isLoading={isLoading}
      onClick={async () => {
        setIsLoading(true);
        await authClient.signOut();
        router.push("/sign-in");
        router.refresh();
      }}
    >
      Uitloggen
    </Button>
  );
}
