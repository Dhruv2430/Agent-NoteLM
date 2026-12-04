# Inkfolio --- Product Design System

> **Design intent:** A premium, calm, tactile notebook for thinking,
> researching, creating, and organizing knowledge. Inkfolio should feel
> like a thoughtfully designed digital paper product with an intelligent
> research partner built into it --- not a generic AI dashboard.

------------------------------------------------------------------------

## 1. Product identity

**Product name:** Inkfolio\
**Product category:** AI-agentic notebook and creative workspace\
**Primary users:** Students, creators, researchers, and professionals\
**Core promise:** Think freely on the page. Let the agent help turn
ideas into useful knowledge.

### Experience principles

1.  **The page is the product.** The notebook canvas is the primary
    surface, not a secondary panel inside a dashboard.
2.  **Human-first, AI-second.** AI capabilities are available in context
    but never dominate the interface.
3.  **Tactile meets structured.** Freeform drawing and spatial thinking
    coexist with precise text, cards, tables, and documents.
4.  **Quietly powerful.** Advanced capabilities should be discoverable
    without making the interface feel complicated.
5.  **Trust through clarity.** Show when content is AI-generated, what
    sources were used, and what actions the agent is taking.
6.  **Designed for long sessions.** Comfortable contrast, restrained
    color, predictable navigation, and low visual noise.

------------------------------------------------------------------------

## 2. Visual direction and color theory

The visual identity uses **deep forest green, warm orange, cream white,
and subtle yellow accents**. The palette should communicate focus,
creativity, warmth, and trust.

### Core palette

  -----------------------------------------------------------------------
  Token                   Hex                     Role
  ----------------------- ----------------------- -----------------------
  Forest / Primary        `#23483D`               Primary brand color,
                                                  active navigation, key
                                                  controls

  Forest Deep             `#172F29`               Dark surfaces, strong
                                                  text on light
                                                  backgrounds

  Forest Soft             `#DCE8E1`               Selected states, subtle
                                                  green surfaces

  Warm Orange             `#D98252`               Creative actions,
                                                  important highlights,
                                                  agent accent

  Orange Soft             `#F5E5D9`               Soft callouts and warm
                                                  selected states

  Paper Cream             `#F7F4EC`               Main workspace
                                                  background

  Paper White             `#FFFEFA`               Notebook pages, cards,
                                                  editor surfaces

  Subtle Yellow           `#E8C96A`               Small emphasis,
                                                  sticky-note accent,
                                                  discovery cues

  Ink                     `#252923`               Primary text

  Secondary Ink           `#62675F`               Secondary text and
                                                  metadata

  Muted                   `#92958C`               Placeholder text and
                                                  quiet icons

  Border                  `#E5E1D7`               Dividers, outlines,
                                                  page boundaries

  Error                   `#B94C43`               Errors and destructive
                                                  feedback

  Success                 `#477A5C`               Successful saves and
                                                  completed states
  -----------------------------------------------------------------------

These are implementation tokens for the agreed color direction. Keep the
palette disciplined; do not introduce extra accent colors without a
clear semantic need.

### Color usage rules

-   Cream is the default application environment; notebook paper is
    slightly lighter.
-   Forest green is the primary interaction color. Use it for primary
    buttons, active states, and important navigation.
-   Orange is an accent, not a second primary color. Reserve it for
    agent-related actions, creative tools, and selected emphasis.
-   Yellow is scarce. Use it for sticky notes, small markers, and
    occasional highlights --- never large background panels.
-   Use ink and secondary ink for readable text. Do not use orange or
    yellow for long text.
-   Avoid full-screen saturated color backgrounds.
-   Do not put every card in a colored container.
-   Use borders and spacing before shadows to establish hierarchy.

### Contrast and accessibility

-   Body text must remain highly readable against cream and white
    surfaces.
-   Never use subtle yellow as text on cream.
-   Interactive states must be distinguishable without relying on color
    alone.
-   Provide visible focus rings and keyboard-accessible controls.
-   Respect reduced-motion preferences.

------------------------------------------------------------------------

## 3. Typography

Typography should feel editorial, clear, and contemporary --- like a
high-quality reading and writing tool.

### Font system

-   **Primary UI font:** Inter
-   **Editorial display option:** Instrument Serif, used sparingly for
    marketing moments or selected notebook titles
-   **Handwriting:** Use a restrained handwriting font only for
    explicitly handwritten annotations; never use it for general UI.

Do not mix several decorative fonts. The interface should use one
primary sans-serif family consistently.

### Type scale

  Use                      Size Weight
  ----------------- ----------- --------
  Marketing hero      48--60 px 600
  Page title          30--36 px 600
  Notebook title      24--28 px 600
  Section heading     18--20 px 600
  Body                14--16 px 400
  UI label            13--14 px 500
  Metadata            11--12 px 400

Use comfortable line height: 1.45--1.65 for reading content. Avoid
oversized headings inside the actual notebook workspace.

------------------------------------------------------------------------

## 4. Layout and spacing

Use a consistent 4 px spacing base. Prefer generous whitespace and clear
alignment over decorative containers.

### Application shell

