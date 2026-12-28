---
version: alpha
name: myHyundai Hub
description: Design tokens and visual rules refined from Hyundai Indonesia (hyundai.com/id/id) for the myHyundai Hub ownership simulator.
colors:
  primary: "#002C5F"
  primary-hover: "#063162"
  accent: "#00AAD2"
  surface: "#FFFFFF"
  surface-warm: "#F6F3F2"
  surface-muted: "#F2F2F2"
  surface-dark: "#1C1B1B"
  text-primary: "#000000"
  text-secondary: "#444444"
  text-muted: "#666666"
  text-subtle: "#767676"
  on-primary: "#FFFFFF"
  border: "#D8D8D8"
  border-strong: "#B7B7B7"
  status-success: "#15803D"
  status-warning: "#B45309"
  status-danger: "#B91C1C"
typography:
  display:
    fontFamily: Plus Jakarta Sans
    fontSize: 2.75rem
    fontWeight: 500
    lineHeight: 1.22
  h1:
    fontFamily: Plus Jakarta Sans
    fontSize: 2rem
    fontWeight: 600
    lineHeight: 1.25
  h2:
    fontFamily: Plus Jakarta Sans
    fontSize: 1.5rem
    fontWeight: 600
    lineHeight: 1.3
  h3:
    fontFamily: Plus Jakarta Sans
    fontSize: 1.125rem
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: Plus Jakarta Sans
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.5
  caption:
    fontFamily: Plus Jakarta Sans
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.4
  micro:
    fontFamily: Plus Jakarta Sans
    fontSize: 0.75rem
    fontWeight: 500
    lineHeight: 1.35
rounded:
  none: 0px
  sm: 2px
  md: 4px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 40px
  2xl: 64px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.none}"
    padding: "12px 24px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.on-primary}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-primary}"
    borderColor: "{colors.text-primary}"
    rounded: "{rounded.none}"
    padding: "12px 24px"
  tab-active:
    backgroundColor: "{colors.text-secondary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.none}"
    padding: "10px 20px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-primary}"
    borderColor: "{colors.border}"
    rounded: "{rounded.none}"
    padding: "{spacing.lg}"
  card-warm:
    backgroundColor: "{colors.surface-warm}"
    textColor: "{colors.text-primary}"
    borderColor: "{colors.border}"
    rounded: "{rounded.none}"
    padding: "{spacing.lg}"
  badge-ev:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.sm}"
    padding: "4px 8px"
---

## Overview

myHyundai Hub adopts the editorial automotive visual language observed on `https://www.hyundai.com/id/id`: high-contrast white pages, warm sand section bands, deep Hyundai Blue primary actions, cyan EV highlights, and sharp zero-radius corners. The interface refines Hyundai Indonesia's marketing layout into an interactive ownership tool with clear numerical tables, charts, and status indicators.

## Colors

Brand and neutral tokens below are extracted directly from `https://www.hyundai.com/id/id`. Semantic status tokens (`status-success`, `status-warning`, `status-danger`) are proposed additions awaiting owner confirmation for warranty SLA and battery health states.

- `{colors.primary}` (`#002C5F`) for primary buttons, active brand headers, and primary chart series (Hyundai Neira EV).
- `{colors.primary-hover}` (`#063162`) for primary button hover states and active input borders.
- `{colors.accent}` (`#00AAD2`) for EV-specific tags, Bluelink telemetry highlights, and active progress bars.
- `{colors.surface}` (`#FFFFFF`) for the default page background and main simulator cards.
- `{colors.surface-warm}` (`#F6F3F2`) for alternating section bands and callout containers (Hyundai Sand neutral).
- `{colors.surface-muted}` (`#F2F2F2`) for table header backgrounds, disabled controls, and secondary chart panels.
- `{colors.surface-dark}` (`#1C1B1B`) for the global footer background.
- `{colors.text-primary}` (`#000000`) for headings, key figures, and primary body text.
- `{colors.text-secondary}` (`#444444`) for active filter tab fills and secondary headings.
- `{colors.text-muted}` (`#666666`) and `{colors.text-subtle}` (`#767676`) for helper labels, disclaimers, and data source captions.
- `{colors.on-primary}` (`#FFFFFF`) for text placed on `{colors.primary}`, `{colors.primary-hover}`, `{colors.text-secondary}`, `{colors.accent}`, and `{colors.surface-dark}`.
- `{colors.border}` (`#D8D8D8`) and `{colors.border-strong}` (`#B7B7B7`) for card outlines, table dividers, and form inputs.
- `{colors.status-success}` (`#15803D`), `{colors.status-warning}` (`#B45309`), and `{colors.status-danger}` (`#B91C1C`) for battery health tiers, SLA compliance status, and stock availability badges.

