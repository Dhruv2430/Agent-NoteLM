# Inkfolio — Detailed Product Design System
**Version:** 2.0  
**Status:** Visual source of truth  
**Product:** Inkfolio — AI-agentic notebook and creative workspace

> This document defines how Inkfolio must look and behave visually. It is intentionally specific so that a designer or AI coding agent does not invent arbitrary fonts, colors, spacing, layouts, or component styles.

---

# 1. Product identity

## 1.1 Product idea

Inkfolio is a digital notebook where people write, sketch, research, organize, and build knowledge. The experience combines:

- The warmth and freedom of a physical notebook.
- The flexibility of a digital whiteboard.
- The structure of a modern productivity workspace.
- An AI agent that can research, write, draw, summarize, and organize content directly on a page.

The user’s notebook is always the main character. AI is a capable assistant inside the workspace, not the visual identity of the entire product.

## 1.2 Visual concept

**Creative direction: Editorial paper meets a modern research studio.**

The interface should feel:
- Warm, tactile, calm, focused, and quietly intelligent.
- More like a beautifully organized notebook desk than a corporate dashboard.
- Contemporary and precise without looking sterile.
- Expressive inside notebook pages, restrained everywhere else.

The reference product at `https://ai-gentic-notebook-yt.vercel.app/` is a direction reference for the notebook-plus-agent concept: a visible page, handwritten/sketchnote-style content, diagrams, research activity, templates, and an assistant that works alongside the page. Use that product direction for interaction and composition. Do not copy its brand identity or assume its exact CSS values.

## 1.3 Experience hierarchy

1. Notebook page and user-created content.
2. Notebook navigation and page organization.
3. Contextual AI agent.
4. Global application controls.
5. Decorative details.

If decoration competes with the page, remove the decoration.

---

# 2. Brand color system

The existing Inkfolio palette is retained. Do not replace it with a generic AI palette.

## 2.1 Core brand tokens

| Token | Hex | Intended use |
|---|---|---|
| `forest-900` | `#172F29` | Deep brand surfaces, strongest green text |
| `forest-700` | `#23483D` | Primary brand, primary buttons, active states |
| `forest-100` | `#DCE8E1` | Selected navigation, subtle green surfaces |
| `orange-600` | `#D98252` | AI actions, creative emphasis, selected markers |
| `orange-100` | `#F5E5D9` | Soft agent callouts and warm selection surfaces |
| `paper-100` | `#F7F4EC` | Main application background |
| `paper-50` | `#FFFEFA` | Notebook page and elevated paper surfaces |
| `yellow-400` | `#E8C96A` | Small sticky-note accents and highlights |
| `ink-900` | `#252923` | Main text |
| `ink-600` | `#62675F` | Supporting text |
| `ink-400` | `#92958C` | Muted labels and placeholders |
| `line-200` | `#E5E1D7` | Borders, separators, page edges |
| `danger-600` | `#B94C43` | Destructive and error states |
| `success-700` | `#477A5C` | Successful save and completion states |

## 2.2 Color distribution

Use this approximate distribution as a visual check, not as a rigid pixel calculation:

- 65–75% paper cream and paper white.
- 15–20% neutral ink, borders, and muted surfaces.
- 5–10% forest green.
- 2–4% warm orange.
- Less than 2% yellow.

The interface should read as a warm paper environment with green structure and small orange moments. If the page looks mostly green or orange, the accent colors are being overused.

## 2.3 Semantic mapping

| UI purpose | Token |
|---|---|
| App background | `paper-100` |
| Main content surface | `paper-50` |
| Primary button | `forest-700` |
| Primary button hover | `forest-900` |
| Active navigation background | `forest-100` |
| Active navigation text | `forest-900` |
| Standard text | `ink-900` |
| Secondary text | `ink-600` |
| Placeholder | `ink-400` |
| Standard border | `line-200` |
| AI/agent indicator | `orange-600` |
| AI soft background | `orange-100` |
| Sticky-note accent | `yellow-400` |
| Error | `danger-600` |
| Success | `success-700` |

