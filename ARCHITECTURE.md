# Architecture: myHyundai Hub

## Technical Stack

The requested candidate stack is Next.js, FastAPI, Vercel, and Supabase. For a seven-day competition prototype where all simulator calculations are deterministic and public access requires no login, only the components that directly deliver MVP value are active in Phase 1.

| Area | Choice | Phase / Status | Rationale |
| --- | --- | --- | --- |
| Frontend and BFF | Next.js (App Router), React, TypeScript (strict), Tailwind CSS | Active (MVP) | Builds all four interactive simulator modules, responsive charts, and lightweight Route Handlers in one codebase with fast iteration. |
| 3D Simulation | Three.js, React Three Fiber (`@react-three/fiber`), `@react-three/drei` | Active (MVP) | Powers the to-scale 3D cabin cutaway, animated seat folding, and physical cargo packing for curated Hyundai Indonesia models. Vehicles are original Blender models served from `public/models/` as texture-free GLB files (about 3.5 MB each, loaded only when selected). |
| Charts and Icons | Recharts and Lucide React | Active (MVP) | Renders 5-year TCO stacked bar charts and clean UI icons. |
| Hosting | Vercel | Active (MVP) | Zero-config deployment for Next.js with instant preview URLs and a stable production URL for QR codes in the competition paper. |
| Database | Supabase (PostgreSQL) | Optional / Phase 2 (awaiting owner confirmation) | Not required for client-side simulators. Enable only if the team wants persistent demo warranty tickets, trade-in leads, or survey responses without managing a custom database. |
| Backend Service | FastAPI (Python) | Deferred (Post-MVP) | Deterministic tax, TCO, installment, and trade-in calculations execute instantly in TypeScript with zero network latency and zero extra hosting overhead. Deferred until production ML battery degradation models or external ERP/DMS integrations are required. |
| Package Manager | npm | Active (MVP) | Used for dependency installation and running Next.js build, typecheck, and calculator verification scripts. |

## System Structure

The MVP runs as a self-contained Next.js App Router web application deployed on Vercel. All domain figures live in typed TypeScript data modules under `src/data/` so calculation logic, UI components, and competition paper numbers stay synchronized from one source of truth.

