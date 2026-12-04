# Inkfolio — Product Design System
**Version:** 3.0
**Status:** Visual source of truth
**Product:** Inkfolio — AI-agentic notebook and creative workspace
**Reference direction:** https://ai-gentic-notebook-yt.vercel.app/ (composition, content structure, and interaction patterns only)
 
> This document defines how Inkfolio must look and behave. It is intentionally specific so a designer or AI coding agent does not invent fonts, colors, spacing, layouts, or component styles.
>
> **v3.0 change:** Sections 1–16 keep the v2.0 foundations. New sections 17–24 add the landing-page and in-product patterns observed in the reference site, translated into the Inkfolio paper-and-forest identity. Section 25 lists where the reference conflicts with Inkfolio rules and how each conflict is resolved.
 
---
 
# 0. How the reference was used
 
## 0.1 What was taken from the reference
- Page structure: sticky nav → announcement pill → hero → live product preview → feature grid → how it works → templates → pricing → FAQ → final CTA → footer.
- Hero idea: a **real-looking notebook page beside an agent panel**, not an abstract illustration.
- Feature storytelling: each feature is shown as a small working UI fragment (a chat prompt, a browser URL bar with steps, a schedule list, a voice-note card, export chips, a tool list).
- Notebook page content style: handwritten title, flow diagram, key-points list, recap sticky with equation.
- Agent behavior: a visible step checklist, then a one-line completion message stating the output is editable.
- Template browser: category filter tabs with counts, uniform cards with name + one-line description.
- Pricing: three plans, middle/yearly plan marked "Best value", short feature lists.
- Copy tone: plain, concrete, confident. Short headline, one supporting paragraph, reassurance line under the CTA.
 
## 0.2 What was NOT taken
- The reference brand name, logo, and exact copy. Inkfolio uses its own name and wording.
- Emoji as icons (conflicts with Inkfolio rules; see Section 25).
- Any pricing numbers, limits, or product claims. Those must come from real Inkfolio data.
 
## 0.3 Limitation
The reference page was analyzed from its rendered content and structure. Its exact CSS values (hex colors, font files, pixel sizes) were not available, so **all colors, fonts, sizes, and spacing in this document are Inkfolio decisions**, not measurements of the reference.
 
---
 
# 1. Product identity
 
## 1.1 Product idea
Inkfolio is a digital notebook where people write, sketch, research, organize, and build knowledge. It combines:
- The warmth and freedom of a physical notebook.
- The flexibility of a digital whiteboard.
- The structure of a modern productivity workspace.
- An AI agent that can research, write, draw, summarize, schedule, and organize content directly on a page.
 
The user's notebook is the main character. AI is a capable assistant inside the workspace, not the visual identity of the whole product.
 
## 1.2 Visual concept
**Creative direction: Editorial paper meets a modern research studio.**
 
The interface should feel warm, tactile, calm, focused, and quietly intelligent; more like an organized notebook desk than a corporate dashboard; expressive inside notebook pages, restrained everywhere else.
 
## 1.3 Experience hierarchy
1. Notebook page and user-created content.
2. Notebook navigation and page organization.
3. Contextual AI agent.
4. Global application controls.
5. Decorative details.
 
If decoration competes with the page, remove the decoration.
 
## 1.4 Core product promises (drive every screen)
1. **Write, draw, or just ask.** Pen, typing, voice, and agent all produce page content.
2. **Everything is a real element.** Agent output is editable, movable, recolorable. Never a flat image.
3. **Research happens visibly.** The agent shows what it searched and read.
4. **Pages stay current.** Scheduled tasks add or refresh pages automatically.
5. **Your work leaves the app cleanly.** PDF, PNG, ZIP, and share links.
 
---
 
# 2. Brand color system
 
## 2.1 Core tokens
 
| Token | Hex | Intended use |
|---|---|---|
| `forest-900` | `#172F29` | Deep brand surfaces, strongest green text |
| `forest-700` | `#23483D` | Primary brand, primary buttons, active states |
| `forest-100` | `#DCE8E1` | Selected navigation, subtle green surfaces |
| `orange-600` | `#D98252` | AI actions, creative emphasis, agent marker |
| `orange-100` | `#F5E5D9` | Soft agent callouts and warm selection |
| `paper-100` | `#F7F4EC` | Main application and landing background |
| `paper-50` | `#FFFEFA` | Notebook page and elevated paper surfaces |
| `yellow-400` | `#E8C96A` | Sticky-note accents and highlights |
| `ink-900` | `#252923` | Main text |
| `ink-600` | `#62675F` | Supporting text |
| `ink-400` | `#92958C` | Muted labels and placeholders |
| `line-200` | `#E5E1D7` | Borders, separators, page edges |
| `line-300` | `#D5D0C5` | Strong borders |
| `danger-600` | `#B94C43` | Destructive and error states |
| `success-700` | `#477A5C` | Saved, online, completed |
 
## 2.2 Color distribution
- 65–75% paper cream and paper white.
- 15–20% neutral ink, borders, muted surfaces.
- 5–10% forest green.
- 2–4% warm orange.
- Under 2% yellow.
 
The landing page follows the same ratio. The dark `forest-900` surface is allowed for **one** band only (the final CTA or footer), never several.
 
## 2.3 Semantic mapping
 