## 2.4 Color rules

- Never use purple-blue gradients, neon colors, or glowing AI effects.
- Never use orange for long text or large full-screen backgrounds.
- Never use yellow for small text on cream.
- Do not use green for every icon. Neutral icons should remain neutral.
- Use a tinted surface only when it communicates selection, grouping, or meaning.
- Do not put every notebook card in a different bright color.
- Use the same semantic color for the same meaning across every screen.
- Ensure text contrast is readable. Do not reduce opacity to the point that metadata becomes difficult to read.

## 2.5 Notebook cover color family

Notebook covers may use restrained variations derived from the Inkfolio palette. They are cover treatments, not new global UI colors.

Approved cover directions:
- Forest: `#23483D` with cream typography.
- Deep forest: `#172F29` with cream typography.
- Sage paper: `#DCE8E1` with forest typography.
- Warm paper: `#F5E5D9` with deep ink typography.
- Cream: `#F7F4EC` with forest typography.
- Muted yellow: `#E8C96A` with deep ink typography.

Avoid rainbow cover grids. Keep cover treatments consistent and let the notebook title provide distinction.

---

# 3. Typography system

Typography is a core part of Inkfolio’s identity. Use a controlled four-font system, each with a specific job. Do not use all fonts everywhere.

## 3.1 Font families and roles

### A. Inter — application UI

**Role:** Navigation, buttons, inputs, labels, metadata, settings, menus, and all standard interface text.

- Weights: 400, 500, 600, 700.
- Default body weight: 400.
- Labels and controls: 500.
- Section headings: 600.
- Strong emphasis: 600 or 700, used sparingly.

Inter is the functional workhorse. It must remain consistent throughout the app shell.

### B. Instrument Serif — editorial display

**Role:** Marketing headlines, selected large notebook titles, empty-state headline, and occasional editorial moments.

- Weights: 400 and italic 400 where supported.
- Do not use it for buttons, menus, form labels, or dense interface copy.
- Use it sparingly. It should create contrast, not become the default font.

### C. Caveat — handwritten notebook annotations

**Role:** Handwritten-looking content inside notebook pages, sketchnote labels, small handwritten callouts, and selected sticky-note text.

- Weights: 400 and 500.
- Use only inside the notebook content layer.
- Do not use it for navigation, buttons, menus, or normal paragraph UI.
- Keep handwriting legible. Avoid long blocks of small handwritten text.

### D. JetBrains Mono — technical content

**Role:** Code blocks, keyboard shortcuts, technical identifiers, and compact technical metadata.

- Weights: 400 and 500.
- Use only where a monospaced typeface improves recognition.
- Do not use it for normal UI copy.

## 3.2 Font loading

Use the framework’s existing font-loading method. In Next.js, prefer `next/font/google` if the project already permits Google font optimization. Avoid adding a second font-loading system.

Suggested families:
- Inter
- Instrument Serif
- Caveat
- JetBrains Mono

Provide sensible fallbacks:
- Inter → `Arial, sans-serif`
- Instrument Serif → `Georgia, serif`
- Caveat → `cursive`
- JetBrains Mono → `ui-monospace, SFMono-Regular, monospace`

Do not silently substitute a decorative font if a font fails to load.

## 3.3 UI typography scale

All sizes below are desktop defaults. On small screens, reduce display sizes carefully while keeping body text readable.

