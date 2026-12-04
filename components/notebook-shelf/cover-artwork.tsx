"use client";

import React, { useId } from "react";
import { cn } from "@/lib/utils";
import { findCoverPreset, type CoverPresetId } from "@/lib/notebooks/catalog";

interface CoverArtworkProps {
  coverType?: "preset" | "custom";
  coverPreset?: CoverPresetId | string | null;
  coverImageUrl?: string | null;
  alt?: string;
  className?: string;
  showSpine?: boolean;
}

/**
 * Renders either a user-uploaded cover image or one of the 16 curated cover presets
 * with subtle textures, patterns, and optional book-spine styling.
 */
export function CoverArtwork({
  coverType = "preset",
  coverPreset,
  coverImageUrl,
  alt = "Notebook cover",
  className,
  showSpine = true,
}: CoverArtworkProps) {
  const rawId = useId();
  const uid = rawId.replace(/:/g, "");

  if (coverType === "custom" && coverImageUrl) {
    return (
      <div
        className={cn(
          "relative flex h-full w-full overflow-hidden bg-slate-100",
          className
        )}
      >
        {showSpine && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-3 bg-gradient-to-r from-black/30 via-black/10 to-transparent"
          />
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={coverImageUrl}
          alt={alt}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  const preset = findCoverPreset(coverPreset);
  const patternId = `cover-pat-${uid}`;

  return (
    <div
      className={cn("relative flex h-full w-full overflow-hidden", className)}
      style={{ background: preset.gradient }}
    >
      {/* Left 3D book spine */}
      {showSpine && (
        <div
          aria-hidden="true"
          className="relative h-full w-2.5 shrink-0 border-r border-white/15"
          style={{ backgroundColor: preset.spineColor }}
        >
          <div className="absolute inset-y-0 right-0 w-px bg-black/20" />
        </div>
      )}

      {/* Pattern / Texture Overlay */}
      <div className="relative flex-1 overflow-hidden">
        {/* Subtle top sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/15 via-transparent to-black/15"
        />

        {preset.pattern === "waves" && (
          <svg
            aria-hidden="true"
            viewBox="0 0 160 120"
            className="h-full w-full"
            preserveAspectRatio="none"
            fill="none"
          >
            <path
              d="M0 32C32 18 58 46 92 32C122 20 142 36 160 28"
              stroke="white"
              strokeOpacity="0.22"
              strokeWidth="1.5"
            />
            <path
              d="M0 58C36 44 66 72 100 58C128 46 146 62 160 54"
              stroke="white"
              strokeOpacity="0.18"
              strokeWidth="1.5"
            />
            <path
              d="M0 84C34 70 68 98 104 84C132 72 148 88 160 80"
              stroke="white"
              strokeOpacity="0.15"
              strokeWidth="1.5"
            />
          </svg>
        )}

        {preset.pattern === "checker" && (
          <svg
            aria-hidden="true"
            viewBox="0 0 160 120"
            className="h-full w-full"
            preserveAspectRatio="none"
          >
            <defs>
              <pattern
                id={patternId}
                width="20"
                height="20"
                patternUnits="userSpaceOnUse"
              >
                <rect width="10" height="10" fill="white" fillOpacity="0.08" />
                <rect
                  x="10"
                  y="10"
                  width="10"
                  height="10"
                  fill="white"
                  fillOpacity="0.08"
                />
              </pattern>
            </defs>
            <rect width="160" height="120" fill={`url(#${patternId})`} />
          </svg>
        )}

        {preset.pattern === "dots" && (
          <svg
            aria-hidden="true"
            viewBox="0 0 160 120"
            className="h-full w-full"
            preserveAspectRatio="none"
          >
            <defs>
              <pattern
                id={patternId}
                width="12"
                height="12"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="6" cy="6" r="1.2" fill="white" fillOpacity="0.25" />
              </pattern>
            </defs>
            <rect width="160" height="120" fill={`url(#${patternId})`} />
          </svg>
        )}

        {preset.pattern === "grid" && (
          <svg
            aria-hidden="true"
            viewBox="0 0 160 120"
            className="h-full w-full"
            preserveAspectRatio="none"
          >
            <defs>
              <pattern
                id={patternId}
                width="14"
                height="14"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 14 0 L 0 0 0 14"
                  fill="none"
                  stroke="white"
                  strokeOpacity="0.14"
                  strokeWidth="0.8"
                />
              </pattern>
            </defs>
            <rect width="160" height="120" fill={`url(#${patternId})`} />
          </svg>
        )}

        {preset.pattern === "stripes" && (
          <svg
            aria-hidden="true"
            viewBox="0 0 160 120"
            className="h-full w-full"
            preserveAspectRatio="none"
          >
            <defs>
              <pattern
                id={patternId}
                width="14"
                height="14"
                patternTransform="rotate(35)"
                patternUnits="userSpaceOnUse"
              >
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="14"
                  stroke="white"
                  strokeOpacity="0.18"
                  strokeWidth="4"
                />
              </pattern>
            </defs>
            <rect width="160" height="120" fill={`url(#${patternId})`} />
          </svg>
        )}

        {preset.pattern === "curves" && (
          <svg
            aria-hidden="true"
            viewBox="0 0 160 120"
            className="h-full w-full"
            preserveAspectRatio="none"
            fill="none"
          >
            <path
              d="M-10 110 Q 60 40 170 90"
              stroke="white"
              strokeOpacity="0.22"
              strokeWidth="1.5"
            />
            <path
              d="M-10 75 Q 70 10 170 55"
              stroke="white"
              strokeOpacity="0.18"
              strokeWidth="1.5"
            />
            <path
              d="M-10 40 Q 80 -10 170 25"
              stroke="white"
              strokeOpacity="0.14"
              strokeWidth="1.5"
            />
          </svg>
        )}

        {preset.pattern === "glow" && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-6 -right-6 size-24 rounded-full bg-fuchsia-300/30 blur-xl"
          />
        )}

        {preset.pattern === "circles" && (
          <svg
            aria-hidden="true"
            viewBox="0 0 160 120"
            className="h-full w-full"
            fill="none"
          >
            <circle cx="122" cy="34" r="24" fill="white" fillOpacity="0.14" />
            <circle cx="44" cy="92" r="28" fill="white" fillOpacity="0.12" />
            <circle cx="96" cy="84" r="14" fill="white" fillOpacity="0.16" />
          </svg>
        )}
      </div>
    </div>
  );
}