```text
User Browser (Desktop / Mobile)
  -> Next.js App Router (Vercel)
       |-- Header & 4-Module Navigation Shell
       |-- Module 1: 3D Cabin & Cargo Simulator (Three.js / R3F + Blender-built GLB models + Packing State)
       |-- Module 2: Regional TCO & Tax Calculator (Pure TS Formulas + Charts)
       |-- Module 3: Trade-In Estimator & Bluelink Battery Passport (Rules + QR View)
       |-- Module 4: After-Sales Trust Hub (Claim Tracker, 500-SKU Parts Search, Order Tracker)
       |-- src/data/ (Typed static datasets: vehicles, provincial taxes, parts catalog, mock claims)
       |-- src/lib/calculators/ (Pure unit-testable functions: tco.ts, hcfi.ts, tradeIn.ts, rvg.ts)
       `-- [Optional Phase 2] app/api/* -> Supabase PostgreSQL (Demo claim & lead persistence)
```

### Key Architectural Boundaries

- **Single source of truth for competition data (`src/data/`):** Vehicle OTR prices, provincial PKB/BBNKB/opsen rates (Jakarta, West Java, East Java, Yogyakarta, Central Java, South Sulawesi), electricity vs fuel unit prices, sample 500-SKU parts categories, and mock Bluelink battery module arrays live in typed `.ts` files with inline source citations.
- **Pure calculation layer (`src/lib/calculators/`):** All tax, five-year TCO, Fleet TCO per km, HCFI installment, and trade-in estimation formulas are pure functions separated from React components so they can be verified against spreadsheet calculations.
- **No external API dependency for demo reliability:** Because the app may be opened by judges via QR code or demonstrated live on venue Wi-Fi, all four MVP modules must work completely offline/client-side after initial page load.
- **3D vehicle pipeline (`blender/` to `public/models/`):** `blender/build_vehicles.py` models each car in Blender from the measured profiles in `neira.py`, `ioniq5.py`, and `stargazer.py`, saves an editable `.blend`, and exports a quantized GLB. `HyundaiVehicle3D.tsx` loads that file through `cabin3D.modelUrl` and animates it by node name (`tailgate`, `row2_back`, `row2_base`, `row3_back`, `row3_base`) and material name (`paint`). Models carry no textures and need no Draco or Meshopt decoder, because the site CSP blocks `blob:` fetches and the demo must not depend on a CDN. `npm run verify:models` checks dimensions, node names, and file size.
- **Optional Supabase boundary (`src/lib/supabase.ts`):** If the owner approves optional persistence for demo claim submissions or quote requests, database access goes exclusively through Next.js Route Handlers (`src/app/api/`) using server-side environment variables.

## Implementation Plan

Steps are ordered by dependency so a working, deployable prototype is reachable early and each module can be verified independently.

| ID | Step | Depends on | Completion criteria |
| --- | --- | --- | --- |
| M-01 | Initialize Next.js (TypeScript, Tailwind CSS) project, configure Hyundai design tokens from `DESIGN.md` in `app/globals.css`, and build the shared header, footer, and 4-module navigation shell. | None | `npm run build` (or chosen package manager) passes with zero TypeScript errors; desktop (1280 px) and mobile (375 px) layouts show the Hyundai Blue (`#002C5F`), warm sand (`#F6F3F2`), and `0px` button styling cleanly. |
| M-02 | Create typed domain datasets in `src/data/` (vehicles, provincial PKB/BBNKB/opsen rates, sample 24-hour parts catalog, mock orders, mock claims, and Bluelink battery modules) and pure calculation functions in `src/lib/calculators/`. | M-01 | All formulas match verified competition figures (for example, Jakarta EV first-year regional tax saving of roughly Rp58 million on Rp400 million NJKB, and 66% opsen applied outside Jakarta) with unit checks or a verification script passing. |
| M-03 | Build Module 1: Hyundai Neira Cabin and Cargo Simulator with interactive 2D/SVG seat folding (rows 2 and 3) and cargo item toggles (stroller, suitcase, water gallon, grocery bags). | M-01, M-02 | Users can switch all three seat configurations and toggle cargo items; visual cabin state and capacity fit indicator update immediately on desktop and mobile. |
| M-04 | Build Module 2: 5-Year Regional TCO and Tax Calculator supporting Retail and Fleet/B2G modes across six Indonesian cities, with comparison chart and HCFI installment preview. | M-01, M-02 | Changing city, annual distance, vehicle pair, or Retail/Fleet mode updates tax breakdown, energy cost, five-year TCO, cost per km, and chart bars in under 100 ms with explicit disclaimers visible. |
| M-05 | Build Module 3: Multi-brand Trade-In Estimator and interactive Bluelink Battery and Service Health Passport (24/32-module SoH grid, service log, QR badge, modular vs full-pack cost comparison, and capped RVG summary). | M-01, M-02 | Trade-in form returns an indicative Rupiah range with an inspection disclaimer; Battery Passport renders clickable module diagnostics and clear modular replacement pricing. |
| M-06 | Build Module 4: After-Sales Trust Hub containing the Warranty Claim Tracker (3-day SLA, written reason, HQ appeal flow), searchable 24-Hour Genuine Parts Checker (500-SKU preview), and Neira Order and Wall-Charger Tracker. | M-01, M-02 | Users can search and filter parts by category, inspect sample claim stages including an HQ escalation state, and view sample Neira delivery and charger milestones. |
| M-07 | Build the landing overview page connecting the four ownership stages (Pre-Purchase, Order, Maintenance, Resale) with direct links into each module and responsive polish across 375 px, 768 px, and 1280 px viewports. | M-03, M-04, M-05, M-06 | All four modules are reachable in one click from the home page, zero horizontal scroll occurs across tested breakpoints, and contrast checks pass. |
| M-08 | Run data accuracy check, production build check, and capture clean screenshots of all four modules for the IAF preliminary paper and appendix. | M-07 | `verify-data-and-ui` checklist passes, production build succeeds with zero errors, and high-resolution screenshots are saved for paper insertion. |
| M-09 | Deploy to Vercel and verify the live public URL and QR code flow on desktop and mobile devices. | M-08 | Live Vercel URL loads in under 2 seconds, every interactive tab works in production, and no console errors appear. |
| M-10 | (Optional, pending owner confirmation) Add Supabase persistence for interactive demo warranty ticket or quote submissions via Next.js Route Handlers. | M-09 | A submitted demo ticket persists in Supabase and reloads cleanly without exposing service keys to the browser. |
