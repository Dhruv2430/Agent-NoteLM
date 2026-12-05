"use client";

import React, { useId } from "react";
import type { EraserMode } from "@/components/notebook-workspace/types";

export function PenIllustration({ color }: { color: string }) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 44 108"
      className="h-[66px] w-[28px] overflow-visible drop-shadow-[0_4px_5px_rgba(0,0,0,0.22)] sm:h-[74px] sm:w-[32px]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`pen-body-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#1F2937" />
          <stop offset="28%" stopColor="#4B5563" />
          <stop offset="55%" stopColor="#374151" />
          <stop offset="100%" stopColor="#111827" />
        </linearGradient>
        <linearGradient id={`pen-metal-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#9CA3AF" />
          <stop offset="35%" stopColor="#F9FAFB" />
          <stop offset="70%" stopColor="#D1D5DB" />
          <stop offset="100%" stopColor="#6B7280" />
        </linearGradient>
        <linearGradient id={`pen-cone-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#D1D5DB" />
          <stop offset="40%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#6B7280" />
        </linearGradient>
      </defs>

      {/* Fine Ink Nib Tip */}
      <path d="M22 4 L19.2 14 L24.8 14 Z" fill={color} />
      <line x1="22" y1="4" x2="22" y2="12" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="0.8" />

      {/* Metallic Tapered Cone */}
      <path d="M18.8 14 L25.2 14 L29 33 L15 33 Z" fill={`url(#pen-cone-${uid})`} />

      {/* Live-recolored Ink Ring Collar */}
      <rect x="14.5" y="32" width="15" height="5.5" rx="1.2" fill={color} />
      <rect x="16" y="32.5" width="3.5" height="4.5" rx="0.8" fill="#FFFFFF" fillOpacity="0.28" />

      {/* Metallic Grip Divider */}
      <rect x="14.5" y="37.5" width="15" height="3" fill={`url(#pen-metal-${uid})`} />

      {/* Main Sculpted Barrel */}
      <rect x="14" y="40.5" width="16" height="58" rx="3" fill={`url(#pen-body-${uid})`} />
      {/* Subtle barrel specular line */}
      <rect x="16.5" y="42" width="2.4" height="54" rx="1.2" fill="#FFFFFF" fillOpacity="0.16" />

      {/* Pocket Clip */}
      <rect x="27" y="47" width="3.2" height="28" rx="1.5" fill={`url(#pen-metal-${uid})`} />

      {/* Bottom Color Accent Cap */}
      <rect x="14.5" y="96" width="15" height="7" rx="2" fill={color} />
    </svg>
  );
}

export function PencilIllustration({ color }: { color: string }) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 44 108"
      className="h-[66px] w-[28px] overflow-visible drop-shadow-[0_4px_5px_rgba(0,0,0,0.2)] sm:h-[74px] sm:w-[32px]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`wood-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#D6A97A" />
          <stop offset="40%" stopColor="#F5DEC0" />
          <stop offset="100%" stopColor="#B88352" />
        </linearGradient>
        <linearGradient id={`ferrule-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#B45309" />
          <stop offset="35%" stopColor="#FDE68A" />
          <stop offset="70%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
      </defs>

      {/* Sharpened Lead Tip (recolored live) */}
      <path d="M22 4 L18.3 15.5 L25.7 15.5 Z" fill={color} />
      <path d="M22 4 L19.8 15.5 L21.4 15.5 Z" fill="#FFFFFF" fillOpacity="0.25" />

      {/* Sharpened Cedar Cone */}
      <path d="M18.3 15.5 L25.7 15.5 L30 33 L14 33 Z" fill={`url(#wood-${uid})`} />
      {/* Scalloped wood collar */}
      <path
        d="M14 33 Q17 30 19.3 33 Q22 30 24.7 33 Q27 30 30 33 L30 35 L14 35 Z"
        fill={color}
      />

      {/* 3-Facet Hexagonal Barrel (live colored) */}
      <rect x="14" y="34" width="5.3" height="53" fill={color} />
      <rect x="19.3" y="34" width="5.4" height="53" fill={color} />
      <rect x="24.7" y="34" width="5.3" height="53" fill={color} />
      {/* Facet shading overlays */}
      <rect x="14" y="34" width="5.3" height="53" fill="#FFFFFF" fillOpacity="0.22" />
      <rect x="24.7" y="34" width="5.3" height="53" fill="#000000" fillOpacity="0.22" />

      {/* Metallic Ferrule */}
      <rect x="13.8" y="87" width="16.4" height="9" rx="1" fill={`url(#ferrule-${uid})`} />
      <line x1="14" y1="89.5" x2="30" y2="89.5" stroke="#78350F" strokeWidth="0.8" />
      <line x1="14" y1="93" x2="30" y2="93" stroke="#78350F" strokeWidth="0.8" />

      {/* Pink Top Eraser Plug */}
      <rect x="14.5" y="96" width="15" height="7" rx="2.5" fill="#F4A3A8" />
    </svg>
  );
}

