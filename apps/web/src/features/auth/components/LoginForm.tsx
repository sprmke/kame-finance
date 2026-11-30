"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import { Loader2, Terminal } from "lucide-react";

import { Button } from "@/components/ui/button";
import { GoogleIcon } from "@/components/ui/icons";
import { ROUTES } from "@/config/routes";
import { DEV_LOCAL_AUTH_PROVIDER_ID } from "@/lib/auth/dev-local-auth";

interface LoginFormProps {
  devLocalAuth?: boolean;
}

export function LoginForm({ devLocalAuth = false }: LoginFormProps) {
  const [loading, setLoading] = useState<"google" | "dev" | null>(null);

  async function handleGoogleSignIn() {
    setLoading("google");
    await signIn("google", { callbackUrl: ROUTES.dashboard.root });
  }

  async function handleDevSignIn() {
    setLoading("dev");
    await signIn(DEV_LOCAL_AUTH_PROVIDER_ID, {
      callbackUrl: ROUTES.dashboard.root,
    });
  }

  return (
    <div className="flex w-full flex-col gap-3">
      <Button
        type="button"
        size="lg"
        className="w-full"
        disabled={loading !== null}
        onClick={handleGoogleSignIn}
      >
        {loading === "google" ? (
          <Loader2 className="animate-spin" />
        ) : (
          <span className="flex size-5 items-center justify-center rounded-full bg-white">
            <GoogleIcon className="size-3.5" />
          </span>
        )}
        {loading === "google" ? "Redirecting…" : "Continue with Google"}
      </Button>
      {devLocalAuth ? (
        <>
          <div className="flex items-center gap-3 py-1 text-xs text-quiet">
            <span className="h-px flex-1 bg-border" />
            or
            <span className="h-px flex-1 bg-border" />
          </div>
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="w-full"
            disabled={loading !== null}
            onClick={handleDevSignIn}
          >
            {loading === "dev" ? (
              <Loader2 className="animate-spin" />
            ) : (
              <Terminal />
            )}
            {loading === "dev" ? "Redirecting…" : "Continue locally"}
          </Button>
        </>
      ) : null}
    </div>
  );
}