| Style token | Font | Size | Weight | Line height | Letter spacing | Use |
|---|---|---:|---:|---:|---:|---|
| `display-xl` | Instrument Serif | 56 px | 400 | 1.05 | -1.2 px | Marketing hero only |
| `display-lg` | Instrument Serif | 44 px | 400 | 1.08 | -0.8 px | Large editorial headline |
| `page-title` | Inter | 30 px | 600 | 1.2 | -0.6 px | Workspace page title |
| `notebook-title` | Instrument Serif or Inter | 28 px | 400 / 600 | 1.15 | -0.3 px | Notebook title, based on context |
| `section-title` | Inter | 20 px | 600 | 1.3 | -0.2 px | Section heading |
| `card-title` | Inter | 16 px | 600 | 1.35 | -0.1 px | Notebook and template cards |
| `body-lg` | Inter | 16 px | 400 | 1.6 | 0 | Reading introduction |
| `body` | Inter | 14 px | 400 | 1.55 | 0 | Standard interface body |
| `label` | Inter | 13 px | 500 | 1.4 | 0 | Form labels and controls |
| `button` | Inter | 14 px | 600 | 1 | 0 | Button text |
| `metadata` | Inter | 12 px | 400 | 1.4 | 0.1 px | Dates and supporting details |
| `micro` | Inter | 11 px | 500 | 1.3 | 0.2 px | Rare status labels |
| `handwritten-title` | Caveat | 30 px | 500 | 1.1 | 0 | Notebook sketchnote title |
| `handwritten-body` | Caveat | 22 px | 400 | 1.25 | 0 | Handwritten annotation |
| `code` | JetBrains Mono | 13 px | 400 | 1.6 | 0 | Code and technical content |

## 3.4 Typography rules

- Use sentence case for headings and buttons.
- Avoid all-caps labels except tiny, intentional category markers.
- Do not use letter spacing to make every heading look futuristic.
- Use Instrument Serif for editorial personality, not for dense information.
- Use Caveat to simulate handwriting only within the page itself.
- Keep metadata visibly secondary but still readable.
- Avoid using more than two font families in one small UI component.
- Use font weight and spacing before adding color to create hierarchy.

---

# 4. Layout foundations

## 4.1 Grid and spacing

Use a 4 px base spacing system.

| Token | Value |
|---|---:|
| `space-1` | 4 px |
| `space-2` | 8 px |
| `space-3` | 12 px |
| `space-4` | 16 px |
| `space-5` | 20 px |
| `space-6` | 24 px |
| `space-8` | 32 px |
| `space-10` | 40 px |
| `space-12` | 48 px |
| `space-16` | 64 px |

Use:
- 8–12 px inside compact controls.
- 16 px between related controls.
- 20–24 px inside standard cards.
- 24–32 px between content groups.
- 40–64 px around major page sections.

Do not choose arbitrary values when a spacing token is appropriate.

## 4.2 Application shell dimensions

| Element | Desktop | Tablet | Mobile |
|---|---:|---:|---:|
| Top application header | 64 px | 60 px | 56 px |
| Expanded navigation | 248 px | Overlay | Drawer |
| Collapsed navigation | 68 px | 64 px | Hidden |
| Agent panel | 360 px | Overlay/drawer | Bottom sheet/full screen |
| Main content horizontal padding | 40 px | 24 px | 16 px |
| Main content max width | 1440 px | Flexible | Full width |

These are starting dimensions. Keep the notebook page as the largest visual area.

## 4.3 Radius system

| Token | Value | Use |
|---|---:|---|
| `radius-xs` | 4 px | Small badges and tiny controls |
| `radius-sm` | 8 px | Inputs and compact buttons |
| `radius-md` | 12 px | Standard cards and menus |
| `radius-lg` | 16 px | Large panels and dialogs |
| `radius-xl` | 20 px | Special notebook/marketing surfaces |
| `radius-full` | 999 px | Avatar, status dot, compact pill only |

Avoid nesting rounded containers. A card inside a card should not automatically receive another rounded border.

## 4.4 Borders and shadows

- Standard border: 1 px solid `#E5E1D7`.
- Strong border: 1 px solid `#D5D0C5`.
- Focus ring: 2 px forest green with a visible offset.
- Paper edge: subtle 1 px warm border.
- Notebook paper shadow: soft and low-opacity, used to separate paper from the workspace.
- Popover/dialog shadow: medium soft shadow.
- Avoid card shadows as the default method of separating content.

