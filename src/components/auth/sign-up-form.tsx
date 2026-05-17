"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { authClient } from "@/features/auth/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";

export function SignUpForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Create account</CardTitle>
        <CardDescription>
          Start reviewing annual accounts against your SRA checklist.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="flex flex-col gap-4"
          onSubmit={async (event) => {
            event.preventDefault();
            setError(null);
            setIsLoading(true);

            const formData = new FormData(event.currentTarget);
            const name = String(formData.get("name") ?? "");
            const email = String(formData.get("email") ?? "");
            const password = String(formData.get("password") ?? "");

            const result = await authClient.signUp.email({
              name,
              email,
              password,
              callbackURL: "/dashboard",
            });

            setIsLoading(false);

            if (result.error) {
              setError(
                result.error.message ||
                  result.error.statusText ||
                  "Unable to create account. Please try again.",
              );
              return;
            }

            router.push("/dashboard");
            router.refresh();
          }}
        >
          {error ? <ErrorState message={error} /> : null}
          <Input label="Name" name="name" autoComplete="name" required />
          <Input
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            required
          />
          <Input
            label="Password"
            name="password"
            type="password"
            autoComplete="new-password"
            hint="At least 8 characters"
            required
            minLength={8}
          />
          <Button type="submit" className="w-full" isLoading={isLoading}>
            Create account
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link href="/sign-in" className="font-medium text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
