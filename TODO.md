# Project Tasks

| ID | Task | Status | Next step or verification |
| --- | --- | --- | --- |
| D-01 | Set up core project documentation (`PRD.md`, `DESIGN.md`, `ARCHITECTURE.md`, `CLAUDE.md`, `AGENTS.md`, `WORKFLOW.md`, `TODO.md`, `README.md`, and `skills/verify-data-and-ui/SKILL.md`) | Done | Updated 2026-12-28 to reflect 3D simulator stack (`Three.js` / R3F), `npm`, and MVP completion. |
| M-01 | Initialize Next.js (TypeScript, Tailwind CSS) app, Hyundai design tokens, and shared 4-module navigation shell | Done | Verified via `npm run typecheck` and `npm run build` with Hyundai tokens (`#002C5F`, `#00AAD2`, `#F6F3F2`, `0px` corners). |
| M-02 | Build typed competition datasets (`src/data/`) and pure TCO, tax, HCFI, and trade-in calculators (`src/lib/calculators/`) | Done | Verified via `npm run verify:calc`: Jakarta EV Year-1 tax saving = Rp58,000,000 on Rp400M NJKB, Bandung 66% opsen = 1.859% PKB, Fleet B2G and trade-in checks passing. |
| M-03 | Implement Module 1: 3D Cabin and Cargo Simulator (`Three.js` / R3F) for Hyundai NEIRA EV, IONIQ 5, and STARGAZER Cartenz | Done | Verified animated seat folding, X-Ray cutaway, tailgate, camera presets, and physical millimeter-scaled cargo packing with overflow detection. Vehicles rebuilt as Blender models on 2026-12-28; `npm run verify:models` passes for length, width, height, and wheelbase within 20 mm. |
| M-04 | Implement Module 2: 5-Year Regional TCO and Tax Calculator (Retail and Fleet/B2G modes) | Done | Verified 6 Indonesian cities, 66% regional opsen, Recharts stacked bar breakdown, HCFI installments, and Perpres 46/2025 B2G note. |
| M-05 | Implement Module 3: Trade-In Estimator and Bluelink Battery and Service Health Passport | Done | Verified zero-PII trade-in estimator, clickable 24/32-module SoH grid, QR verification badge, modular vs full-pack pricing, and capped RVG rules. |
| M-06 | Implement Module 4: After-Sales Trust Hub (Warranty Claim Tracker, 24-Hour Parts Checker, Order Tracker) | Done | Verified 3-day SLA tracking, live HQ appeal escalation flow, searchable 500-SKU parts sample, and NEIRA wall-charger delivery timeline. |
| M-07 | Build selective Hyundai Indonesia landing overview and responsive polish | Done | Verified curated 4-model showcase, live 3D studio hero preview, 4-module navigation, and anti-slop / Impeccable audit compliance. |
| M-08 | Run `verify-data-and-ui` audit, production build check, and capture paper screenshots | In Progress | Build, calculator checks, anti-slop checks, and Impeccable detector passed; browser screenshots for IAF paper ready to capture from `npm run dev` or live Vercel URL. |
| M-09 | Deploy prototype to Vercel and verify live URL and QR code | Done | Live production URL verified at `https://myhyundai-hub.vercel.app` (all routes and Blender GLBs returning HTTP 200). |
| M-10 | Optional: Connect Supabase persistence for demo claim/lead submissions | Pending | Deferred unless owner confirms persistence is needed post-MVP. |