| UI purpose | Token |
|---|---|
| App / landing background | `paper-100` |
| Main content surface, notebook page | `paper-50` |
| Primary button | `forest-700` (hover `forest-900`) |
| Active navigation | `forest-100` bg, `forest-900` text |
| Text / secondary / placeholder | `ink-900` / `ink-600` / `ink-400` |
| Border | `line-200` |
| AI / agent indicator | `orange-600` |
| AI soft background | `orange-100` |
| Sticky note | `yellow-400` |
| "Online", "Saved", "Done" | `success-700` |
| Error / destructive | `danger-600` |
| "Best value" / "New" badge | `orange-100` bg + `orange-600`-family dark text or `forest-100` bg + `forest-900` text |
 
## 2.4 Color rules
- No purple-blue gradients, neon, or glowing AI effects.
- No orange for long text or large backgrounds.
- No yellow for small text on cream.
- Neutral icons stay neutral; do not make every icon green.
- Tint a surface only to communicate selection, grouping, or meaning.
- Same meaning = same color on every screen.
- Metadata must stay readable; do not drop opacity until contrast fails.
 
## 2.5 Notebook cover colors
Cover treatments only, not global UI colors.
- Forest `#23483D` + cream type.
- Deep forest `#172F29` + cream type.
- Sage `#DCE8E1` + forest type.
- Warm paper `#F5E5D9` + deep ink type.
- Cream `#F7F4EC` + forest type.
- Muted yellow `#E8C96A` + deep ink type.
 
No rainbow cover grids.
 
---
 
# 3. Typography system
 
Four fonts, each with one job.
 
## 3.1 Roles
- **Inter** — all application and landing UI: nav, buttons, inputs, labels, body, metadata, pricing, FAQ. Weights 400/500/600/700.
- **Instrument Serif** — editorial display: landing hero and section headlines, final CTA headline, empty-state headline, selected notebook titles. Weight 400 + italic.
- **Caveat** — handwriting, **only inside notebook page content** (page titles, sketchnote labels, diagram labels, sticky text). Weights 400/500.
- **JetBrains Mono** — code blocks, shortcuts, URL bar text in the research preview, technical IDs. Weights 400/500.
 
## 3.2 Loading and fallbacks
Use the project's existing font-loading method (in Next.js, `next/font/google`). Do not add a second system.
- Inter → `Arial, sans-serif`
- Instrument Serif → `Georgia, serif`
- Caveat → `cursive`
- JetBrains Mono → `ui-monospace, SFMono-Regular, monospace`
 
Never silently substitute a decorative font.
 
## 3.3 Scale
 
| Token | Font | Size | Weight | Line height | Tracking | Use |
|---|---|---:|---:|---:|---:|---|
| `display-xl` | Instrument Serif | 64 px | 400 | 1.04 | -1.4 px | Landing hero headline (desktop) |
| `display-lg` | Instrument Serif | 44 px | 400 | 1.08 | -0.8 px | Landing section headline, final CTA |
| `display-md` | Instrument Serif | 32 px | 400 | 1.15 | -0.4 px | Large notebook title |
| `page-title` | Inter | 30 px | 600 | 1.2 | -0.6 px | Workspace page title |
| `section-title` | Inter | 20 px | 600 | 1.3 | -0.2 px | In-app section heading |
| `feature-title` | Inter | 18 px | 600 | 1.35 | -0.15 px | Landing feature card title |
| `card-title` | Inter | 16 px | 600 | 1.35 | -0.1 px | Notebook, template, plan card |
| `lead` | Inter | 18 px | 400 | 1.6 | 0 | Hero supporting paragraph |
| `body-lg` | Inter | 16 px | 400 | 1.6 | 0 | Reading text |
| `body` | Inter | 14 px | 400 | 1.55 | 0 | Standard interface body |
| `label` | Inter | 13 px | 500 | 1.4 | 0 | Form labels, controls, filter tabs |
| `button` | Inter | 14 px | 600 | 1 | 0 | Button text |
| `metadata` | Inter | 12 px | 400 | 1.4 | 0.1 px | Dates, page counts, run times |
| `eyebrow` | Inter | 12 px | 600 | 1.3 | 0.6 px | Section eyebrow ("Features", "How it works"); the only sanctioned uppercase use |
| `micro` | Inter | 11 px | 500 | 1.3 | 0.2 px | Status text |
| `handwritten-title` | Caveat | 34 px | 500 | 1.1 | 0 | Notebook page title |
| `handwritten-sub` | Caveat | 22 px | 400 | 1.25 | 0 | Page subtitle, annotations |
| `handwritten-label` | Caveat | 20 px | 500 | 1.2 | 0 | Diagram node labels |
| `code` | JetBrains Mono | 13 px | 400 | 1.6 | 0 | Code and URLs |
 
Mobile: `display-xl` → 40 px, `display-lg` → 32 px, `lead` → 16 px.
 
## 3.4 Rules
- Sentence case for headings and buttons.
- Instrument Serif headlines may set **one** word or phrase in italic for emphasis; never more.
- Caveat never appears in buttons, nav, menus, pricing, or FAQ.
- Avoid more than two font families inside one small component. (Exception: the hero notebook preview, which intentionally shows Caveat page content next to Inter UI chrome.)
 
---
 
# 4. Layout foundations
 
## 4.1 Spacing (4 px base)
`space-1` 4 · `space-2` 8 · `space-3` 12 · `space-4` 16 · `space-5` 20 · `space-6` 24 · `space-8` 32 · `space-10` 40 · `space-12` 48 · `space-16` 64 · `space-20` 80 · `space-24` 96
 
- 8–12 px inside compact controls; 16 px between related controls.
- 20–24 px inside cards; 24–32 px between content groups.
- App sections: 40–64 px. **Landing sections: 80–120 px vertical.**
 
