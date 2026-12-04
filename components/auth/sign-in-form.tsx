"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, Loader2, Mail } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { PasswordField } from "@/components/auth/password-field";
import {
  validateEmail,
  validateSignInInput,
  validateSignInPassword,
  type SignInFieldErrors,
} from "@/lib/auth/validation";

interface SignInFormProps {
  nextPath?: string;
  initialError?: string;
}

export function SignInForm({
  nextPath = "/",
  initialError,
}: SignInFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<SignInFieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(
    initialError ?? null
  );
  const [submitting, setSubmitting] = useState(false);

  function validateField(field: keyof SignInFieldErrors) {
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (field === "email") {
        const err = validateEmail(email);
        if (err) next.email = err;
        else delete next.email;
      }
      if (field === "password") {
        const err = validateSignInPassword(password);
        if (err) next.password = err;
        else delete next.password;
      }
      return next;
    });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);

    const validation = validateSignInInput({ email, password });
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }
    setFieldErrors({});
    setSubmitting(true);

    try {
      const response = await fetch("/api/auth/sign-in", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(validation.data),
      });

      const payload = (await response.json()) as {
        error?: string;
        fieldErrors?: SignInFieldErrors;
      };

      if (!response.ok) {
        if (payload.fieldErrors) {
          setFieldErrors(payload.fieldErrors);
        }
        setServerError(payload.error || "Invalid email or password.");
        return;
      }

      router.push(nextPath);
      router.refresh();
    } catch {
      setServerError("Network error while signing in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      {serverError && (
        <Alert
          variant="destructive"
          className="border-rose-500/30 bg-rose-500/10 text-rose-200"
        >
          <AlertCircle className="size-4 text-rose-400" />
          <AlertDescription className="text-rose-200">
            {serverError}
          </AlertDescription>
        </Alert>
      )}

      <GoogleAuthButton
        label="Continue with Google"
        nextPath={nextPath}
        disabled={submitting}
      />

      <div className="relative flex items-center py-1">
        <div className="h-px flex-1 bg-white/10" />
        <span className="px-3 text-[11px] font-medium tracking-wider text-zinc-500 uppercase">
          or continue with email
        </span>
        <div className="h-px flex-1 bg-white/10" />
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="signin-email" className="text-xs font-medium text-zinc-200">
            Email address
          </Label>
          <div className="relative">
            <Mail
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-500"
            />
            <Input
              id="signin-email"
              name="email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) {
                  const err = validateEmail(e.target.value);
                  setFieldErrors((prev) =>
                    err ? { ...prev, email: err } : { ...prev, email: undefined }
                  );
                }
              }}
              onBlur={() => validateField("email")}
              placeholder="ada@example.com"
              autoComplete="email"
              disabled={submitting}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "signin-email-error" : undefined}
              className="h-10 rounded-xl border-white/10 bg-white/[0.04] pl-9 text-sm text-zinc-100 placeholder:text-zinc-500 focus-visible:border-sky-400/60 focus-visible:ring-sky-400/20"
            />
          </div>
          {fieldErrors.email && (
            <p id="signin-email-error" className="text-xs text-rose-400">
              {fieldErrors.email}
            </p>
          )}
        </div>

        <PasswordField
          id="signin-password"
          name="password"
          label="Password"
          value={password}
          onChange={(val) => {
            setPassword(val);
            if (fieldErrors.password) {
              const err = validateSignInPassword(val);
              setFieldErrors((prev) =>
                err ? { ...prev, password: err } : { ...prev, password: undefined }
              );
            }
          }}
          onBlur={() => validateField("password")}
          autoComplete="current-password"
          error={fieldErrors.password}
          disabled={submitting}
        />

        <Button
          type="submit"
          disabled={submitting}
          className="mt-1 h-10 w-full gap-2 rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 text-sm font-semibold text-zinc-950 shadow-lg shadow-sky-500/20 transition-all hover:from-sky-300 hover:to-blue-400"
        >
          {submitting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              <span>Signing in...</span>
            </>
          ) : (
            <>
              <span>Sign in to workspace</span>
              <ArrowRight className="size-4" />
            </>
          )}
        </Button>
      </form>
    </div>
  );
}