---

# 5. Surfaces and visual materials

Inkfolio has three principal surface types.

## 5.1 Workspace surface

- Background: `paper-100`.
- Used for the application shell and canvas surroundings.
- No noisy textures.
- Optional very subtle paper grain only if it does not reduce text clarity or create rendering cost.

## 5.2 Paper surface

- Background: `paper-50`.
- Used for notebook sheets, reading areas, and content cards.
- Border: `line-200`.
- Paper may have a restrained shadow when placed on the workspace.
- Keep the paper surface visually calm.

## 5.3 Utility surface

- Used for menus, toolbars, dialogs, and floating panels.
- Background: `paper-50`.
- Border: `line-200`.
- Shadow only when floating above another surface.
- Keep controls compact and functional.

---

# 6. Iconography and illustration

## 6.1 Icon system

Use Lucide icons consistently.

- Standard icon size: 18 px.
- Compact icon size: 16 px.
- Large feature icon: 22–24 px.
- Stroke width: approximately 1.75–2 px.
- Use consistent stroke style throughout the application.

Do not mix Lucide, emoji, filled icon packs, and random SVG styles.

## 6.2 Icon color

- Default: `ink-600`.
- Active: `forest-700`.
- Disabled: `ink-400`.
- Destructive: `danger-600`.
- AI-related: `orange-600` only where the icon represents an AI action.

## 6.3 Illustration

Prefer real interface previews, notebook content, simple diagrams, and product-generated examples. Do not use generic robot illustrations, glowing brains, random abstract blobs, or decorative AI imagery.

---

# 7. Core product shell

## 7.1 Header

The application header is functional, compact, and quiet.

- Height: 64 px desktop.
- Background: `paper-50` or `paper-100`, depending on the page.
- Bottom border: 1 px `line-200`.
- Horizontal padding: 24–32 px.
- Logo and product name on the left.
- Search and primary action in the center/right as appropriate.
- Avatar and account menu on the right.

Header controls should not compete with notebook content.

## 7.2 Navigation

- Expanded width: 248 px.
- Collapsed width: 68 px.
- Background: `paper-100` or `paper-50`.
- Active item: `forest-100` background with `forest-900` text.
- Navigation label: Inter 13 px / 500.
- Icon: 18 px.
- Row height: 40–44 px.
- Group labels: Inter 11 px / 600, muted, restrained letter spacing.

Do not turn the navigation into a large dashboard menu with unnecessary sections.

## 7.3 Notebook Shelf page

The Notebook Shelf is a library, not an analytics dashboard.

### Header content

- Inkfolio logo and name.
- Notebook search.
- Create Notebook primary action.
- User avatar and account dropdown.

### Main introduction

- Greeting uses the authenticated user's actual display name.
- Heading uses `page-title` or a restrained editorial style.
- Supporting line should be short and useful.
- Do not hardcode a sample user name.

### Notebook grid

- Desktop: 3 or 4 columns depending on available width.
- Tablet: 2 columns.
- Mobile: 1 column or a compact 2-column layout only if cover previews remain readable.
- Gap: 20–24 px.
- Notebook cover should have a consistent aspect ratio, approximately 4:3 or 3:2.
- Title and metadata sit below the cover, not overlaid by default.
- Use cover variants from the approved cover color family.
- Keep hover states subtle: slight elevation or border emphasis, not large zoom animations.
- The create-new placeholder is visually distinct but not louder than existing notebooks.

### Notebook card

- Cover first, title second, metadata third.
- Title: Inter 15–16 px / 600.
- Metadata: Inter 12 px / 400, `ink-600`.
- Card background should not be another nested white box if the page already uses a white surface.
- No random stock images. Use intentional cover designs, page previews, or actual notebook thumbnails.