## 4.2 App shell dimensions
 
| Element | Desktop | Tablet | Mobile |
|---|---:|---:|---:|
| Header | 64 px | 60 px | 56 px |
| Expanded nav | 248 px | Overlay | Drawer |
| Collapsed nav | 68 px | 64 px | Hidden |
| Agent panel | 360 px | Overlay/drawer | Bottom sheet |
| Content padding | 40 px | 24 px | 16 px |
| Content max width | 1440 px | Flexible | Full |
 
## 4.3 Landing dimensions
 
| Element | Desktop | Tablet | Mobile |
|---|---:|---:|---:|
| Landing nav height | 64 px | 60 px | 56 px |
| Content max width | 1200 px | Flexible | Full |
| Hero text max width | 720 px | 640 px | Full |
| Horizontal padding | 32 px | 24 px | 16 px |
 
## 4.4 Radius
`radius-xs` 4 · `radius-sm` 8 · `radius-md` 12 · `radius-lg` 16 · `radius-xl` 20 · `radius-full` 999 (avatars, status dots, badges, announcement pill only).
 
Avoid nested rounded containers.
 
## 4.5 Borders and shadows
- Border 1 px `line-200`; strong 1 px `line-300`.
- Focus ring: 2 px forest, 2 px offset.
- Paper shadow: soft, low-opacity (e.g. `0 1px 2px rgba(23,47,41,.06), 0 12px 32px rgba(23,47,41,.08)`), used on notebook pages and the hero preview.
- Popover/dialog shadow: medium soft.
- Borders, not shadows, separate ordinary cards.
 
---
 
# 5. Surfaces and materials
 
- **Workspace/landing surface** — `paper-100`. Optional very subtle paper grain only if it costs nothing in clarity or performance.
- **Paper surface** — `paper-50` + `line-200` border. Notebook sheets, cards, pricing cards.
- **Utility surface** — `paper-50`, border, shadow only when floating. Menus, toolbars, dialogs.
- **Deep surface** — `forest-900`, one band per landing page maximum.
 
---
 
# 6. Iconography and illustration
 
## 6.1 Icons
Lucide only. 16 px compact, 18 px standard, 22–24 px feature. Stroke 1.75–2.
 
## 6.2 Icon color
Default `ink-600` · active `forest-700` · disabled `ink-400` · destructive `danger-600` · AI action `orange-600`.
 
## 6.3 Illustration
Prefer real interface previews, real notebook content, and simple diagrams. No robots, glowing brains, abstract blobs, or stock imagery.
 
## 6.4 Hand-drawn diagram style (inside notebook pages)
- Stroke: 2–2.5 px, round caps and joins, slightly imperfect lines are welcome.
- Ink colors: `ink-900` default, `forest-700` for structure, `orange-600` for emphasis, `yellow-400` for highlighter.
- Diagram nodes: rounded hand-drawn boxes with a Caveat label and a Lucide-style or simple drawn glyph, connected by arrows.
- Never use photographic or 3D imagery inside a page.
 
---
 
# 7. Core product shell
 
## 7.1 Header
64 px, `paper-50` or `paper-100`, bottom border `line-200`, 24–32 px padding. Logo left, search center/right, primary action, avatar right. Quiet.
 
## 7.2 Navigation
Expanded 248 px / collapsed 68 px. Active: `forest-100` bg + `forest-900` text. Item label Inter 13/500, icon 18 px, row 40–44 px. Group labels Inter 11/600 muted.
 
## 7.3 Notebook Shelf
A library, not an analytics dashboard.
- Header: logo, search, **Create notebook** primary action, avatar menu.
- Greeting uses the authenticated user's real display name. Never hard-code a name.
- Grid: 3–4 columns desktop, 2 tablet, 1 mobile; gap 20–24 px.
- Cover aspect ratio 4:3 or 3:2, title and metadata below the cover.
- Card: cover → title (Inter 15–16/600) → metadata (Inter 12, `ink-600`, e.g. "8 pages · edited 2h ago", real data only).
- Hover: subtle border or 2 px lift. No zoom.
- Create-new placeholder: dashed `line-300` border, quieter than real notebooks.
 
---
 
# 8. Notebook editor — primary product experience
 
## 8.1 Composition
Three coordinated regions: navigation, notebook page/canvas, contextual agent panel. The page gets most of the visual weight.
 
## 8.2 Editor top bar (from reference pattern)
A slim bar above the page containing:
- Left: notebook name · page name · **"Page X of Y"** in `metadata`.
- Center/right: save state (**Saved** with a small `success-700` dot, or "Saving…" with a spinner), **Share** secondary button.
- Optional page-tab strip: small numbered square tabs (1, 2, 3, 4…), 28–32 px, active tab `forest-700` bg with `paper-50` text, inactive `paper-50` with `line-200` border. Overflow collapses into a "+N" control.
 
Save state must reflect real state. Never show "Saved" as a static label.
 
## 8.3 Canvas
- Workspace `paper-100`, page `paper-50`, border `line-200`, paper shadow.
- Page looks like a sheet on a desk, centered, with generous margin.
- Backgrounds: blank, lined, grid, dotted. Guides subtle, never competing with content.
- Free placement with alignment and snapping aids.
 
