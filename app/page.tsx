import React from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Check, FileText, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InkfolioLogo } from "@/components/notebook-shelf/inkfolio-logo";
import { NotebookShelf } from "@/components/notebook-shelf/notebook-shelf";
import { getCurrentUser } from "@/lib/auth/session";
import { listUserNotebooks } from "@/lib/notebooks/queries";

export default async function HomePage() {
  const user = await getCurrentUser();

  if (user) {
    const notebooks = await listUserNotebooks(user.id);
    return (
      <NotebookShelf
        user={{
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
        }}
        initialNotebooks={notebooks}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F4EC] text-[#252923]">
          <header className="sticky top-0 z-40 border-b border-[#E5E1D7] bg-[#FFFEFA]">
            <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 md:px-6 xl:px-10">
              <InkfolioLogo href="/" />

              <div className="flex items-center gap-2.5">
                <Button
                  variant="ghost"
                  render={<Link href="/sign-in" />}
                  className="h-10 rounded-lg px-4 text-sm font-medium text-[#252923] hover:bg-[#F7F4EC] hover:text-[#172F29]"
                >
                  Sign in
                </Button>
                <Button
                  render={<Link href="/sign-up" />}
                  className="h-10 rounded-lg bg-[#23483D] px-4 text-sm font-semibold text-[#FFFEFA] hover:bg-[#172F29]"
                >
                  Get started
                </Button>
              </div>
            </div>
          </header>

            <main className="mx-auto max-w-[1440px] px-4 py-14 md:px-6 md:py-20 xl:px-10">
              <div className="grid items-center gap-12 lg:grid-cols-12">
                {/* Editorial Intro */}
                <div className="space-y-6 lg:col-span-6">
                    <div className="inline-flex items-center gap-2 rounded-[4px] border border-[#E5E1D7] bg-[#FFFEFA] px-2.5 py-1 text-xs font-medium text-[#62675F]">
                      <span className="size-1.5 rounded-full bg-[#D98252]" />
                      <span>AI-agentic notebook workspace</span>
                    </div>

                      <h1 className="font-serif text-[44px] leading-[1.06] font-normal tracking-[-0.025em] text-[#172F29] sm:text-[56px]">
                        Think freely on the page. Let your research partner organize the
                        rest.
                      </h1>

                        <p className="max-w-lg text-base leading-[1.6] text-[#62675F]">
                          Inkfolio pairs a calm, paper-first notebook canvas with a
                          contextual AI research partner&mdash;so your ideas stay at the
                          center while sources, drafts, and summaries stay grounded.
                        </p>

                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          <Button
                            render={<Link href="/sign-up" />}
                            className="h-11 gap-2 rounded-lg bg-[#23483D] px-5 text-sm font-semibold text-[#FFFEFA] hover:bg-[#172F29]"
                          >
                            <span>Create free account</span>
                            <ArrowRight className="size-4" />
                          </Button>
                          <Button
                            variant="outline"
                            render={<Link href="/sign-in" />}
                            className="h-11 rounded-lg border-[#E5E1D7] bg-[#FFFEFA] px-5 text-sm font-medium text-[#252923] hover:bg-[#EFECE3]"
                          >
                            Sign in to shelf
                          </Button>
                        </div>
                      </div>

                      {/* Tactile Notebook Surface Preview (flat paper card, no nested rounded borders) */}
                      <div className="lg:col-span-6">
                            <div className="overflow-hidden rounded-xl border border-[#E5E1D7] bg-[#FFFEFA] shadow-[0_10px_28px_-12px_rgba(23,47,41,0.12)]">
                              <div className="flex items-center justify-between border-b border-[#E5E1D7] bg-[#F7F4EC] px-5 py-3">
                                <div className="flex items-center gap-2 text-xs font-medium text-[#252923]">
                                  <BookOpen className="size-4 text-[#23483D]" />
                                  <span>Field Notes &mdash; Literature Review</span>
                                </div>
                                  <span className="rounded-[4px] bg-[#DCE8E1] px-2 py-0.5 text-[11px] font-medium text-[#172F29]">
                                    Paper View
                                  </span>
                              </div>

                                    <div className="grid divide-y divide-[#E5E1D7] sm:grid-cols-12 sm:divide-x sm:divide-y-0">
                                      <div className="space-y-4 p-6 sm:col-span-7">
                                        <p className="font-serif text-[26px] leading-tight text-[#172F29]">
                                          Synthesis &amp; Open Questions
                                        </p>
                                          <p className="text-sm leading-[1.6] text-[#62675F]">
                                            Compare experimental setups across saved papers while
                                            keeping direct page citations attached to each claim.
                                          </p>
                                            <div className="rounded-[4px] bg-[#E8C96A]/35 p-3.5">
                                              <p className="text-[11px] font-semibold text-[#252923]">
                                                Margin note
                                              </p>
                                                <p className="mt-1 font-[family-name:var(--font-handwriting)] text-[21px] leading-snug text-[#252923]">
                                                  Verify sample size assumptions in Section 3 before final
                                                  draft.
                                                </p>
                                            </div>
                                          </div>

                                                <div className="flex flex-col justify-between bg-[#F7F4EC]/55 p-5 sm:col-span-5">
                                                  <div className="space-y-3">
                                                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#23483D]">
                                                      <Sparkles className="size-4 text-[#D98252]" />
                                                      <span>Agent Partner</span>
                                                    </div>
                                                        <div className="space-y-2 text-xs text-[#62675F]">
                                                          <div className="flex items-center gap-2">
                                                            <FileText className="size-3.5 text-[#23483D]" />
                                                            <span>Source-cited summary</span>
                                                          </div>
                                                            <div className="flex items-center gap-2">
                                                              <Check className="size-3.5 text-[#477A5C]" />
                                                              <span>Preview before insert</span>
                                                            </div>
                                                          </div>
                                                        </div>

                                                          <div className="mt-6 border-t border-[#E5E1D7] pt-3 font-mono text-[11px] text-[#62675F]">
                                                            Human-first · Grounded
                                                          </div>
                                                        </div>
                                                      </div>
                                                    </div>
                                                  </div>
                                                </div>
                                              </main>
                                            </div>
                                            );
}