The authenticated workspace has three functional zones:

1.  **Navigation rail / sidebar** --- notebooks, folders, search, recent
    pages, and settings.
2.  **Main canvas** --- the active notebook page; this gets the most
    visual space.
3.  **Contextual agent panel** --- collapsible assistant for research,
    summarization, document analysis, and generation.

The agent panel should not permanently consume the canvas. Let users
collapse it and reopen it when needed.

### Suggested desktop proportions

-   Navigation: 240--264 px when expanded; 64--72 px when collapsed.
-   Agent panel: 320--380 px when open.
-   Main canvas: flexible, with a comfortable maximum reading width for
    document-like pages.
-   Header: compact, approximately 56--64 px tall.
-   Notebook page: centered in the available canvas with enough
    surrounding breathing room.

Do not force every view into the same three-column layout. The canvas
should expand when the agent is closed. On smaller screens, use overlays
or dedicated views rather than compressing all panels.

### Spacing tokens

`4, 8, 12, 16, 20, 24, 32, 40, 48, 64`

Use 8--16 px for control internals, 20--24 px for card padding, and
24--40 px between major content groups.

------------------------------------------------------------------------

## 5. Surfaces, borders, and depth

-   Prefer flat, paper-like surfaces.
-   Use thin warm-grey borders to separate panels.
-   Use shadows only for floating menus, dialogs, popovers, and drag
    previews.
-   Avoid heavy shadows around every card.
-   Use 10--14 px corner radii for standard UI cards and controls.
-   Notebook pages may use a subtle edge and a very soft shadow to
    distinguish paper from the workspace.
-   Avoid excessive pill-shaped controls. Reserve pills for tags,
    filters, and compact status labels.

The canvas should feel like paper placed on a desk, not a white card
floating in a dashboard.

------------------------------------------------------------------------

## 6. Core screens and interaction direction

### A. Welcome / onboarding

The first screen should explain the product through a calm, product-led
layout.

-   Clear headline describing the notebook + AI workflow.
-   One primary action: create a notebook.
-   One secondary action: explore a sample notebook.
-   Show a real product preview or carefully composed interface
    screenshot.
-   Avoid generic AI stock illustrations, glowing brains, robot imagery,
    and decorative gradients.

### B. Home / notebook library

The home screen is a workspace for returning to thinking, not an
analytics dashboard.

Include: - Greeting and a clear "New notebook" action. - Recent
notebooks with title, last edited time, and optional cover. - Pinned
notebooks. - Search across notebooks and pages. - Templates as a
discoverable entry point, not a wall of 50 cards. - Empty state that
teaches the first useful action.

Notebook cards should be quiet and editorial: title, small metadata,
optional restrained color marker, and a useful preview. Avoid oversized
cards with random illustrations.

### C. Notebook editor

This is the most important screen. Prioritize the page and its content.

Include: - Notebook title and page navigation. - A flexible canvas
supporting text, sketching, sticky notes, images, and structured
blocks. - A compact contextual toolbar that appears when relevant. -
Undo/redo and save status. - Agent access that is visible but not
intrusive. - Clear selection, drag, resize, and editing states.

The editor must not look like a conventional form builder. Blocks should
feel like objects placed on a page. Maintain alignment and snapping
options without removing freeform placement.

### D. AI agent panel

The agent should feel like a capable research partner, not a generic
chat app.

Include: - Context-aware prompt input. - Suggested actions based on the
selected page or object. - Research, summarize, explain, draft,
transform, and diagram actions. - Streaming response state and clear
progress feedback. - Source references for web research. - Preview
before inserting generated content into the notebook. - Explicit
controls to insert, replace, or append content.

Use the forest palette for the panel structure and warm orange sparingly
for agent actions. Clearly distinguish agent output from user-authored
content.

### E. Templates

Present templates through useful categories such as: - Study and lecture
notes - Research and reading - Planning and productivity - Creative
writing - Meetings and work - Visual thinking

Use a compact grid with consistent previews. A template preview should
show the actual structure, not a decorative mockup. Make search and
category filters easy to use.

### F. Settings and connected services

Settings should be functional and plain. Group account, workspace,
storage, integrations, privacy, and custom server configuration
logically.

For custom server connections, explain what data is sent, where it is
stored, and what the connection changes. Do not bury security
implications in vague copy.

------------------------------------------------------------------------

## 7. Components and states

Build a small, consistent component system before creating many screens.

### Buttons

-   Primary: forest background, paper-white text.
-   Secondary: transparent or paper surface with a warm border.
-   Tertiary: text-only, used for low-priority actions.
-   Destructive: semantic red, never orange.
-   Agent action: forest base with a small orange accent where
    appropriate.

Every button needs hover, focus, pressed, disabled, and loading states.

### Inputs

-   Light paper surface.
-   Thin warm-grey border.
-   Forest focus ring.
-   Clear labels and helpful error text.
-   Avoid placeholder-only labels.

### Navigation

-   Active item uses a restrained forest-soft background and forest
    text.
-   Icons remain consistent in stroke and size.
-   Do not use an icon for every text label if it adds noise.

### Sticky notes

