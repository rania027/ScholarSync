---
name: "ScholarSync Design System"
description: "A calm, minimal, lavender-and-neutral academic SaaS design system for university students and administrators."
---

## Overview

ScholarSync is an AI-powered academic resource ecosystem built around clarity, focus, and calm productivity. The interface pairs a serene lavender-and-violet brand palette with crisp neutral surfaces and generous whitespace, giving students a distraction-free environment to discover, preview, bookmark, and summarize study materials.

The visual direction is **Minimalist Academic SaaS**: clean geometric typography, soft 1px hairline borders, subtle ambient shadows on elevated cards, and restrained lavender accents that highlight AI-generated summaries and active states without visual noise.

## Colors

The palette centers on ScholarSync's signature lavender and deep violet tones anchored by warm off-white surfaces and deep charcoal-violet ink.

- **Primary (`#70609B` Deep Violet):** Used for primary actions, active navigation states, and key interactive controls with crisp white text.
- **Primary Lavender (`#8875B7`):** Used for brand marks, AI feature highlights, icons, and active focus rings.
- **Soft Lilac (`#EEE9F6`) & Light Lavender (`#F6F3FA`):** Used for subtle tinted containers, active sidebar pills, AI summary callout backgrounds, and hover states.
- **Surfaces (`#FAF9FC` Main Background, `#FFFFFF` Card Background):** High-legibility light mode canvas with clean card separation.
- **Text (`#292633` Primary Text, `#85818F` Secondary Text):** High-contrast charcoal-violet for headings and body copy, paired with muted slate-violet for metadata and captions.
- **Status Colors:** Muted green (`#2E6F51`) for verification, upload success, and password strength; restrained crimson (`#BA1A1A`) for validation and error states.

```yaml
colors:
  primary-lavender: "#8875B7"
  deep-violet: "#70609B"
  soft-lilac: "#EEE9F6"
  light-lavender: "#F6F3FA"
  main-background: "#FAF9FC"
  card-background: "#FFFFFF"
  primary-text: "#292633"
  secondary-text: "#85818F"
  border-subtle: "#EAE7EF"
  success: "#2E6F51"
  on-success: "#FFFFFF"
  success-container: "#EBF5F0"
  on-success-container: "#1F4D37"
  warning: "#8A6116"
  warning-container: "#FDF4E3"
  on-warning-container: "#5C3F0B"
  light:
    primary: "#70609B"
    on-primary: "#FFFFFF"
    primary-container: "#EEE9F6"
    on-primary-container: "#292633"
    secondary: "#8875B7"
    on-secondary: "#171717"
    secondary-container: "#F6F3FA"
    on-secondary-container: "#292633"
    surface: "#FAF9FC"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F6F3FA"
    surface-container: "#EEE9F6"
    surface-container-high: "#EAE7EF"
    on-surface: "#292633"
    on-surface-variant: "#625E6B"
    outline: "#85818F"
    outline-variant: "#EAE7EF"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
```

## Typography

**Plus Jakarta Sans** drives headings and navigation labels with clean geometric warmth, paired with **Instrument Sans** for crisp, highly legible body copy, form inputs, and document previews. **Source Code Pro** is reserved for file sizes, dates, and technical metadata when monospace alignment helps scanning.

```yaml
typography:
  display-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.3px
  headline-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 19px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

ScholarSync uses a responsive **Application Shell** on desktop (`1280px+`) with a collapsible `256px` left sidebar, a `64px` sticky top navigation bar, and a fluid main content area capped at `1200px` max-width with `24px–32px` page padding. On tablet and mobile (`< 1024px`), the sidebar collapses into a slide-over drawer triggered from the top bar, and multi-column resource grids reflow cleanly to 2 columns on tablet and 1 column on mobile.

Authentication pages use a centered single-card layout (`max-width: 440px`) on the `#FAF9FC` canvas with generous vertical breathing room.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy is established through **tonal surface layering** and **crisp 1px `#EAE7EF` borders** rather than heavy drop shadows. Cards sit on `#FFFFFF` over the `#FAF9FC` main canvas with a `1px solid #EAE7EF` border and an ultra-subtle ambient tint shadow (`0 1px 3px rgba(41, 38, 51, 0.04)`). Interactive cards lift slightly on hover with a `#8875B7` border tint. Modals and dropdowns use a slightly deeper diffused shadow (`0 10px 30px rgba(41, 38, 51, 0.08)`).

## Shapes

Corners are approachable and modern without feeling overly rounded. Cards and panels use `12px` (`rounded-md`) or `16px` (`rounded-lg`); buttons, inputs, and sidebar nav items use `10px` (`rounded`) or `8px` (`rounded-sm`); badges and pills use `9999px` (`rounded-full`).

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 20px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are crisp, quiet, and purposeful. Hover and focus transitions on buttons, inputs, and cards complete in `150ms` using `ease-out`. Collapsible sidebar and modal overlays animate `transform` and `opacity` in `220ms` with a decelerating curve. No decorative loops or bouncing animations are used.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

ScholarSync speaks in a **clear, encouraging, academic** voice—concise and helpful, never chatty or overly technical.

- **Capitalisation:** Sentence case for body copy, form labels, and helper text; Title Case for page headings, navigation items, and primary action buttons (`Explore Resources`, `Summarize with AI`, `Create Account`).
- **Terminology:** Consistently use `Resource` (not "file" or "document" when referring to library items), `Bookmark` (not "favorite" or "star"), and `AI Summary` (not "digest" or "brief").
- **Action Labels:** Verb-first labels that state the outcome (`Sign In`, `Send Reset Link`, `Download PDF`, `Summarize with AI`, `Upload Resource`).
- **Empty & Error States:** State what is missing in one calm sentence and provide a direct next action (e.g., `"You haven't saved any resources yet."` paired with `"Explore Resources"`).
- **Do's and Don'ts:**
  - **Do** use generous whitespace, subtle lavender tints (`#F6F3FA`, `#EEE9F6`), and clean 1px `#EAE7EF` borders.
  - **Don't** use bright blue, pure black (`#000000`), heavy gradients, decorative charts, or out-of-scope features (no chatbots, flashcards, quizzes, study planners, or social feeds).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
