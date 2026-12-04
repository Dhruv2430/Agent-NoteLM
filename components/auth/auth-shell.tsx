import React from "react";
import Link from "next/link";
import { BookOpen, Sparkles, ShieldCheck, Layers } from "lucide-react";

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}

export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <div className="dark relative min-h-screen bg-[#07090f] text-zinc-100 antialiased selection:bg-sky-500/30 selection:text-sky-100">
      {/* Ambient background gradients */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-40 -left-40 h-[520px] w-[520px] rounded-full bg-sky-500/12 blur-[120px]" />
        <div className="absolute -right-40 -bottom-40 h-[520px] w-[520px] rounded-full bg-indigo-500/15 blur-[130px]" />
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.7) 1px, transparent 0)",
            backgroundSize: "28px 28px",
          }}
        />
      </div>

      <div className="relative mx-auto grid min-h-screen max-w-6xl grid-cols-1 lg:grid-cols-12">
        {/* Left editorial showcase */}
        <div className="hidden flex-col justify-between p-10 lg:col-span-6 lg:flex xl:p-12">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 text-zinc-100 transition-opacity hover:opacity-90"
            >
              <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-500 text-zinc-950 shadow-lg shadow-sky-500/20">
                <BookOpen className="size-4.5 stroke-[2.4]" />
              </span>
              <span className="text-lg font-semibold tracking-tight">
                Agent-NoteLM
              </span>
              <span className="rounded-full border border-sky-400/25 bg-sky-400/10 px-2 py-0.5 text-[11px] font-medium text-sky-300">
                AI Studio
              </span>
            </Link>
          </div>

          <div className="my-auto space-y-8 py-12">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-zinc-300">
                <Sparkles className="size-3.5 text-sky-400" />
                Agentic Research &amp; Living Notebooks
              </div>
              <h1 className="text-3xl leading-tight font-semibold tracking-tight text-white xl:text-4xl">
                Turn raw sources into{" "}
                <span className="bg-gradient-to-r from-sky-300 via-blue-400 to-indigo-300 bg-clip-text text-transparent">
                  grounded intelligence
                </span>
                .
              </h1>
              <p className="max-w-md text-sm leading-relaxed text-zinc-400">
                Organize notebooks, capture structured notes, and collaborate
                with autonomous AI agents that synthesize, cite, and reason over
                your knowledge base.
              </p>
            </div>

            {/* Glassmorphic notebook preview card */}
            <div className="rounded-2xl border border-white/10 bg-zinc-900/70 p-5 shadow-2xl shadow-black/50 backdrop-blur-xl">
              <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <span className="size-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]" />
                  <span className="text-xs font-medium text-zinc-200">
                    Q4 Systems Architecture Notebook
                  </span>
                </div>
                <span className="rounded-md bg-white/5 px-2 py-0.5 text-[11px] text-zinc-400">
                  3 agents active
                </span>
              </div>
              <div className="space-y-3 text-xs">
                <div className="flex items-start gap-3 rounded-xl border border-white/5 bg-white/[0.03] p-3">
                  <Layers className="mt-0.5 size-4 shrink-0 text-sky-400" />
                  <div>
                    <p className="font-medium text-zinc-200">
                      Multi-Source Citation Graph
                    </p>
                    <p className="mt-0.5 text-zinc-400">
                      Cross-referenced 14 PDFs and meeting notes with inline
                      verified citations.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-xl border border-white/5 bg-white/[0.03] p-3">
                  <Sparkles className="mt-0.5 size-4 shrink-0 text-indigo-400" />
                  <div>
                    <p className="font-medium text-zinc-200">
                      Agentic Brief Drafted
                    </p>
                    <p className="mt-0.5 text-zinc-400">
                      Generated executive summary, open questions, and action
                      items automatically.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-xs text-zinc-500">
            <ShieldCheck className="size-4 text-emerald-400/80" />
            <span>
              Secured with CloudHike Authentication &amp; HTTP-only session
              tokens
            </span>
          </div>
        </div>

        {/* Right authentication card */}
        <div className="flex flex-col justify-center px-5 py-10 sm:px-8 lg:col-span-6 lg:px-10">
          {/* Mobile brand header */}
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 text-zinc-100"
            >
              <span className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-500 text-zinc-950">
                <BookOpen className="size-4 stroke-[2.4]" />
              </span>
              <span className="text-base font-semibold tracking-tight">
                Agent-NoteLM
              </span>
            </Link>
          </div>

          <div className="mx-auto w-full max-w-[440px] rounded-2xl border border-white/10 bg-zinc-950/85 p-6 shadow-2xl shadow-black/60 ring-1 ring-white/5 backdrop-blur-xl sm:p-8">
            <div className="mb-6 space-y-1.5">
              <h2 className="text-2xl font-semibold tracking-tight text-white">
                {title}
              </h2>
              <p className="text-sm text-zinc-400">{subtitle}</p>
            </div>

            {children}

            <div className="mt-6 border-t border-white/10 pt-5 text-center text-sm text-zinc-400">
              {footer}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