---

# 8. Notebook editor — primary product experience

The editor is the defining Inkfolio screen.

## 8.1 Overall composition

The editor has three coordinated regions:
1. Navigation/sidebar.
2. Notebook page and canvas.
3. Contextual AI agent panel.

The page must receive the majority of visual attention.

## 8.2 Notebook canvas

- Workspace background: `paper-100`.
- Page background: `paper-50`.
- Page border: `line-200`.
- Page should appear like a real sheet on a desk.
- Support blank, lined, dotted, and grid page backgrounds.
- Guides must be subtle and never compete with content.
- Allow free placement of objects while providing alignment and snapping aids.

## 8.3 Page content typography

Inside the notebook, content can use more expressive typography than the surrounding UI.

- Main page heading: Inter 24–30 px or Instrument Serif 30–36 px, depending on template.
- Section heading: Inter 17–20 px / 600.
- Normal typed paragraph: Inter 15–16 px / 400, line-height 1.6.
- Handwritten notes: Caveat 21–30 px.
- Diagram labels: Inter 12–14 px or Caveat 18–22 px where appropriate.
- Equations: suitable math rendering, visually aligned with surrounding content.
- Code: JetBrains Mono 13–14 px.

Keep handwriting and typed content distinguishable. Do not render the entire notebook in a handwriting font.

## 8.4 Page elements

Elements should look like movable objects on a notebook page.

Supported visual element types:
- Text blocks.
- Handwritten annotations.
- Sticky notes.
- Pen and highlighter strokes.
- Shapes and arrows.
- Tables.
- Code blocks.
- Equations.
- Images and file previews.
- Link previews.
- Diagrams and sketchnotes.

Each element needs clear selection, focus, hover, drag, resize, and editing states where applicable.

## 8.5 Sticky notes

- Use muted paper-inspired fills.
- Yellow is the signature note accent.
- Text must use `ink-900`.
- Use subtle edge/shadow to separate the note from the page.
- Avoid neon sticky-note colors.
- Use Caveat only for handwritten-style notes; normal notes can use Inter.

---

# 9. AI agent experience

## 9.1 Visual role

The agent is a contextual research partner that lives beside the notebook. It should not look like a generic messaging application.

## 9.2 Panel layout

- Desktop width: 340–380 px.
- Background: `paper-50`.
- Left divider: `line-200`.
- Header: compact with agent name and status.
- Conversation area: flexible and scrollable.
- Prompt composer: anchored at the bottom.
- Suggested actions: compact, contextual, and optional.

## 9.3 Agent typography and color

- Agent title: Inter 14–16 px / 600.
- Status: Inter 11–12 px.
- Response: Inter 14 px / 400, line-height 1.55.
- Tool/action labels: Inter 12 px / 500.
- Agent accent: `orange-600`.
- Agent soft surface: `orange-100` used sparingly.
- Main action button: `forest-700`.

## 9.4 Agent response structure

When the agent performs work, show understandable steps:
- Understanding the request.
- Researching or reading sources.
- Planning the page structure.
- Creating or updating page elements.
- Completion with a concise summary.

Only show steps that are actually happening. Do not fabricate tool activity or claim that a task is complete before it is.

## 9.5 Generated content distinction

AI-generated content must be identifiable without making the entire page orange. Use a small agent marker, source note, or subtle outline. Preserve the user's ability to edit generated content like any other page element.

## 9.6 Research sources

- Display source title and domain.
- Use clear source links.
- Separate evidence from the agent's own summary.
- Do not invent citations or imply web research occurred if it did not.

---

# 10. Templates and page types

Templates should be presented as usable page structures, not decorative marketing tiles.

Categories:
- Basic: Blank, Lined, Grid, Dotted.
- Planning: Daily planner, Weekly planner, Monthly planner.
- Creator: Content planner, Idea journal, Brainstorm.
- Learning: Study notes, Cornell notes, Research.
- Developer: Technical notes, Project plan.

