# CLAUDE.md: myHyundai Hub

A Next.js web prototype that extends the myHyundai ownership experience for PT Hyundai Motors Indonesia (HMID), built for the 28th Indonesia Accounting Fair (IAF) Business Case Competition. It lets prospective family buyers, fleet evaluators, and Hyundai owners test Hyundai Neira cabin space, calculate five-year regional ownership costs, preview indicative trade-in and Bluelink Battery Health Passports, and inspect transparent warranty claim, 24-hour parts, and order tracking flows.

## Tech Stack

| Tool | Version or role |
| --- | --- |
| Next.js | 16.5.3 (App Router) |
| React | 19.3.1 |
| TypeScript | Strict mode |
| Tailwind CSS | v4 utility styling mapped to `DESIGN.md` tokens |
| Three.js / R3F / Drei | Interactive 3D Cabin & Cargo Simulator (`@react-three/fiber` v9, `@react-three/drei` v10) |
| Blender 5.3 | Source of the three simulator vehicles (`blender/` scripts export GLB files to `public/models/`) |
| Recharts & Lucide React | 5-year TCO stacked bar charts and UI icons |
| Vercel | Production and preview hosting |
| Supabase | Optional Phase 2 PostgreSQL persistence (deferred unless owner confirms) |
| FastAPI | Deferred post-MVP (not used in Phase 1) |
| Package manager | `npm` |

## Design System

Visual rules and design tokens are defined in `DESIGN.md` and derived from Hyundai Indonesia (`https://www.hyundai.com/id/id`).

- Primary brand blue is `#002C5F` (`#063162` on hover), EV accent cyan is `#00AAD2`, default surface is `#FFFFFF`, warm alternating band is `#F6F3F2`, and dark footer surface is `#1C1B1B`.
- Buttons, tabs, and main cards use sharp `0px` corners (`rounded.none`) matching Hyundai Indonesia's rectangular UI components.
- Proposed web font substitute for proprietary Hyundai typefaces is `Plus Jakarta Sans` via `next/font/google` (awaiting owner confirmation).
- When `M-01` initializes the app, define CSS custom properties in `src/app/globals.css` and keep them synchronized with `DESIGN.md`. When adding a color or component variant, update `DESIGN.md` first, then update `src/app/globals.css`.

## Project Structure

Planned directory layout for `M-01` onward (repository currently contains documentation only):

```text
src/
  app/
    layout.tsx          # Root layout, font loading, shared header and footer
    page.tsx            # Ownership journey overview linking all four modules
    globals.css         # CSS variables mapped to DESIGN.md tokens
    cabin/page.tsx      # Module 1: Neira Cabin and Cargo Simulator
    tco/page.tsx        # Module 2: 5-Year Regional TCO and Tax Calculator
    resale/page.tsx     # Module 3: Trade-In Estimator and Bluelink Battery Passport
    service/page.tsx    # Module 4: Warranty Claim, 24-Hour Parts, and Order Tracker
    api/                # Optional Phase 2 Route Handlers (only if Supabase is enabled)
  components/
    layout/             # Shared navigation bar, footer, disclaimer banner
    ui/                 # Sharp-cornered buttons, cards, tabs, badges, tables
    modules/            # Feature-specific components per module
  data/                 # Typed static datasets (vehicles, regional taxes, parts, claims, battery modules)
  lib/
    calculators/        # Pure functions for TCO, provincial taxes, HCFI installments, and trade-in ranges
    format.ts           # Rupiah and percentage formatters (tabular-nums friendly)
blender/                # Vehicle model source: build_vehicles.py, one profile per car, editable .blend files
public/models/          # Generated GLB files, never edited by hand
skills/
  verify-data-and-ui/   # Project-local verification skill
```

## Code Conventions

- Use TypeScript strict mode and avoid `any`.
- Write functional React components with explicit prop interfaces.
- Keep domain numbers in `src/data/` and calculation formulas in `src/lib/calculators/` as pure functions; never hardcode tax rates or vehicle prices inside JSX.
- Use the `@/` import alias mapped to `src/`.
- Apply `tabular-nums` to all Rupiah figures, percentages, and comparison table columns.
- Display explicit disclaimers on every simulated calculation, indicative trade-in range, and mock owner record.
- Change 3D vehicles in `blender/*.py`, re-export, then run `npm run verify:models`. Keep node names (`tailgate`, `row2_back`, ...) and the `paint` material name, because `HyundaiVehicle3D.tsx` relies on them.
- Ask the owner before writing code when a requirement, assumption, or scope boundary is ambiguous.

## Features

All application features are planned and tracked in `TODO.md` (`M-01` through `M-10`). Documentation setup is complete:

- [x] Core project documentation (`PRD.md`, `DESIGN.md`, `ARCHITECTURE.md`, `CLAUDE.md`, `AGENTS.md`, `WORKFLOW.md`, `TODO.md`, `README.md`, and `skills/verify-data-and-ui/SKILL.md`).
- [x] Selective Hyundai Indonesia landing refinement (`/`).
- [x] Module 1: Interactive 3D Cabin and Cargo Simulator for NEIRA EV, IONIQ 5, and STARGAZER Cartenz (`/cabin`, `M-03`).
- [x] Module 2: 5-Year Regional TCO and Tax Calculator for Retail and Fleet/B2G modes (`/tco`, `M-04`).
- [x] Module 3: Trade-In Estimator and Bluelink Battery and Service Health Passport (`/resale`, `M-05`).
- [x] Module 4: After-Sales Trust Hub with Warranty Claim Tracker, 24-Hour Parts Checker, and Order Tracker (`/service`, `M-06`).
- [ ] Vercel deployment with public demo URL (`M-09`).

## Do Not

- Do not invent vehicle prices, tax exemptions, or unverified 2026/2027 government incentives (do not assume PPN DTP EV or PPnBM DTP hybrid incentives from 2025 remain active without an official PMK).
- Do not copy proprietary Hyundai font binaries or copyrighted marketing assets from `hyundai.com`.
- Do not add user authentication, FastAPI services, or external API dependencies required for MVP pages to load.
- Do not collect personal data (name, phone number, email, NIK) in MVP forms.
- Do not commit `.env.local` or any real credentials. If Supabase is enabled in Phase 2, keep `SUPABASE_SERVICE_ROLE_KEY` server-side only inside Route Handlers.
- Do not use large rounded pill buttons (`rounded-full`) or off-palette gradients that conflict with `DESIGN.md`.

## Testing and Build

The repository currently holds documentation only, so no application build or test scripts exist yet. Once `M-01` initializes Next.js:

- Run the configured package manager build command (`npm run build` or `pnpm build`) and verify zero TypeScript and Next.js build errors.
- Run calculator verification checks on `src/lib/calculators/` to confirm regional tax and TCO outputs match the source data.
- Verify all four modules manually in a browser at `375px`, `768px`, and `1280px` viewports, and run the `skills/verify-data-and-ui/SKILL.md` checklist before deploying.

## Git Rules

The user handles staging, commits, and pushes. After finishing changes, summarize the result and provide the Git commands in this order, matching the changed files and repository (`origin` at `https://github.com/veinsan/myhyundai-hub.git`, branch `main`):

1. `git add -- <changed-file-path>` to stage files related to the task.
2. `git diff --cached` to review staged changes.
3. `git commit -m "<commit-message>"` with a message explaining what changed and why.
4. `git push origin main` to push the verified commit.
