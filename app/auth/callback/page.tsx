"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, BookOpen, Loader2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function completeOAuth() {
      const hash = window.location.hash.startsWith("#")
        ? window.location.hash.slice(1)
        : window.location.hash;
      const params = new URLSearchParams(hash);
      const token = params.get("token");
      const oauthError = params.get("error");

      // Immediately strip the sensitive token fragment from browser history.
      if (window.location.hash) {
        window.history.replaceState(
          null,
          "",
          window.location.pathname + window.location.search
        );
      }

      if (oauthError) {
        if (active) {
          setErrorMessage(
            oauthError === "access_denied"
              ? "Google sign-in was canceled."
              : "Google sign-in could not be completed. Please try again."
          );
        }
        return;
      }

      if (!token) {
        if (active) {
          setErrorMessage(
            "Missing authentication token in callback. Please sign in again."
          );
        }
        return;
      }

      try {
        const response = await fetch("/api/auth/session", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ token }),
        });

        const payload = (await response.json()) as {
          error?: string;
          redirectTo?: string;
        };

        if (!response.ok) {
          if (active) {
            setErrorMessage(
              payload.error || "Unable to verify your session. Please sign in."
            );
          }
          return;
        }

        if (active) {
          router.replace(payload.redirectTo || "/");
          router.refresh();
        }
      } catch {
        if (active) {
          setErrorMessage(
            "Network error while completing sign-in. Please try again."
          );
        }
      }
    }

    completeOAuth();
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <div className="dark relative flex min-h-screen items-center justify-center bg-[#07090f] px-4 text-zinc-100 antialiased">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-zinc-950/90 p-8 text-center shadow-2xl shadow-black/60">
        <div className="mx-auto mb-5 flex size-12 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-500 text-zinc-950 shadow-lg shadow-sky-500/20">
          <BookOpen className="size-5 stroke-[2.3]" />
        </div>

        {errorMessage ? (
          <div className="space-y-5 text-left">
            <Alert
              variant="destructive"
              className="border-rose-500/30 bg-rose-500/10 text-rose-200"
            >
              <AlertCircle className="size-4 text-rose-400" />
              <AlertTitle className="text-rose-100">
                Authentication failed
              </AlertTitle>
              <AlertDescription className="text-rose-200/90">
                {errorMessage}
              </AlertDescription>
            </Alert>
            <div className="flex gap-3">
              <Button
                render={<Link href="/sign-in" />}
                className="h-10 flex-1 rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 text-sm font-semibold text-zinc-950 hover:from-sky-300 hover:to-blue-400"
              >
                Back to Sign In
              </Button>
              <Button
                variant="outline"
                render={<Link href="/sign-up" />}
                className="h-10 flex-1 rounded-xl border-white/15 bg-white/[0.04] text-sm text-zinc-100 hover:bg-white/[0.08]"
              >
                Create Account
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-center gap-2 text-base font-medium text-white">
              <Loader2 className="size-4 animate-spin text-sky-400" />
              <span>Completing Google sign-in</span>
            </div>
            <p className="text-sm text-zinc-400">
              Securing your session and preparing your Agent-NoteLM workspace...
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
