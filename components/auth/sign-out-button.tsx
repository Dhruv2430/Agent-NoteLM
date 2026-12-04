"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";

interface SignOutButtonProps {
  className?: string;
}

export function SignOutButton({ className }: SignOutButtonProps) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch("/api/auth/sign-out", { method: "POST" });
      router.push("/sign-in");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      disabled={signingOut}
      onClick={handleSignOut}
      className={
        className ??
        "h-9 gap-2 rounded-xl border-white/15 bg-white/[0.04] text-zinc-200 hover:bg-white/[0.08] hover:text-white"
      }
    >
      {signingOut ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <LogOut className="size-4" />
      )}
      <span>{signingOut ? "Signing out..." : "Sign out"}</span>
    </Button>
  );
}
