# myHyundai Hub

A public Next.js web prototype that lets Indonesian family buyers, fleet evaluators, and Hyundai owners test Hyundai Neira cabin space, calculate five-year regional ownership costs, inspect modular battery health records, and preview standardized warranty and spare parts tracking before visiting a dealer.

## Problem Solved

PT Hyundai Motors Indonesia (HMID) saw profit before tax fall 89.0% between 2023 and 2025 alongside higher dealer service complaints (8.5% one-star Google ratings versus 3.4% for Toyota) and steep used EV depreciation (40% to 57% on the Ioniq 5). Prospective buyers struggle to judge three-row EV cabin practicality, compare five-year regional taxes (including 66% provincial opsen outside Jakarta) against hybrid and petrol rivals, and trust warranty claim consistency or battery replacement costs. myHyundai Hub puts transparent pre-purchase calculators, modular battery diagnostics, and centralized after-sales tracking in one accessible web experience built for the 28th Indonesia Accounting Fair (IAF) Business Case Competition.

## Key Features

Planned MVP capabilities (repository currently contains project documentation before application scaffolding):

- **Neira Cabin and Cargo Simulator:** Fold second-row and third-row seats and add everyday items (stroller, suitcase, water gallon, grocery bags) to check family space fit.
- **5-Year Regional TCO and Tax Calculator:** Compare Hyundai Neira EV against petrol and hybrid rivals across six Indonesian cities with provincial PKB, BBNKB, 66% opsen, energy cost, HCFI installment preview, and a Fleet/B2G TCO per kilometer mode.
- **Trade-In Estimator and Bluelink Battery Health Passport:** Generate an indicative multi-brand trade-in range and inspect a sample 24/32-module battery health certificate comparing modular replacement (Rp15 million to Rp40 million per module) against full battery pack replacement (Rp300 million to Rp400 million).
- **After-Sales Trust Hub:** Preview centralized warranty claim tracking (three business day SLA and HQ appeal flow), searchable 24-hour genuine parts availability (500 priority SKUs), and Neira delivery plus home wall-charger tracking.

## Screenshot or Demo

Live production demo (Vercel): **https://myhyundai-hub.vercel.app**

- Overview & Model Showcase: `/`
- 3D Cabin, Family Occupants & Driver/Passenger POV Simulator: `/cabin`
- 3D Powertrain & EV/Hybrid/ICE Energy-Flow Simulator: `/powertrain`
- 5-Year Regional TCO, 66% Opsen Tax & HCFI Calculator: `/tco`
- Authorized Dealers, Official Warranty & 5-Year Service Guide: `/dealers`
- Trade-In Estimator & Bluelink Battery Health Passport: `/resale`
- After-Sales Trust Hub (Warranty SLA, 24-Hour Parts, Order Tracker): `/service`

## Tech Stack and Rationale

- **Next.js (App Router), React, TypeScript, and Tailwind CSS:** Chosen for the MVP to deliver all four interactive simulator modules, clean typography and design tokens modeled on Hyundai Indonesia (`hyundai.com/id/id`), and zero-latency client-side calculations in a single codebase.
- **Three.js, React Three Fiber, and Blender:** The three simulator vehicles are original Blender models built to published dimensions and served as GLB files from `public/models/`.
- **Vercel:** Chosen for straightforward deployment of preview and production URLs suitable for QR codes in the competition paper and live demonstrations.
- **Supabase (Optional Phase 2, awaiting owner confirmation):** Reserved for persisting optional demo warranty tickets or quote submissions without building a custom database.
- **FastAPI (Deferred Post-MVP):** Omitted from Phase 1 because all MVP TCO, tax, and trade-in formulas are deterministic and run directly in TypeScript without extra server latency or hosting complexity.

## Installation and Setup

Run locally in `/home/rian/Projects/myhyundai-hub` with Node.js 20+ and `npm`:

```bash
npm install
npm run verify:calc
npm run dev
```

Open `http://localhost:3000` to explore the selective Hyundai Indonesia landing overview (`/`), 3D Cabin and Cargo Simulator (`/cabin`), 5-Year Regional TCO and Tax Calculator (`/tco`), Trade-In Estimator and Bluelink Battery Health Passport (`/resale`), and After-Sales Trust Hub (`/service`).

To verify production readiness before deploying to Vercel:

```bash
npm run typecheck && npm run verify:calc && npm run verify:models && npm run build
```

### Rebuilding the 3D vehicles

This is only needed after changing a file in `blender/`. It requires Blender 5.3 and takes about one minute per car:

```bash
blender --background --python blender/build_vehicles.py -- all --export
npm run verify:models
```

The command overwrites `blender/<vehicle>.blend` and `public/models/<vehicle>.glb`. To keep a manual edit made in Blender, change the Python source instead or save the `.blend` under another name. Add `--render <folder>` for preview images.
