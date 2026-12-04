"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Mail,
  User as UserIcon,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { PasswordField } from "@/components/auth/password-field";
import {
  getPasswordStrength,
  validateEmail,
  validateName,
  validateSignUpInput,
  validateSignUpPassword,
  type SignUpFieldErrors,
} from "@/lib/auth/validation";

interface SignUpFormProps {
  nextPath?: string;
}

export function SignUpForm({ nextPath = "/" }: SignUpFormProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<SignUpFieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [verificationNotice, setVerificationNotice] = useState<string | null>(
    null
  );
  const [submitting, setSubmitting] = useState(false);

  const strength = getPasswordStrength(password);

  function validateField(field: keyof SignUpFieldErrors) {
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (field === "name") {
        const err = validateName(name);
        if (err) next.name = err;
        else delete next.name;
      } else if (field === "email") {
        const err = validateEmail(email);
        if (err) next.email = err;
        else delete next.email;
      } else if (field === "password") {
        const err = validateSignUpPassword(password);
        if (err) next.password = err;
        else delete next.password;
      } else if (field === "confirmPassword") {
        if (confirmPassword && confirmPassword !== password) {
          next.confirmPassword = "Passwords do not match.";
        } else {
          delete next.confirmPassword;
        }
      }
      return next;
    });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);
    setVerificationNotice(null);

    const validation = validateSignUpInput({
      name,
      email,
      password,
      confirmPassword,
    });
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }
    setFieldErrors({});
    setSubmitting(true);

    try {
      const response = await fetch("/api/auth/sign-up", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...validation.data,
          confirmPassword,
        }),
      });

      const payload = (await response.json()) as {
        error?: string;
        fieldErrors?: SignUpFieldErrors;
        requiresEmailVerification?: boolean;
        message?: string;
      };

      if (!response.ok) {
        if (payload.fieldErrors) {
          setFieldErrors(payload.fieldErrors);
        }
        setServerError(payload.error || "Unable to create your account.");
        return;
      }

      if (payload.requiresEmailVerification) {
        setVerificationNotice(
          payload.message ||
            "Account created. Please verify your email before signing in."
        );
        return;
      }

      router.push(nextPath);
      router.refresh();
    } catch {
      setServerError(
        "Network error while creating your account. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  const strengthColors = [
    "bg-zinc-700",
    "bg-rose-500",
    "bg-amber-500",
    "bg-sky-400",
    "bg-emerald-400",
  ];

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

      {verificationNotice && (
        <Alert className="border-emerald-500/30 bg-emerald-500/10 text-emerald-100">
          <CheckCircle2 className="size-4 text-emerald-400" />
          <AlertTitle className="text-emerald-200">Check your inbox</AlertTitle>
          <AlertDescription className="text-emerald-200/90">
            {verificationNotice}
          </AlertDescription>
        </Alert>
      )}

      <GoogleAuthButton
        label="Sign up with Google"
        nextPath={nextPath}
        disabled={submitting}
      />

      <div className="relative flex items-center py-1">
        <div className="h-px flex-1 bg-white/10" />
        <span className="px-3 text-[11px] font-medium tracking-wider text-zinc-500 uppercase">
          or register with email
        </span>
        <div className="h-px flex-1 bg-white/10" />
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="signup-name" className="text-xs font-medium text-zinc-200">
            Full name
          </Label>
          <div className="relative">
            <UserIcon
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-500"
            />
            <Input
              id="signup-name"
              name="name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (fieldErrors.name) {
                  const err = validateName(e.target.value);
                  setFieldErrors((prev) =>
                    err ? { ...prev, name: err } : { ...prev, name: undefined }
                  );
                }
              }}
              onBlur={() => validateField("name")}
              placeholder="Ada Lovelace"
              autoComplete="name"
              disabled={submitting}
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? "signup-name-error" : undefined}
              className="h-10 rounded-xl border-white/10 bg-white/[0.04] pl-9 text-sm text-zinc-100 placeholder:text-zinc-500 focus-visible:border-sky-400/60 focus-visible:ring-sky-400/20"
            />
          </div>
          {fieldErrors.name && (
            <p id="signup-name-error" className="text-xs text-rose-400">
              {fieldErrors.name}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="signup-email" className="text-xs font-medium text-zinc-200">
            Email address
          </Label>
          <div className="relative">
            <Mail
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-500"
            />
            <Input
              id="signup-email"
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
              aria-describedby={fieldErrors.email ? "signup-email-error" : undefined}
              className="h-10 rounded-xl border-white/10 bg-white/[0.04] pl-9 text-sm text-zinc-100 placeholder:text-zinc-500 focus-visible:border-sky-400/60 focus-visible:ring-sky-400/20"
            />
          </div>
          {fieldErrors.email && (
            <p id="signup-email-error" className="text-xs text-rose-400">
              {fieldErrors.email}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <PasswordField
            id="signup-password"
            name="password"
            label="Password"
            value={password}
            onChange={(val) => {
              setPassword(val);
              if (fieldErrors.password) {
                const err = validateSignUpPassword(val);
                setFieldErrors((prev) =>
                  err
                    ? { ...prev, password: err }
                    : { ...prev, password: undefined }
                );
              }
            }}
            onBlur={() => validateField("password")}
            placeholder="Create a strong password"
            autoComplete="new-password"
            error={fieldErrors.password}
            disabled={submitting}
          />

          {password.length > 0 && (
            <div className="space-y-1.5 rounded-xl border border-white/5 bg-white/[0.02] p-2.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-zinc-400">Password strength</span>
                <span className="font-medium text-zinc-200">
                  {strength.label}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {[1, 2, 3, 4].map((step) => (
                  <div
                    key={step}
                    className={`h-1 rounded-full transition-colors ${
                      strength.score >= step
                        ? strengthColors[strength.score]
                        : "bg-white/10"
                    }`}
                  />
                ))}
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 pt-0.5 text-[11px] text-zinc-400">
                <span
                  className={
                    strength.checks.minLength ? "text-emerald-400" : undefined
                  }
                >
                  8+ characters
                </span>
                <span
                  className={
                    strength.checks.hasLetter ? "text-emerald-400" : undefined
                  }
                >
                  One letter
                </span>
                <span
                  className={
                    strength.checks.hasNumber ? "text-emerald-400" : undefined
                  }
                >
                  One number
                </span>
              </div>
            </div>
          )}
        </div>

        <PasswordField
          id="signup-confirm-password"
          name="confirmPassword"
          label="Confirm password"
          value={confirmPassword}
          onChange={(val) => {
            setConfirmPassword(val);
            if (fieldErrors.confirmPassword && val === password) {
              setFieldErrors((prev) => ({
                ...prev,
                confirmPassword: undefined,
              }));
            }
          }}
          onBlur={() => validateField("confirmPassword")}
          placeholder="Re-enter your password"
          autoComplete="new-password"
          error={fieldErrors.confirmPassword}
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
              <span>Creating account...</span>
            </>
          ) : (
            <>
              <span>Create account</span>
              <ArrowRight className="size-4" />
            </>
          )}
        </Button>
      </form>
    </div>
  );
}