## Typography

`https://www.hyundai.com/id/id` uses proprietary Hyundai font families (`HyundaiHRegular`, `HyundaiMedium`, `HyundaiRegular`, `HyundaiBold`). To avoid proprietary font licensing issues in a public prototype, this design system proposes `Plus Jakarta Sans` (loaded via `next/font/google`) as a geometric neo-grotesque web substitute, awaiting owner confirmation.

- Apply `display` (`2.75rem`, weight `500`) to hero titles, matching the 44 px section title scale on Hyundai Indonesia.
- Apply `h1` (`2rem`, weight `600`) to module headers and `h2` (`1.5rem`, weight `600`) to panel titles.
- Apply `h3` (`1.125rem`, weight `600`) to card headings and comparison labels.
- Apply `body` (`1rem`, weight `400`) to explanatory copy and form controls.
- Apply `caption` (`0.875rem`) to table cells, chart legends, and source footnotes.
- Apply `micro` (`0.75rem`, weight `500`) to uppercase eyebrows, status tags, and disclaimers.
- Use `font-variant-numeric: tabular-nums` on all Rupiah figures, tax percentages, SoH percentages, and comparison tables so columns align cleanly.

## Layout

- Use a 12-column responsive grid inside a centered max-width container (`1280px`) with `{spacing.md}` horizontal padding on mobile and `{spacing.xl}` on desktop.
- Separate major page sections with `{spacing.2xl}` vertical spacing and alternate `{colors.surface}` and `{colors.surface-warm}` bands for visual rhythm.
- Inside interactive simulator views (Cabin Simulator and TCO Calculator), use a two-column split on desktop (controls on the left 4 to 5 columns, live visual output and numbers on the right 7 to 8 columns) that stacks vertically on mobile.

## Elevation & Depth

- Keep the interface flat, matching Hyundai Indonesia's architectural layout. Define hierarchy through crisp `1px` borders (`{colors.border}`), alternating surface fills (`{colors.surface}` vs `{colors.surface-warm}`), and typography scale rather than drop shadows.
- Reserve a single subtle shadow (`0 4px 16px rgba(0, 0, 0, 0.08)`) only for floating tooltips, sticky mobile summary bars, and modal dialogs.

## Shapes

- Use `{rounded.none}` (`0px`) on primary buttons, secondary buttons, filter tabs, and main content cards to match the sharp rectangular geometry observed across `https://www.hyundai.com/id/id`.
- Use `{rounded.sm}` (`2px`) for small status badges and input fields.
- Use `{rounded.md}` (`4px`) only for chart tooltips and interactive range slider thumbs.

## Components

- `button-primary` (`{colors.primary}` fill, `{colors.on-primary}` text, `{rounded.none}`) is the single primary action per view, such as triggering a calculation reset, booking a test drive preview, or opening an HQ claim appeal.
- `button-primary-hover` transitions the background to `{colors.primary-hover}` while keeping `{colors.on-primary}` text.
- `button-secondary` (`{colors.surface}` fill, `1px` border in `{colors.text-primary}`, `{rounded.none}`) pairs with `button-primary` for secondary actions such as "Detail" or "Reset inputs", matching Hyundai Indonesia's `btn btnLine` pattern.
- `tab-active` (`{colors.text-secondary}` fill, `{colors.on-primary}` text, `{rounded.none}`) marks the active module tab or comparison filter, matching Hyundai Indonesia's `.tabBtn` pattern.
- `card` (`{colors.surface}` with `1px` `{colors.border}`) holds simulator controls, financial tables, and claim records.
- `card-warm` (`{colors.surface-warm}`) highlights key diagnostic takeaways, TCO savings callouts, and disclaimer banners.
- `badge-ev` (`{colors.accent}` fill, `{colors.on-primary}` text) marks EV-only benefits such as PPnBM 0%, Jakarta PKB/BBNKB exemption, and Bluelink telemetry tags.

## Do's and Don'ts

- **Do** reference CSS custom properties mapped directly to the YAML tokens in `app/globals.css` so every color and spacing rule has a single source.
- **Do** apply `tabular-nums` to every Rupiah currency readout, percentage, and financial table.
- **Do** include clear illustrative-data disclaimers in `{colors.text-subtle}` beneath simulated TCO, trade-in, and claim views.
- **Don't** apply large pill radii (`rounded-full` or `rounded-2xl`) to buttons or cards, because sharp `0px` corners are a core visual signature of Hyundai Indonesia.
- **Don't** introduce decorative gradients, dark-mode neon glows, or colors outside the defined palette. Add a token to the YAML frontmatter first if a new color is required.
- **Don't** load proprietary Hyundai font files copied from `hyundai.com`; use the approved open-source font token.