Use a limited set of paper-inspired colors. Yellow is the signature
accent; other note colors should be muted and accessible. Keep note text
dark and readable.

### Notifications and save states

Autosave should be calm and explicit: - "Saving..." - "Saved" - "Offline
--- changes stored locally" (only if implemented) - "Couldn't save ---
retry"

Never show a success state before the save operation has actually
completed.

------------------------------------------------------------------------

## 8. Motion and interaction

Motion should clarify cause and effect, not decorate the product.

-   Use short transitions, generally 140--220 ms.
-   Use subtle easing for panels, menus, and selection changes.
-   Dragging should feel responsive and stable.
-   Avoid parallax, bouncing controls, animated gradients, and constant
    ambient motion.
-   Provide reduced-motion alternatives.
-   Never delay a core interaction for an animation.

------------------------------------------------------------------------

## 9. Responsive behavior

### Desktop

Full notebook workspace with collapsible navigation and agent panel.

### Tablet

Keep the canvas primary. Navigation and agent should open as overlays or
drawers when space is constrained. Drawing tools must remain
touch-friendly.

### Mobile

Do not shrink the desktop editor into a tiny three-column layout.

Use: - A focused page view. - Bottom or compact contextual toolbars. -
Dedicated agent sheet. - Touch-friendly controls. - Simplified notebook
navigation. - A clear distinction between viewing, writing, and drawing
modes.

Prioritize reading, quick capture, and lightweight editing on mobile.
Advanced spatial editing can be adapted to the available screen rather
than crammed into it.

------------------------------------------------------------------------

## 10. AI-generated UI anti-slop rules

These rules are mandatory for every implementation and code-generation
prompt.

### Never do this

-   No generic purple/blue AI gradients.
-   No glowing orbs, neural-network decorations, robot mascots, or
    random abstract blobs.
-   No glassmorphism everywhere.
-   No excessive rounded cards nested inside other rounded cards.
-   No dashboard full of meaningless statistics.
-   No random emoji as icons.
-   No inconsistent icon libraries or mixed icon weights.
-   No oversized hero headings inside working screens.
-   No fake testimonials, fake activity, fake user counts, or invented
    product claims.
-   No placeholder buttons that do nothing.
-   No decorative charts without real data.
-   No arbitrary colors outside the design tokens.
-   No unnecessary animation or shadows.
-   No lorem ipsum in final UI.
-   No inconsistent spacing, misaligned edges, or different radii for
    equivalent components.

### Required quality checks

Before considering a screen complete, verify:

1.  Does the page have one clear primary purpose?
2.  Is the notebook content more prominent than the surrounding chrome?
3.  Are spacing, typography, color, and component states consistent?
4.  Does every visible control have a real, defined action?
5.  Are loading, empty, error, success, and disabled states considered?
6.  Is AI-generated content visibly distinguishable from user content?
7.  Does the screen remain usable at narrower widths?
8.  Does the result look like Inkfolio rather than a generic SaaS
    template?

If a visual element does not improve comprehension, navigation,
feedback, or the product's identity, remove it.

------------------------------------------------------------------------

## 11. Implementation guidance for AI coding tools

Treat this file as the source of truth for visual decisions.

Before implementing a screen: 1. Read this complete `design.md`. 2.
Inspect the existing project structure and current components. 3. Reuse
existing tokens and components where possible. 4. Identify the exact
screen and states being changed. 5. Implement the smallest coherent UI
change. 6. Check responsive behavior and interaction states. 7. Compare
the result against the anti-slop rules.

### Engineering constraints

-   Do not invent backend functionality to make a UI look complete.
-   Do not add fake data as if it were live user data.
-   Do not change authentication, database schemas, APIs, or agent
    orchestration for a visual-only task.
-   If a feature is not implemented, show a truthful disabled,
    coming-soon, or unavailable state --- whichever matches the actual
    product status.
-   Keep UI components reusable, but do not abstract every small element
    into a component.
-   Keep design tokens centralized.
-   Use semantic HTML and accessible labels.
-   Preserve existing working behavior unless the task explicitly
    requires changing it.

### Suggested design token names

``` css
:root {
  --color-forest: #23483D;
  --color-forest-deep: #172F29;
  --color-forest-soft: #DCE8E1;
  --color-orange: #D98252;
  --color-orange-soft: #F5E5D9;
  --color-paper: #F7F4EC;
  --color-paper-white: #FFFEFA;
  --color-yellow: #E8C96A;
  --color-ink: #252923;
  --color-ink-secondary: #62675F;
  --color-muted: #92958C;
  --color-border: #E5E1D7;
  --color-error: #B94C43;
  --color-success: #477A5C;
}
```

------------------------------------------------------------------------

## 12. Final design statement

**Inkfolio should feel like a beautiful, dependable place to think.**
Its identity comes from warm paper, deep forest green, restrained orange
accents, thoughtful typography, and a canvas that gives ideas room to
grow. The AI agent is powerful, contextual, and transparent --- but the
user's work always remains at the center.

The standard is not "make it look modern." The standard is: **make every
visual decision feel intentional, useful, and unmistakably part of
Inkfolio.**
