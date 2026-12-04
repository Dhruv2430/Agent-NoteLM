import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Bot,
  CheckCircle2,
  FileText,
  Plus,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { getCurrentUser } from "@/lib/auth/session";

  export default async function HomePage() {
    const user = await getCurrentUser();

    const initials = user?.name
      ? user.name
        .split(/\s+/)
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
      : "U";

    return (
        <div className="relative min-h-screen overflow-x-hidden bg-[#07090f] text-zinc-100">
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 overflow-hidden"
          >
            <div className="absolute -top-44 left-1/4 h-[480px] w-[480px] rounded-full bg-sky-500/12 blur-[130px]" />
            <div className="absolute right-1/4 -bottom-44 h-[480px] w-[480px] rounded-full bg-indigo-500/12 blur-[130px]" />
          </div>

          {/* Top Navigation */}
          <header className="sticky top-0 z-40 border-b border-white/10 bg-[#07090f]/80 backdrop-blur-xl">
            <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
              <Link
                href="/"
                className="flex items-center gap-2.5 text-zinc-100 transition-opacity hover:opacity-90"
              >
                <span className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-500 text-zinc-950 shadow-md shadow-sky-500/20">
                  <BookOpen className="size-4 stroke-[2.4]" />
                </span>
                <span className="text-base font-semibold tracking-tight">
                  Agent-NoteLM
                </span>
              </Link>

              {user ? (
                <div className="flex items-center gap-3">
                  <div className="hidden items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.04] py-1 pr-3 pl-1.5 sm:flex">
                    <Avatar size="sm">
                      {user.image && <AvatarImage src={user.image} alt={user.name} />}
                      <AvatarFallback className="bg-sky-500/20 text-[11px] font-semibold text-sky-300">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-xs font-medium text-zinc-200">
                      {user.name}
                    </span>
                  </div>
                  <SignOutButton />
                </div>
              ) : (
                <div className="flex items-center gap-2.5">
                  <Button
                    variant="ghost"
                    render={<Link href="/sign-in" />}
                    className="h-9 rounded-xl px-3.5 text-sm text-zinc-300 hover:bg-white/[0.06] hover:text-white"
                  >
                    Sign in
                  </Button>
                  <Button
                    render={<Link href="/sign-up" />}
                    className="h-9 rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 px-4 text-sm font-semibold text-zinc-950 shadow-md shadow-sky-500/20 hover:from-sky-300 hover:to-blue-400"
                  >
                    Get started
                  </Button>
                </div>
              )}
            </div>
          </header>

          <main className="relative mx-auto max-w-6xl px-6 py-14">
            {user ? (
              <div className="space-y-8">
                {/* Authenticated Workspace Banner */}
                <section className="rounded-2xl border border-white/10 bg-zinc-950/80 p-7 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-9">
                  <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
                    <div className="flex items-start gap-4">
                      <Avatar size="lg" className="ring-2 ring-sky-400/30">
                        {user.image && (
                          <AvatarImage src={user.image} alt={user.name} />
                        )}
                        <AvatarFallback className="bg-sky-500/20 font-semibold text-sky-300">
                          {initials}
                        </AvatarFallback>
                      </Avatar>
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h1 className="text-2xl font-semibold tracking-tight text-white">
                            Welcome, {user.name}
                          </h1>
                          <Badge className="border border-emerald-500/30 bg-emerald-500/10 text-emerald-300">
                            <CheckCircle2 className="mr-1 size-3" />
                            Active session
                          </Badge>
                        </div>
                        <p className="text-sm text-zinc-400">{user.email}</p>
                        <p className="text-xs text-zinc-500">
                          Synced in PostgreSQL · User ID{" "}
                          <code className="rounded bg-white/5 px-1.5 py-0.5 text-zinc-300">
                            {user.id}
                          </code>
                        </p>
                      </div>
                    </div>

                    <Button
                      type="button"
                      disabled
                      className="h-10 gap-2 rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 px-4 text-sm font-semibold text-zinc-950 opacity-80"
                    >
                      <Plus className="size-4" />
                      <span>New Notebook (Coming Next)</span>
                    </Button>
                  </div>
                </section>

                {/* Starter Workspace Grid */}
                <section className="grid gap-5 md:grid-cols-3">
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
                    <div className="mb-4 flex size-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
                      <BookOpen className="size-5" />
                    </div>
                    <h2 className="text-base font-semibold text-white">
                      Notebooks
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
                      Organize projects, research topics, and meeting collections
                      into dedicated AI notebooks.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
                    <div className="mb-4 flex size-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
                      <FileText className="size-5" />
                    </div>
                    <h2 className="text-base font-semibold text-white">
                      Smart Notes
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
                      Write markdown notes linked directly to uploaded sources and
                      agent-generated insights.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
                    <div className="mb-4 flex size-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                      <Bot className="size-5" />
                    </div>
                    <h2 className="text-base font-semibold text-white">
                      AI Research Agents
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
                      Ask grounded questions, generate study briefs, and synthesize
                      across multiple notes.
                    </p>
                  </div>
                </section>
              </div>
            ) : (
              <div className="mx-auto max-w-3xl py-10 text-center">
                <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1 text-xs font-medium text-zinc-300">
                  <Sparkles className="size-3.5 text-sky-400" />
                  AI Agentic Notebook Platform
                </div>

                <h1 className="text-4xl leading-tight font-semibold tracking-tight text-white sm:text-5xl">
                  Your thinking workspace,{" "}
                  <span className="bg-gradient-to-r from-sky-300 via-blue-400 to-indigo-300 bg-clip-text text-transparent">
                    amplified by AI agents
                  </span>
                  .
                </h1>

                <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-zinc-400">
                  Create structured notebooks, capture ideas effortlessly, and let
                  autonomous AI agents synthesize insights from your notes.
                </p>

                <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
                  <Button
                    render={<Link href="/sign-up" />}
                    className="h-11 gap-2 rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 px-6 text-sm font-semibold text-zinc-950 shadow-lg shadow-sky-500/20 hover:from-sky-300 hover:to-blue-400"
                  >
                    <span>Create free account</span>
                    <ArrowRight className="size-4" />
                  </Button>
                  <Button
                    variant="outline"
                    render={<Link href="/sign-in" />}
                    className="h-11 rounded-xl border-white/15 bg-white/[0.04] px-6 text-sm font-medium text-zinc-100 hover:bg-white/[0.08] hover:text-white"
                  >
                    Sign in
                  </Button>
                </div>

                <div className="mt-12 inline-flex items-center gap-2 text-xs text-zinc-500">
                  <ShieldCheck className="size-4 text-emerald-400/80" />
                  <span>
                    Email/password &amp; Google OAuth powered by CloudHike
                    Authentication
                  </span>
                </div>
              </div>
            )}
          </main>
        </div>
        );
}
