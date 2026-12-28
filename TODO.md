# Project Tasks

| ID | Task | Status | Next step or verification |
| --- | --- | --- | --- |
| D-01 | Set up core project documentation (`PRD.md`, `DESIGN.md`, `ARCHITECTURE.md`, `CLAUDE.md`, `AGENTS.md`, `WORKFLOW.md`, `TODO.md`, `README.md`, and `skills/verify-data-and-ui/SKILL.md`) | Done | Verify all documents against `writing-style.md` rules and confirm open decisions with the owner. |
| M-01 | Initialize Next.js (TypeScript, Tailwind CSS) app, Hyundai design tokens, and shared 4-module navigation shell | Pending | Confirm package manager (`pnpm` or `npm`) and font choice (`Plus Jakarta Sans`) before scaffolding. |
| M-02 | Build typed competition datasets (`src/data/`) and pure TCO, tax, HCFI, and trade-in calculators (`src/lib/calculators/`) | Pending | Depends on M-01. Verify Jakarta EV tax savings and 66% regional opsen outputs against team calculations. |
| M-03 | Implement Module 1: Hyundai Neira Cabin and Cargo Simulator | Pending | Depends on M-01, M-02. Verify seat folding states and cargo fit indicators on desktop and mobile. |
| M-04 | Implement Module 2: 5-Year Regional TCO and Tax Calculator (Retail and Fleet/B2G modes) | Pending | Depends on M-01, M-02. Verify recalculation across six cities and chart readability. |
| M-05 | Implement Module 3: Trade-In Estimator and Bluelink Battery and Service Health Passport | Pending | Depends on M-01, M-02. Verify indicative disclaimer, per-module SoH grid, and modular vs full-pack pricing. |
| M-06 | Implement Module 4: After-Sales Trust Hub (Warranty Claim Tracker, 24-Hour Parts Checker, Order Tracker) | Pending | Depends on M-01, M-02. Verify parts search, 3-day SLA display, and HQ appeal state. |
| M-07 | Build landing overview and run responsive polish (375 px, 768 px, 1280 px) | Pending | Depends on M-03 to M-06. Confirm zero horizontal overflow and WCAG AA text contrast. |
| M-08 | Run `verify-data-and-ui` audit, production build check, and capture paper screenshots | Pending | Depends on M-07. Confirm zero TypeScript/build errors and verify all figures against source tables. |
| M-09 | Deploy prototype to Vercel and verify live URL and QR code | Pending | Depends on M-08. Test live production link on mobile and desktop browsers. |
| M-10 | Optional: Connect Supabase persistence for demo claim/lead submissions | Pending | Blocked until owner confirms whether persistence is needed for MVP or deferred to post-submission. |
