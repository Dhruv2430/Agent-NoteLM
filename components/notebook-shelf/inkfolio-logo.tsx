import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface InkfolioLogoProps {
  href?: string;
  className?: string;
  showTagline?: boolean;
}

/**
 * Tactile Inkfolio brand mark combining a bound notebook silhouette
 * in deep forest green with a warm orange page ribbon.
 */
export function InkfolioLogo({
  href = "/",
  className,
  showTagline = false,
}: InkfolioLogoProps) {
  const content = (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span className="relative flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-[#23483D] text-[#FFFEFA] ring-1 ring-[#172F29]/15">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          className="size-4.5"
        >
          {/* Notebook cover */}
          <rect
            x="5"
            y="3.5"
            width="14"
            height="17"
            rx="2.2"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          {/* Binding spine */}
          <line
            x1="8.75"
            y1="3.75"
            x2="8.75"
            y2="20.25"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeOpacity="0.65"
          />
          {/* Warm orange bookmark ribbon */}
          <path
            d="M14.25 3.75V10.5L15.75 9.2L17.25 10.5V3.75"
            fill="#D98252"
          />
          {/* Ruled lines */}
          <line
            x1="11.2"
            y1="13.2"
            x2="16.4"
            y2="13.2"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeOpacity="0.8"
          />
          <line
            x1="11.2"
            y1="16.2"
            x2="15.1"
            y2="16.2"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeOpacity="0.55"
          />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-[16px] font-semibold tracking-tight text-[#172F29]">
          Inkfolio
        </span>
        {showTagline && (
          <span className="mt-0.5 text-[11px] font-normal text-[#62675F]">
            Thinking Workspace
          </span>
        )}
      </span>
    </span>
  );

  if (!href) {
    return content;
  }

  return (
    <Link
      href={href}
      className="rounded-lg transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23483D]"
    >
      {content}
    </Link>
  );
}
