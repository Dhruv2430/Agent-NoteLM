"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  CreditCard,
  Loader2,
  LogOut,
  Plus,
  Search,
  Settings,
  Sparkles,
  X,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { InkfolioLogo } from "@/components/notebook-shelf/inkfolio-logo";

export type AccountDialogSection = "settings" | "billing" | "whats-new";

export interface ShelfUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
}

interface ShelfHeaderProps {
  user: ShelfUser;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onCreateNotebookClick: () => void;
  onSelectAccountSection: (section: AccountDialogSection) => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  return parts
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function ShelfHeader({
  user,
  searchQuery,
  onSearchChange,
  onCreateNotebookClick,
  onSelectAccountSection,
}: ShelfHeaderProps) {
  const router = useRouter();
  const desktopSearchRef = useRef<HTMLInputElement>(null);
  const mobileSearchRef = useRef<HTMLInputElement>(null);
  const [signingOut, setSigningOut] = useState(false);
  const initials = getInitials(user.name);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const isEditable =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (desktopSearchRef.current && desktopSearchRef.current.offsetParent) {
          desktopSearchRef.current.focus();
        } else {
          mobileSearchRef.current?.focus();
        }
      } else if (!isEditable && event.key === "/") {
        event.preventDefault();
        if (desktopSearchRef.current && desktopSearchRef.current.offsetParent) {
          desktopSearchRef.current.focus();
        } else {
          mobileSearchRef.current?.focus();
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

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
    <header className="sticky top-0 z-40 border-b border-[#E5E1D7] bg-[#FFFEFA]">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 py-2.5 md:h-[60px] md:flex-row md:items-center md:justify-between md:px-6 md:py-0 lg:h-16 xl:px-10">
        {/* Left: App logo and name */}
        <div className="flex min-h-11 items-center justify-between gap-3 md:min-h-0">
          <InkfolioLogo href="/" />

          {/* Mobile right controls */}
          <div className="flex items-center gap-2 md:hidden">
            <Button
              type="button"
              onClick={onCreateNotebookClick}
              className="h-10 gap-1.5 rounded-lg bg-[#23483D] px-3.5 text-sm font-semibold text-[#FFFEFA] transition-colors duration-[140ms] hover:bg-[#172F29] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23483D]"
            >
              <Plus className="size-4 stroke-[2]" />
              <span>Add New Notebook</span>
            </Button>

            <AccountDropdown
              user={user}
              initials={initials}
              signingOut={signingOut}
              onSelectAccountSection={onSelectAccountSection}
              onSignOut={handleSignOut}
            />
          </div>
        </div>

        {/* Desktop & Tablet right controls: Search + Create Notebook + Avatar dropdown */}
        <div className="hidden items-center gap-3 md:flex">
          <div className="relative w-64 lg:w-72">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#92958C]"
            />
            <Input
              ref={desktopSearchRef}
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search notebooks..."
              aria-label="Search notebooks"
              className="h-10 rounded-lg border-[#E5E1D7] bg-[#FFFEFA] pr-11 pl-9 text-sm text-[#252923] placeholder:text-[#92958C] focus-visible:border-[#23483D] focus-visible:ring-2 focus-visible:ring-[#23483D]/20"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-[#62675F] transition-colors duration-[140ms] hover:bg-[#F7F4EC] hover:text-[#252923]"
              >
                <X className="size-3.5" />
              </button>
            ) : (
              <kbd
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 rounded border border-[#E5E1D7] bg-[#F7F4EC] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#62675F]"
              >
                /
              </kbd>
            )}
          </div>

          <Button
            type="button"
            onClick={onCreateNotebookClick}
            className="h-10 gap-2 rounded-lg bg-[#23483D] px-4 text-sm font-semibold text-[#FFFEFA] transition-colors duration-[140ms] hover:bg-[#172F29] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23483D]"
          >
            <Plus className="size-4 stroke-[2]" />
            <span>Add New Notebook</span>
          </Button>

          <AccountDropdown
            user={user}
            initials={initials}
            signingOut={signingOut}
            onSelectAccountSection={onSelectAccountSection}
            onSignOut={handleSignOut}
          />
        </div>

        {/* Mobile search row */}
        <div className="relative md:hidden">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#92958C]"
          />
          <Input
            ref={mobileSearchRef}
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search notebooks..."
            aria-label="Search notebooks"
            className="h-10 rounded-lg border-[#E5E1D7] bg-[#FFFEFA] pr-10 pl-9 text-sm text-[#252923] placeholder:text-[#92958C] focus-visible:border-[#23483D] focus-visible:ring-2 focus-visible:ring-[#23483D]/20"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded text-[#62675F] hover:text-[#252923]"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

interface AccountDropdownProps {
  user: ShelfUser;
  initials: string;
  signingOut: boolean;
  onSelectAccountSection: (section: AccountDialogSection) => void;
  onSignOut: () => void;
}

function AccountDropdown({
  user,
  initials,
  signingOut,
  onSelectAccountSection,
  onSignOut,
}: AccountDropdownProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Open account menu"
        className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E5E1D7] bg-[#FFFEFA] pr-2 pl-1.5 transition-colors duration-[140ms] outline-none hover:border-[#D5D0C5] hover:bg-[#F7F4EC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23483D]"
      >
        <Avatar className="size-8 after:border-[#E5E1D7]">
          {user.image && <AvatarImage src={user.image} alt={user.name} />}
          <AvatarFallback className="bg-[#DCE8E1] text-xs font-semibold text-[#172F29]">
            {initials}
          </AvatarFallback>
        </Avatar>
        <ChevronDown className="size-3.5 text-[#62675F]" />
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-60 rounded-xl border border-[#E5E1D7] bg-[#FFFEFA] p-1.5 text-[#252923] shadow-[0_12px_30px_-8px_rgba(23,47,41,0.12),0_4px_10px_-4px_rgba(23,47,41,0.06)] ring-0"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-2.5 py-2">
            <p className="truncate text-[13px] font-semibold text-[#252923]">
              {user.name}
            </p>
            <p className="mt-0.5 truncate text-xs font-normal text-[#62675F]">
              {user.email}
            </p>
          </DropdownMenuLabel>
        </DropdownMenuGroup>

        <DropdownMenuSeparator className="my-1 bg-[#E5E1D7]" />

        <DropdownMenuGroup>
          <DropdownMenuItem
            onClick={() => onSelectAccountSection("settings")}
            className="h-10 cursor-pointer gap-2.5 rounded-lg px-2.5 text-[13px] font-medium text-[#252923] focus:bg-[#DCE8E1]/65 focus:text-[#172F29]"
          >
            <Settings className="size-4 text-[#62675F]" />
            <span>Settings</span>
          </DropdownMenuItem>

          <DropdownMenuItem
            onClick={() => onSelectAccountSection("billing")}
            className="h-10 cursor-pointer gap-2.5 rounded-lg px-2.5 text-[13px] font-medium text-[#252923] focus:bg-[#DCE8E1]/65 focus:text-[#172F29]"
          >
            <CreditCard className="size-4 text-[#62675F]" />
            <span>Pricing &amp; Billing</span>
          </DropdownMenuItem>

          <DropdownMenuItem
            onClick={() => onSelectAccountSection("whats-new")}
            className="h-10 cursor-pointer gap-2.5 rounded-lg px-2.5 text-[13px] font-medium text-[#252923] focus:bg-[#DCE8E1]/65 focus:text-[#172F29]"
          >
            <Sparkles className="size-4 text-[#D98252]" />
            <span>What&apos;s New</span>
          </DropdownMenuItem>
        </DropdownMenuGroup>

        <DropdownMenuSeparator className="my-1 bg-[#E5E1D7]" />

        <DropdownMenuItem
          variant="destructive"
          disabled={signingOut}
          onClick={onSignOut}
          className="h-10 cursor-pointer gap-2.5 rounded-lg px-2.5 text-[13px] font-medium text-[#B94C43] focus:bg-[#B94C43]/10 focus:text-[#B94C43]"
        >
          {signingOut ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <LogOut className="size-4" />
          )}
          <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