## 8.4 Page content typography
- Page heading: Caveat `handwritten-title` for sketchnote templates, or Inter 24–30/600 / Instrument Serif 30–36 for typed templates.
- Subtitle: Caveat `handwritten-sub`, `ink-600`.
- Typed paragraph: Inter 15–16/400, line-height 1.6.
- Key-points list: Caveat 22 px with hand-drawn bullet marks, or Inter 15 px in typed templates.
- Diagram labels: Caveat 18–22 px or Inter 12–14 px.
- Equations: real math rendering (LaTeX), aligned to surrounding content.
- Code: JetBrains Mono 13–14 px.
 
Handwriting and typed content must remain distinguishable. Never render a whole notebook in Caveat.
 
## 8.5 Element types
Text blocks, handwritten annotations, sticky notes, pen and highlighter strokes, shapes and arrows, tables, code blocks, LaTeX equations, images and files, link previews, diagrams and sketchnotes.
 
Each needs hover, selection, focus, drag, resize, and editing states.
 
## 8.6 Sticky notes
- Muted paper-inspired fills; yellow is the signature.
- Text `ink-900`; Caveat for handwritten notes, Inter for typed.
- Slight rotation allowed (−2° to 2°), subtle edge shadow.
- A **Recap sticky** (equation or summary at the page's end) is a recommended agent output pattern.
 
## 8.7 Element toolbar
Floating utility surface listing pen, highlighter, text, sticky, shape/arrow, table, code, equation, link, image/file. Lucide 18 px icons, 40 px targets, active tool `forest-100` bg. Tool names appear in tooltips and `aria-label`s.
 
---
 
# 9. AI agent experience
 
## 9.1 Role
A contextual research partner beside the notebook. Not a generic messaging app.
 
## 9.2 Panel
- Width 340–380 px, `paper-50`, left border `line-200`.
- Header: **Agent** title (Inter 14–16/600), status line with a dot (`success-700` "Online" only when actually connected).
- Scrollable conversation, composer anchored bottom ("Ask the agent…").
- Optional suggested prompts as compact chips (see 9.6).
 
## 9.3 Message styles
- User prompt: right-aligned or full-width block on `forest-100`, Inter 14, radius 12.
- Agent response: no bubble; Inter 14/400 on `paper-50`, with a small `orange-600` agent marker.
- Never use heavy chat-bubble styling or avatars with robot faces.
 
## 9.4 Step checklist (reference pattern)
Agent work is shown as a vertical checklist, one line per real step, Inter 12–13/500:
1. Read the page and template
2. Planned a layout
3. Drew the diagram
4. Wrote key points
5. Added a recap sticky
 
- Completed step: check icon `success-700`, text `ink-900`.
- Active step: spinner or pulsing dot `orange-600`, text `ink-900`.
- Pending step: empty circle `line-300`, text `ink-400`.
- **Steps are generated from real agent events.** Never script fake progress.
 
## 9.5 Completion message
One or two sentences, plain language, stating what was created and that it is editable. Example structure: "Done. Everything I added is a real element — drag, recolor, or ask me to revise." Shown only after the work is actually finished.
 
## 9.6 Suggested prompt chips
Compact secondary-style chips above the composer, 32 px tall, Inter 12–13/500, `paper-50` + `line-200`, radius 8. Examples: "Explain a topic as a sketchnote", "Summarize this PDF into study notes", "Make a weekly plan from my to-dos". Each chip must actually submit its prompt.
 
## 9.7 Generated-content distinction
Small `orange-600` agent marker, source note, or subtle outline on agent-created elements. Never recolor the whole page. Generated content is editable like any other element.
 
## 9.8 Research sources
Show title + domain per source, clear links, evidence separated from the agent's summary. Never invent citations or imply web research occurred when it did not.
 
## 9.9 Cloud-browser research view
When the agent browses, show a compact **browser card**:
- Top row: URL bar (JetBrains Mono 12 px, `ink-600`, `paper-100` field, `line-200` border, radius 8) with the real current URL.
- Below: step list (e.g. "Search for recent studies", "Read 3 top sources", "Write findings to page 4") using the checklist styling above.
- Optional small screenshot thumbnail from the actual session. No fake page imagery.
 
## 9.10 Voice notes
- **Voice note card:** record button (`forest-700` circle, 44 px, `paper-50` mic icon), elapsed time in `metadata`, a waveform in `ink-400` that turns `orange-600` while recording, and a live transcript line.
- Transcribed text lands on the page as handwriting-style or typed text, per the user's setting.
- Show real recording state and real transcript only.
 
## 9.11 Scheduled tasks
- **Task row:** task name (Inter 14/600), schedule line (`metadata`, e.g. "Weekdays · 8:00"), next-run time, last-run result ("Added 2 pages"), toggle switch.
- Toggle on = `forest-700`; off = `line-300`.
- Detail view shows **full run history** with timestamp, status icon, and a link to the created pages.
- All schedule data real; never fabricated.
 
---
 
# 10. Templates and page types
 
## 10.1 Categories and templates
| Category | Templates |
|---|---|
| Basic | Blank, Lined, Grid, Dotted |
| Planners | Daily planner, Weekly planner, Monthly planner |
| Creators | Content planner, Brainstorm, Idea journal |
| Learning | Study notes, Cornell notes, Research |
| Developers | Project plan, Technical notes |
 
The category counts shown in tabs must match the real number of templates.
 
## 10.2 Template card
- `paper-50`, `line-200` border, radius 12, padding 16.
- **Preview area** at the top (aspect ~4:3) showing the template's actual page structure drawn with thin `line-300` lines; no emoji.
- Name Inter 15/600, one-line description Inter 13/400 `ink-600`.
- Hover: border `line-300` + 2 px lift. Selected: 2 px `forest-700` border.
- Consistent card dimensions across all categories.
 
## 10.3 Category tabs
Horizontal tab row: label + count (e.g. "Learning 3"). Inter 13/500. Active tab `forest-700` bg with `paper-50` text; inactive transparent with `ink-600` text; hover `forest-100`. Radius 8, height 36. Keyboard-navigable with arrow keys.
 
## 10.4 Remembered default
Each notebook remembers its favorite template for new pages. Show it as a small "Default" marker on that template in the picker. Behavior must be real.
 
---
 
# 11. Component specifications
 
## 11.1 Buttons
- **Primary:** 40 px (44 comfortable), padding 0 16, `forest-700` bg, `paper-50` text, Inter 14/600, radius 8, hover `forest-900`.
- **Primary large (landing hero/CTA):** 48 px, padding 0 24.
- **Secondary:** 40 px, transparent/`paper-50`, 1 px `line-200`, `ink-900`, hover warm neutral.
- **Tertiary:** text-only.
- **Destructive:** `danger-600`. Never orange.
- Every button: visible focus ring, disabled state, loading state where relevant.
 
## 11.2 Inputs
40–44 px, `paper-50`, 1 px `line-200`, radius 8, Inter 14, placeholder `ink-400`, focus forest ring, error `danger-600` plus message.
 
## 11.3 Search
40 px, leading icon, optional shortcut hint (JetBrains Mono), visible focus and empty-result state. No oversized pill.
 
## 11.4 Avatar and dropdown
Avatar 32–36 px. Menu 220–260 px wide, rows 40 px, `paper-50`, `line-200`, soft shadow. Sign out separated.
 
## 11.5 Cards
Radius 12, border `line-200`, padding 16–24, no default shadow, subtle hover. No unjustified nesting.
 
## 11.6 Badges and pills
- **Announcement pill (landing):** radius-full, height 32, `paper-50` bg, 1 px `line-200`, padding 4 12 4 4. Left: small `orange-100` chip with "New" (Inter 11/600, dark orange-brown text for contrast, e.g. `#8A4A25`). Right: short text (Inter 13/500, `ink-900`) + chevron. Links to the feature.
- **Plan badge ("Best value"):** radius-full, `orange-100` bg, dark orange-brown text, Inter 12/600.
- **Status dot:** 8 px circle, `success-700`, paired with text, never alone.
 
## 11.7 Export chips
Small secondary chips labeled **PDF**, **PNG**, **ZIP**: height 28, JetBrains Mono 12/500, `paper-100` bg, `line-200` border, radius 6. Used on the share/export UI and in the landing preview. Share link field: JetBrains Mono 12, truncated, with a copy icon button.
 
## 11.8 Accordion (FAQ)
- Row: full-width, 64 px min height, bottom border `line-200`.
- Question Inter 16/600, chevron icon 18 px rotating 180° on open (180 ms).
- Answer Inter 15/400, `ink-600`, max width 680 px, padding-bottom 24.
- Single or multi-open allowed; implemented with real `button` + `aria-expanded` + `aria-controls`.
 
## 11.9 Toggle switch
36×20 track, 16 px thumb, on `forest-700`, off `line-300`, focus ring, `role="switch"` + `aria-checked`.
 
## 11.10 Tooltips, popovers, dialogs
Tooltips compact and high contrast; popovers paper surface with thin border; dialogs have a clear title and explicit actions; trap focus and restore it on close.
 
---
 
# 12. Motion and interaction
 
| Interaction | Duration |
|---|---:|
| Hover/focus color | 120–160 ms |
| Button press | 100–140 ms |
| Dropdown/popover | 140–180 ms |
| Accordion | 180 ms |
| Side panel | 180–220 ms |
| Page transition | 180–240 ms |
| Landing scroll reveal | 400–500 ms, once |
 
- Use calm easing (`cubic-bezier(0.2, 0, 0, 1)`).
- Allowed expressive motion: hero page "drawing in" (strokes revealing over 2–3 s, once), agent checklist ticking through, template row scrolling.
- Respect `prefers-reduced-motion`: all of the above become static final states.
- Define default, hover, focus-visible, pressed, disabled, loading, error, success for every interactive component.
 
---
 
# 13. Responsive behavior
 
**Desktop (≥1200):** full nav + optional agent panel; shelf 3–4 columns; landing hero uses two-column composition where space allows.
 
**Tablet (768–1199):** nav as drawer; agent as drawer/overlay; shelf 2 columns; landing bento becomes 2 columns.
 
**Mobile (<768):** no squeezed three-column layout; focused page view; nav as drawer; agent as bottom sheet; shelf single column; landing sections stack, hero preview shows the notebook page with the agent card overlapping beneath it, pricing cards stack with the recommended plan first; touch targets ≥44×44.
 
---
 
# 14. Accessibility
 
- Semantic HTML, correct heading order (one `h1` per page).
- Labels on every input; accessible names on icon-only buttons.
- Keyboard support across menus, dialogs, tabs, accordions, and editor controls.
- Visible focus; no color-only state.
- Readable contrast for body and metadata (aim for WCAG AA).
- Hero preview is decorative: give it `aria-hidden` or a concise text alternative, and keep every claim from it also present in real page text.
- Marquee or auto-scrolling rows must pause on hover/focus and stop under reduced motion.
- Avoid tiny hit targets and dense toolbars.
 
---
 
# 15. Anti-patterns
 
- Generic AI SaaS dashboard.
- Purple/blue AI gradients, glowing orbs, robot mascots, neural-network backgrounds.
- Glassmorphism by default.
- Excess rounded cards and nested containers.
- Emoji used as UI icons; mixed icon libraries.
- Rainbow notebook covers.
- Decorative charts, fake metrics, fake testimonials, fake usage counts.
- Fake AI progress or invented research sources.
- Oversized type inside working screens.
- Excess shadows, borders, separators.
- Colors outside the palette.
- Unnecessary animation.
- Placeholder controls that look functional but do nothing.
- Lorem ipsum in finished UI.
- Handwriting font for application text.
 
---
 
# 16. Implementation contract for AI coding tools
 
1. Read this whole file.
2. Inspect the existing project, routes, components, styles, and font setup.
3. Reuse existing tokens.
4. Confirm the exact screen and scope.
5. Make the smallest coherent change.
6. Preserve auth, APIs, database logic, and existing behavior unless asked.
7. Verify desktop, tablet, mobile.
8. Check all interaction states.
9. Compare against this document.
 
**Engineering rules**
- Do not invent backend behavior to make UI look complete.
- Do not replace real data with mock data. If a visual-only prototype needs mock data, label it in code and never present it as real user data.
- No new dependencies without clear need.
- No architecture rewrites for UI tasks.
- Keep tokens centralized.
- Never claim an interaction works if it is a placeholder.
- If design conflicts with existing functionality, preserve functionality and report the conflict.
 
## Suggested CSS variables
```css
:root {
  /* Brand */
  --color-forest-900: #172F29;
  --color-forest-700: #23483D;
  --color-forest-100: #DCE8E1;
  --color-orange-600: #D98252;
  --color-orange-100: #F5E5D9;
  --color-yellow-400: #E8C96A;
 
  /* Surfaces */
  --color-paper-100: #F7F4EC;
  --color-paper-50: #FFFEFA;
 
  /* Text and borders */
  --color-ink-900: #252923;
  --color-ink-600: #62675F;
  --color-ink-400: #92958C;
  --color-line-200: #E5E1D7;
  --color-line-300: #D5D0C5;
 
  /* Semantic */
  --color-danger-600: #B94C43;
  --color-success-700: #477A5C;
 
  /* Typography */
  --font-ui: "Inter", Arial, sans-serif;
  --font-editorial: "Instrument Serif", Georgia, serif;
  --font-handwriting: "Caveat", cursive;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, monospace;
 
  /* Layout */
  --header-height: 64px;
  --sidebar-width: 248px;
  --agent-panel-width: 360px;
  --landing-max-width: 1200px;
 
  /* Radius */
  --radius-xs: 4px;
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 20px;
  --radius-full: 999px;
 
  /* Shadow */
  --shadow-paper: 0 1px 2px rgba(23,47,41,.06), 0 12px 32px rgba(23,47,41,.08);
  --shadow-float: 0 4px 12px rgba(23,47,41,.08), 0 16px 40px rgba(23,47,41,.12);
 
  /* Motion */
  --duration-fast: 140ms;
  --duration-normal: 180ms;
  --duration-panel: 220ms;
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);
}
```
 
---
 
# 17. Landing page system (NEW)
 
The landing page sells the product by **showing the product**. Same palette and fonts as the app; more editorial, more space.
 
## 17.1 Section order
1. Sticky navigation
2. Announcement pill + hero
3. Hero product preview
4. Features (bento grid)
5. How it works
6. Templates showcase
7. Pricing
8. FAQ
9. Final CTA
10. Footer
 
Anchor IDs: `#features`, `#templates`, `#pricing`, `#faq`.
 
## 17.2 Sticky navigation
- 64 px, `paper-100` at 85–90% opacity with a 1 px bottom border that appears on scroll. A light blur is acceptable here only; no glass effect.
- Left: Inkfolio logo + wordmark.
- Center (desktop): **Features · Templates · Pricing · FAQ** — Inter 14/500, `ink-600`, hover `ink-900`, active section `forest-700`.
- Right: **Sign in** (tertiary) and **Get started free** (primary, 40 px).
- Mobile: logo + primary button + menu icon button opening a drawer with the same links.
- Links smooth-scroll to anchors and respect reduced motion.
 
## 17.3 Hero
- Centered or left-aligned stack, max width 720 px.
- Order: announcement pill → `display-xl` headline → `lead` paragraph (≤2 lines of ~60 characters) → two buttons → reassurance line.
- **Headline:** short, concrete, benefit-led, set in Instrument Serif. One word may be italic and `forest-700`. Example direction: "The notebook that takes notes for you." Write final copy to match the real product.
- **Buttons:** primary large "Start writing — it's free", secondary large "See what it can do" (scrolls to `#features`).
- **Reassurance line:** `metadata`, `ink-600`, e.g. "Free plan · No credit card needed". Only state what is true.
- Background: flat `paper-100`. No gradient mesh. A very faint lined-paper or dot-grid texture (`line-200` at ≤40% opacity) is allowed behind the hero preview.
 
## 17.4 Hero product preview
The signature composition. A realistic, simplified Inkfolio editor.
 
**Structure**
- Container: `paper-50`, 1 px `line-200`, radius 16, `shadow-paper`, max width 1100 px, centered, overlapping the bottom of the hero with a 48 px negative margin when space allows.
- **Top bar:** notebook name · page name · "Page 3 of 8" (metadata); right side "Saved" status and "Share" secondary button; numbered page tabs.
- **Left/center: notebook page** (`paper-50`, lined or dotted guides) containing:
  - Handwritten title (Caveat 34) and subtitle (Caveat 22, `ink-600`).
  - A three-node flow diagram with hand-drawn boxes and arrows, Caveat labels.
  - A "Key points" list with hand-drawn bullets.
  - A yellow recap sticky with an equation.
- **Right: agent panel** (360 px) with title "Agent", status "Online", a user prompt, the step checklist (all complete), and a completion message.
- **Floating satellite cards** (optional, ≥1200 px): a **Voice note** card and a **Scheduled task** card, each `paper-50`, border, `shadow-float`, slightly overlapping the container edge, small rotation (≤1.5°) allowed.
 
**Rules**
- Content is a **static, clearly authentic example** of what the product produces. If the product can render real sample pages, render a real page instead of a mock.
- Use Lucide icons or hand-drawn glyphs, **not emoji**.
- The drawing-in animation plays once on load; reduced motion shows the finished state.
- Do not put fake user counts or ratings anywhere near it.
- On mobile show page + agent card stacked; hide satellite cards.
 
## 17.5 Features (bento grid)
- Eyebrow "Features" + `display-lg` headline + one-sentence subtext, centered, max width 640 px.
- Grid: 12 columns desktop, gap 20–24 px, cards `paper-50`, 1 px `line-200`, radius 16, padding 24–32.
- Each card = **title (`feature-title`) + one-sentence description (`body`, `ink-600`) + a live UI fragment** below.
- Suggested tiles and fragments:
 
| Tile | Size | Fragment |
|---|---|---|
| Agent writes and draws on your page | Large (7 cols, 2 rows) | Mini notebook page with a sketchnote, prompt chips beneath |
| Research with a cloud browser | 5 cols | Browser card with URL bar and checklist (9.9) |
| Scheduled AI tasks | 4 cols | Three task rows with toggles (9.11) |
| Talk, and it takes notes | 4 cols | Voice note card with transcript (9.10) |
| Export & share | 4 cols | PDF / PNG / ZIP chips + share link field (11.7) |
| Everything a page needs | 8 cols | Two rows of element chips: Ink & pen, Sticky notes, Shapes & arrows, Tables, Code blocks, Equations, Link previews, Images & files — each with a Lucide icon |
| Bring your own backend (only if truly supported) | 4 cols | Connection card with a "Connected" status dot |
 
- Tiles may be reordered or removed to match real shipped features. **Never show a tile for a feature that does not exist.**
- Fragments sit on `paper-100` inset panels (radius 12) so they read as small screens within the card. This is the one sanctioned nested-container pattern.
- Hover: border `line-300`. No lift animation on large tiles.
 
## 17.6 How it works
- Eyebrow "How it works" + `display-lg` headline + short subtext.
- Three columns, each: large step numeral (Instrument Serif 48, `forest-700`, or a hand-drawn numbered circle), `feature-title`, `body` description.
- Thin connector line (`line-300`, dashed) between steps on desktop.
- Steps: **Pick a page → Write, draw, or just ask → Share, export, automate.** Copy must reflect the real template count and real capabilities.
 
## 17.7 Templates showcase
- Eyebrow "Templates" + headline + subtext.
- Category tabs (10.3) with real counts.
- Below: card grid (10.2), 4 columns desktop, 2 tablet, 1–2 mobile.
- Optional alternative: a horizontal auto-scrolling row of template cards (two rows, opposite directions). If used: 40 s per loop, pauses on hover/focus, static under reduced motion, duplicated items hidden from assistive tech with `aria-hidden`.
- Clicking a card in the marketing page opens sign-up; label it honestly.
 
## 17.8 Pricing
- Eyebrow "Pricing" + headline + subtext.
- Three plan cards in a row (desktop), stacked on mobile, equal height.
- **Plan card:** `paper-50`, 1 px `line-200`, radius 16, padding 32.
  - Plan name (`card-title`), one-line description (`body`, `ink-600`).
  - Price: Instrument Serif 48 + unit in Inter 14 `ink-600` ("/ month").
  - Feature list: Lucide `check` icon (`forest-700`, 16 px) + Inter 14, row gap 12.
  - CTA button at the bottom: secondary for non-featured plans, primary for the featured plan.
- **Featured plan:** 2 px `forest-700` border, "Best value" badge (11.6), optional "save N%" line **only if the number is calculated from real prices**.
- All prices, limits, and plan names come from the real billing configuration. Do not hard-code figures from the reference.
 
## 17.9 FAQ
- Eyebrow "FAQ" + headline "Questions".
- Single column, max width 760 px, accordion (11.8).
- Recommended questions: what counts as an AI generation, when limits reset, can I cancel anytime, what happens to notebooks on downgrade, how backend connection works (if offered). Answers must match real policy.
 
## 17.10 Final CTA
- Either a `forest-900` full-width band with `paper-50` text, or a `forest-100` panel. Use **only one** deep band on the page.
- `display-lg` headline in Instrument Serif, one-sentence support text, one large primary button (on dark band use `paper-50` bg with `forest-900` text) and a reassurance line.
- No images.
 
## 17.11 Footer
- `paper-100`, top border `line-200`, padding 48 / 32.
- Left: logo + wordmark. Center: Features · Templates · Pricing · FAQ · Sign in. Right: copyright with the current year.
- Inter 13, `ink-600`, hover `ink-900`. No newsletter box or social icon clutter unless the product has those.
 
---
 
# 18. Sign-in and sign-up screens (NEW)
 
- Centered `paper-50` card on `paper-100`, max width 400, padding 32, radius 16, `line-200` border, `shadow-paper`.
- Logo and `section-title` heading ("Sign in" / "Create your account").
- Fields per component specs; primary button full width.
- Secondary text link to the opposite screen (Inter 13, `forest-700`, underline on hover).
- Inline error text below the relevant field in `danger-600`.
- No hero imagery, no testimonials.
- Optional quiet side panel at ≥1024 px showing a faint real notebook page; omit if it adds noise.
 
---
 
# 19. Empty, loading, error, and success states (NEW)
 
| State | Pattern |
|---|---|
| Empty shelf | Instrument Serif `display-md` heading, one supporting sentence, primary "Create notebook", and a faint hand-drawn notebook outline in `line-300`. |
| Empty page | Blank page with a Caveat hint ("Write, draw, or ask the agent…") in `ink-400`, vanishing on first input. |
| Loading | Skeleton blocks in `line-200` → `paper-100` shimmer (disabled under reduced motion); never spinners over full pages. |
| Agent working | Checklist (9.4) with active step. |
| Error | Inline message with `danger-600` icon, plain explanation, retry action. |
| Success | Small `success-700` check with short text; auto-dismiss toast after 4 s, 320 px max width, bottom center. |
| Limit reached | Neutral explanation of the real limit, with the real upgrade action. Never shame the user. |
 
---
 
# 20. Voice, tone, and copy (NEW)
 
- Direct, calm, specific. Say what the product does, not how magical it is.
- Headlines ≤ 10 words. Supporting text ≤ 2 sentences.
- Buttons are verbs: "Start writing", "Create notebook", "Share", "Export PDF".
- Avoid hype words: "revolutionary", "supercharge", "10x", "magic".
- Avoid claiming accuracy, speed, or user counts unless measured and sourced.
- Agent messages use plain first-person ("I added three key points").
- Error text says what happened and what to do next.
 
---
 
# 21. Data realism rules (NEW)
 
- Landing preview content may be a curated example, but must be labeled or obviously illustrative if it does not come from real product output.
- In-app screens use only the signed-in user's real data.
- Real values required for: user name, notebook titles, page counts, timestamps, save state, agent steps, schedules, run history, sources, plan names, prices, usage limits.
- If data is missing, show an empty state — never a plausible fake.
 
---
 
# 22. Page-level QA checklist for the landing page (NEW)
 
- Does the hero show the real product concept within the first viewport?
- Is the primary CTA visible without scrolling on desktop and mobile?
- Is deep forest used in only one band?
- Is orange limited to agent markers, badges, and small emphasis?
- Are all feature tiles backed by real shipped features?
- Are pricing numbers pulled from real configuration?
- Is Caveat limited to notebook content?
- Is there any emoji used as an icon?
- Does every anchor link scroll correctly and move focus sensibly?
- Do accordions, tabs, and toggles work by keyboard?
- Do auto-scrolling elements pause and respect reduced motion?
 
---
 
# 23. File and component map (suggested) (NEW)
 
```
components/
  landing/
    LandingNav.tsx
    Hero.tsx
    HeroPreview.tsx        // notebook page + agent panel + satellite cards
    FeatureBento.tsx
    HowItWorks.tsx
    TemplatesShowcase.tsx
    Pricing.tsx
    Faq.tsx
    FinalCta.tsx
    LandingFooter.tsx
  ui/
    Button.tsx
    Badge.tsx
    Tabs.tsx
    Accordion.tsx
    Switch.tsx
    Chip.tsx
  agent/
    AgentPanel.tsx
    StepChecklist.tsx
    BrowserCard.tsx
    VoiceNoteCard.tsx
    ScheduledTaskRow.tsx
  notebook/
    EditorTopBar.tsx
    PageTabs.tsx
    PageCanvas.tsx
    ElementToolbar.tsx
```
 
Reuse existing components where they already match this document. Do not rename or move working files without need.
 
---
 
# 24. Final quality gate
 
- Does it look recognizably like Inkfolio rather than the reference?
- Is the notebook or user content the visual priority?
- Are approved colors used with the correct hierarchy?
- Are fonts assigned per their roles?
- Are spacing, borders, radii, shadows consistent?
- Does every visible control have truthful behavior?
- Are loading, empty, error, success states handled?
- Does it work at desktop, tablet, mobile?
- Has unrelated functionality been left untouched?
- Does it avoid every anti-pattern in Section 15?
 
If any answer is no, the screen is not finished.
 
---
 
# 25. Reference conflicts and resolutions (NEW)
 
| Reference behavior | Conflict with Inkfolio | Resolution |
|---|---|---|
| Emoji used on template tiles and diagram nodes | Section 15 forbids emoji as icons | Template cards use drawn page-structure previews; diagram nodes use hand-drawn glyphs or Lucide icons. Emoji allowed only when typed by the user or agent as page content. |
| Sample copy, prices, limits, plan names | Fake data rule | Pull from real configuration; use neutral placeholders in code marked as mock. |
| "Online" agent status | Must be truthful | Show only when the agent connection is actually healthy; otherwise "Offline" or "Reconnecting". |
| Scrolling duplicated template rows | Accessibility | Optional; must pause, respect reduced motion, hide duplicates from assistive tech. |
| "Bring your own backend" tile | Only valid if shipped | Include only when the capability exists. |
| Reference brand name and logo | Different brand | Use Inkfolio name and mark everywhere. |
| Exact colors and fonts of the reference | Not measured | Inkfolio tokens in Section 2 and 3 are authoritative. |
 
**Inkfolio design standard:** a warm paper-first workspace, a disciplined forest-green identity, editorial typography, expressive notebook content, and a contextual agent that works visibly and honestly alongside the user.
 