import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignInForm } from "@/components/auth/sign-in-form";
import { getCurrentUser } from "@/lib/auth/session";
import { sanitizeRedirectPath } from "@/lib/auth/validation";

export const metadata: Metadata = {
  title: "Sign In | Agent-NoteLM",
  description: "Sign in to your Agent-NoteLM AI Agentic Notebook workspace.",
};

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  oauth_unavailable:
    "Google sign-in is temporarily unavailable. Please try email sign-in.",
  oauth_failed:
    "Google sign-in could not be completed. Please try again.",
  access_denied: "Google sign-in was canceled before completion.",
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const rawNext = typeof params.next === "string" ? params.next : undefined;
  const nextPath = sanitizeRedirectPath(rawNext, "/");

  const user = await getCurrentUser();
  if (user) {
    redirect(nextPath);
  }

  const rawError = typeof params.error === "string" ? params.error : undefined;
  const initialError = rawError
    ? OAUTH_ERROR_MESSAGES[rawError] ||
      "Authentication could not be completed. Please try again."
    : undefined;

  const signUpHref =
    nextPath !== "/"
      ? `/sign-up?next=${encodeURIComponent(nextPath)}`
      : "/sign-up";

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to access your notebooks, notes, and AI research agents."
      footer={
        <>
          New to Agent-NoteLM?{" "}
          <Link
            href={signUpHref}
            className="font-medium text-sky-400 transition-colors hover:text-sky-300"
          >
            Create an account
          </Link>
        </>
      }
    >
      <SignInForm nextPath={nextPath} initialError={initialError} />
    </AuthShell>
  );
}
