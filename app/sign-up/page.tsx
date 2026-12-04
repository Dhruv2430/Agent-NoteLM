import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignUpForm } from "@/components/auth/sign-up-form";
import { getCurrentUser } from "@/lib/auth/session";
import { sanitizeRedirectPath } from "@/lib/auth/validation";

export const metadata: Metadata = {
  title: "Create Account | Agent-NoteLM",
  description:
    "Create your Agent-NoteLM account to start building AI-powered notebooks.",
};

export default async function SignUpPage({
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

  const signInHref =
    nextPath !== "/"
      ? `/sign-in?next=${encodeURIComponent(nextPath)}`
      : "/sign-in";

  return (
    <AuthShell
      title="Create your account"
      subtitle="Set up your personal AI Agentic Notebook workspace in seconds."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href={signInHref}
            className="font-medium text-sky-400 transition-colors hover:text-sky-300"
          >
            Sign in
          </Link>
        </>
      }
    >
      <SignUpForm nextPath={nextPath} />
    </AuthShell>
  );
}