export function HighlighterIllustration({ color }: { color: string }) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 48 108"
      className="h-[66px] w-[30px] overflow-visible drop-shadow-[0_4px_5px_rgba(0,0,0,0.2)] sm:h-[74px] sm:w-[34px]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`hl-body-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#E5E7EB" />
          <stop offset="32%" stopColor="#FFFFFF" />
          <stop offset="72%" stopColor="#F3F4F6" />
          <stop offset="100%" stopColor="#D1D5DB" />
        </linearGradient>
      </defs>

      {/* Angled Chisel Felt Tip (live recolored) */}
      <path d="M18 11 L29 5 L29.5 18 L18 18 Z" fill={color} />
      <path d="M19.5 11.5 L25 8.5 L25 17.5 L19.5 17.5 Z" fill="#FFFFFF" fillOpacity="0.28" />

      {/* Tapered Neck Collar */}
      <path d="M17 18 L31 18 L33 32 L15 32 Z" fill={color} />
      <path d="M17 18 L21.5 18 L20.5 32 L15 32 Z" fill="#FFFFFF" fillOpacity="0.22" />
      <path d="M27.5 18 L31 18 L33 32 L29 32 Z" fill="#000000" fillOpacity="0.14" />

      {/* Broad Marker Barrel */}
      <rect x="12.5" y="32" width="23" height="66" rx="4" fill={`url(#hl-body-${uid})`} />
      {/* Colored Label Band */}
      <rect x="12.5" y="44" width="23" height="32" fill={color} fillOpacity="0.92" />
      <rect x="15" y="44" width="4" height="32" fill="#FFFFFF" fillOpacity="0.28" />
      <rect x="30" y="44" width="5.5" height="32" fill="#000000" fillOpacity="0.12" />

      {/* Bottom End Cap */}
      <rect x="14" y="96" width="20" height="7" rx="2.5" fill={color} />
    </svg>
  );
}

export function EraserIllustration({ mode }: { mode: EraserMode }) {
  const uid = useId().replace(/:/g, "");
  const bandColor = mode === "pixel" ? "#4F46E5" : "#0EA5E9";
  return (
    <svg
      viewBox="0 0 46 108"
      className="h-[66px] w-[28px] overflow-visible drop-shadow-[0_4px_5px_rgba(0,0,0,0.18)] sm:h-[74px] sm:w-[32px]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`er-rubber-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FBCFE8" />
          <stop offset="35%" stopColor="#FCE7F3" />
          <stop offset="100%" stopColor="#F472B6" />
        </linearGradient>
        <linearGradient id={`er-sleeve-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#E5E7EB" />
          <stop offset="35%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#9CA3AF" />
        </linearGradient>
      </defs>

      {/* Beveled Rubber Tip */}
      <path
        d="M14 14 L23 8 L34 12 L34 36 L12 36 Z"
        fill={`url(#er-rubber-${uid})`}
      />
      {/* 3D Side Bevel */}
      <path d="M23 8 L34 12 L34 36 L25 36 L25 14 Z" fill="#000000" fillOpacity="0.1" />

      {/* Cardboard Grip Sleeve */}
      <rect x="11.5" y="35" width="23" height="58" rx="3" fill={`url(#er-sleeve-${uid})`} />
      {/* Mode Indicator Stripe (Stroke vs Pixel) */}
      <rect x="11.5" y="45" width="23" height="11" fill={bandColor} />
      <rect x="14" y="45" width="4" height="11" fill="#FFFFFF" fillOpacity="0.25" />

      {/* Subtle Grip Lines */}
      <line x1="16" y1="68" x2="30" y2="68" stroke="#9CA3AF" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="16" y1="74" x2="30" y2="74" stroke="#9CA3AF" strokeWidth="1.5" strokeLinecap="round" />

      {/* Bottom Rubber Expose */}
      <rect x="13" y="92" width="20" height="10" rx="2" fill="#93C5FD" />
    </svg>
  );
}

export function LassoIllustration() {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 46 108"
      className="h-[66px] w-[28px] overflow-visible drop-shadow-[0_4px_5px_rgba(0,0,0,0.2)] sm:h-[74px] sm:w-[32px]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`lasso-handle-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#4338CA" />
          <stop offset="40%" stopColor="#818CF8" />
          <stop offset="100%" stopColor="#312E81" />
        </linearGradient>
      </defs>

      {/* Dashed Selection Loop */}
      <ellipse
        cx="23"
        cy="21"
        rx="13"
        ry="11"
        fill="#EEF2FF"
        fillOpacity="0.55"
        stroke="#4F46E5"
        strokeWidth="2.4"
        strokeDasharray="4.5 3"
      />
      {/* Stem into handle */}
      <path d="M23 32 L23 41" stroke="#4F46E5" strokeWidth="2.5" strokeLinecap="round" />

      {/* Wand Handle */}
      <rect x="16" y="41" width="14" height="58" rx="4" fill={`url(#lasso-handle-${uid})`} />
      <rect x="18" y="43" width="2.5" height="52" rx="1.2" fill="#FFFFFF" fillOpacity="0.28" />
      {/* Knot Ring */}
      <rect x="15" y="39" width="16" height="5" rx="2" fill="#E0E7FF" />
    </svg>
  );
}