Each template preview should visibly show its page structure. Keep preview scale and card dimensions consistent.

---

# 11. Component specifications

## 11.1 Buttons

### Primary
- Height: 40 px standard; 44 px comfortable.
- Horizontal padding: 16 px.
- Background: `forest-700`.
- Text: `paper-50`, Inter 14 px / 600.
- Radius: 8 px.
- Hover: `forest-900`.
- Focus: visible forest focus ring.
- Disabled: muted background and text with clear disabled semantics.

### Secondary
- Height: 40 px.
- Background: transparent or `paper-50`.
- Border: 1 px `line-200`.
- Text: `ink-900`.
- Hover: subtle warm neutral surface.

### Tertiary
- Text-only.
- No permanent border.
- Use for low-priority actions.

### Destructive
- Use `danger-600`.
- Never use orange to communicate destructive action.

## 11.2 Inputs

- Height: 40–44 px.
- Background: `paper-50`.
- Border: 1 px `line-200`.
- Radius: 8 px.
- Text: Inter 14 px.
- Placeholder: `ink-400`.
- Focus: forest ring and border.
- Error: `danger-600` border plus clear explanatory text.

## 11.3 Search field

- Height: 40 px.
- Leading search icon.
- Optional keyboard shortcut hint.
- Avoid oversized pill search bars.
- Search should have visible focus and empty-result states.

## 11.4 Avatar and dropdown

- Avatar: 32–36 px.
- Dropdown width: approximately 220–260 px.
- Menu row height: 40 px.
- Menu background: `paper-50`.
- Border: `line-200`.
- Soft floating shadow.
- Sign Out is visually separated and uses destructive semantics only if the design system requires it.

## 11.5 Cards

- Standard radius: 12 px.
- Border: 1 px `line-200`.
- Padding: 16–24 px depending on content.
- Do not add shadow by default.
- Hover state should be subtle and consistent.
- Avoid cards nested inside cards without a clear structural reason.

## 11.6 Tooltips, popovers, and dialogs

- Tooltips: compact, high contrast, short delay.
- Popovers: paper surface, thin border, restrained shadow.
- Dialogs: clear title, concise content, explicit actions.
- Keep keyboard focus inside modal dialogs and restore focus on close.

---

# 12. Motion and interaction states

## 12.1 Timing

| Interaction | Duration |
|---|---:|
| Hover/focus color | 120–160 ms |
| Button press | 100–140 ms |
| Dropdown/popover | 140–180 ms |
| Side panel | 180–220 ms |
| Page transition | 180–240 ms |

Use restrained easing. Motion should explain state changes, not entertain.

## 12.2 Required states

Every interactive component should define:
- Default.
- Hover.
- Focus-visible.
- Pressed/active.
- Disabled.
- Loading, where relevant.
- Error, where relevant.
- Success, where relevant.

Respect `prefers-reduced-motion`.

---

# 13. Responsive behavior

## Desktop (1200 px and above)
- Full navigation and optional agent panel.
- Notebook grid uses 3–4 columns.
- Editor canvas remains spacious.
- Header actions remain visible.

## Tablet (768–1199 px)
- Navigation collapses or becomes a drawer.
- Agent panel becomes a drawer or overlay.
- Notebook grid uses 2 columns.
- Toolbar controls remain touch-friendly.

## Mobile (below 768 px)
- Do not squeeze the desktop three-column layout.
- Use a focused page view.
- Navigation becomes a drawer or dedicated screen.
- Agent opens as a bottom sheet or full-screen view.
- Notebook Shelf uses a single column when cover previews need space.
- Touch targets should generally be at least 44 × 44 px.
- Prioritize reading, quick capture, and lightweight editing.

---

# 14. Accessibility and usability

