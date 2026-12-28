# AGENTS.md: myHyundai Hub

Shared instructions for coding agents working in `/home/rian/Projects/myhyundai-hub`. Keep these rules consistent with `CLAUDE.md`, `PRD.md`, `DESIGN.md`, `ARCHITECTURE.md`, `WORKFLOW.md`, and `TODO.md`.

## Project Overview

myHyundai Hub is a public, no-login Next.js web prototype extending the myHyundai ownership journey for PT Hyundai Motors Indonesia (HMID) in support of the 28th Indonesia Accounting Fair (IAF) Business Case Competition. It covers four modules: Neira Cabin and Cargo Simulator, 5-Year Regional TCO and Tax Calculator (Retail and Fleet/B2G), Trade-In Estimator and Bluelink Battery Health Passport, and After-Sales Trust Hub (Warranty Claim Tracker, 24-Hour Parts Checker, and Order Tracker).

## Startup Checklist

1. Read `WORKFLOW.md` and `TODO.md` to confirm current status and open decisions.
2. Read `PRD.md` for feature scope and acceptance criteria.
3. Read `DESIGN.md` before building or editing any UI component.
4. Read `ARCHITECTURE.md` before changing the stack, folder layout, or implementation order.

## Stack and Boundaries

- **Active MVP stack:** Next.js (App Router), React, TypeScript (strict mode), Tailwind CSS, hosted on Vercel.
- **Optional Phase 2:** Supabase PostgreSQL only if the owner confirms persistent demo submissions are needed.
- **Deferred post-MVP:** FastAPI backend and live DMS/ERP/Bluelink API integrations.
- **Data source boundary:** Place all vehicle specs, regional tax rates (PKB, BBNKB, 66% opsen), parts samples, and mock records in `src/data/`, and pure calculation formulas in `src/lib/calculators/`.
- **Design boundary:** Follow the Hyundai Indonesia visual tokens in `DESIGN.md` (`#002C5F` primary blue, `#00AAD2` EV cyan, `#FFFFFF` and `#F6F3F2` surfaces, `#1C1B1B` footer, sharp `0px` corners on buttons and cards, `tabular-nums` on financial figures).
- **Fact integrity:** Never invent pricing, unconfirmed 2026/2027 tax incentives, or official HMID commitments. Label illustrative estimates clearly in the UI.
- **Privacy:** Collect no personally identifiable information in MVP forms.

## Verification and Git Handoff

- Before marking a task `Done` in `TODO.md`, verify completion criteria from `ARCHITECTURE.md` and run `skills/verify-data-and-ui/SKILL.md`.
- Never run `git add`, `git commit`, or `git push` on behalf of the user. Provide the exact `git add -- <files>`, `git diff --cached`, `git commit -m "<message>"`, and `git push origin main` commands at handoff.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