- Use semantic HTML and correct heading order.
- Every input must have an accessible label.
- Every icon-only button needs an accessible name.
- Keyboard navigation must work across menus, dialogs, and editor controls.
- Focus indicators must remain visible.
- Do not rely on color alone to communicate state.
- Maintain readable contrast for body text and metadata.
- Respect reduced motion.
- Avoid tiny hit targets and dense toolbars.

---

# 15. Anti-patterns — do not generate these

These rules are mandatory.

- Generic AI SaaS dashboard.
- Purple/blue AI gradients.
- Glowing orbs, robot mascots, neural-network backgrounds.
- Glassmorphism as a default surface.
- Excessive rounded cards and nested containers.
- Random emojis used as icons.
- Mixed icon libraries.
- Rainbow notebook covers.
- Decorative charts or fake metrics.
- Fake user activity, testimonials, or usage counts.
- Fake AI progress or invented research sources.
- Oversized typography inside working screens.
- Excessive shadows, borders, and separators.
- Arbitrary colors outside the palette.
- Unnecessary animations.
- Placeholder controls that appear functional but do nothing.
- Lorem ipsum in finished UI.
- Handwriting fonts used for all application text.

When in doubt, remove decoration and improve hierarchy, spacing, or content clarity.

---

# 16. Implementation contract for AI coding tools

Before any UI implementation:

1. Read this entire `design.md`.
2. Inspect the existing project, routes, components, styles, and font setup.
3. Identify existing tokens and reuse them.
4. Confirm the exact screen and requested scope.
5. Make the smallest coherent change.
6. Preserve working authentication, APIs, database logic, and existing behavior unless explicitly asked to change them.
7. Verify desktop, tablet, and mobile layouts.
8. Check all visible interaction states.
9. Compare the implementation against this document.

## Engineering rules

- Do not invent backend behavior to make the interface look complete.
- Do not replace real application data with mock data.
- If mock data is necessary for a visual-only prototype, label it clearly in code and never represent it as real user data.
- Do not add dependencies without a clear need.
- Do not rewrite architecture for a UI task.
- Keep tokens centralized.
- Reuse existing components when they fit the specification.
- Do not create abstractions for every tiny element.
- Never claim an interaction works if it is only a visual placeholder.
- If a design detail conflicts with existing functionality, preserve functionality and report the conflict.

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

  /* Semantic */
  --color-danger-600: #B94C43;
  --color-success-700: #477A5C;

  /* Typography */
  --font-ui: "Inter", Arial, sans-serif;
  --font-editorial: "Instrument Serif", Georgia, serif;
  --font-handwriting: "Caveat", cursive;
  --font-mono: "JetBrains Mono", ui-monospace, monospace;

  /* Layout */
  --header-height: 64px;
  --sidebar-width: 248px;
  --agent-panel-width: 360px;

  /* Radius */
  --radius-xs: 4px;
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 20px;

  /* Motion */
  --duration-fast: 140ms;
  --duration-normal: 180ms;
  --duration-panel: 220ms;
}
```

---

# 17. Final quality gate

Before marking a screen complete, answer all of these:

- Does it look recognizably like Inkfolio?
- Is the notebook or user content the visual priority?
- Are the approved colors used with the correct hierarchy?
- Are fonts assigned according to their defined roles?
- Are font size, weight, line height, and letter spacing consistent?
- Are spacing, borders, radii, and shadows consistent?
- Does every visible control have a truthful behavior?
- Are loading, empty, error, and success states handled?
- Does the layout work at desktop, tablet, and mobile sizes?
- Has unrelated functionality been left untouched?
- Does the UI avoid every anti-pattern in Section 15?

If any answer is no, the screen is not finished.

**Inkfolio design standard:** A warm paper-first workspace, a disciplined forest-green identity, editorial typography, expressive notebook content, and a contextual AI agent. Every detail must feel intentional. The goal is not to make a generic interface look modern; it is to make a distinctive notebook product feel real.
