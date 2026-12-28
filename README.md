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

A screenshot and live Vercel demo URL are not yet available. They will be added after implementation tasks `M-08` and `M-09` in `TODO.md` are complete.

## Tech Stack and Rationale

- **Next.js (App Router), React, TypeScript, and Tailwind CSS:** Chosen for the MVP to deliver all four interactive simulator modules, clean typography and design tokens modeled on Hyundai Indonesia (`hyundai.com/id/id`), and zero-latency client-side calculations in a single codebase.
- **Vercel:** Chosen for straightforward deployment of preview and production URLs suitable for QR codes in the competition paper and live demonstrations.
- **Supabase (Optional Phase 2, awaiting owner confirmation):** Reserved for persisting optional demo warranty tickets or quote submissions without building a custom database.
- **FastAPI (Deferred Post-MVP):** Omitted from Phase 1 because all MVP TCO, tax, and trade-in formulas are deterministic and run directly in TypeScript without extra server latency or hosting complexity.

## Installation and Setup

Application source code has not been scaffolded yet. Setup commands will be added once task `M-01` initializes the Next.js project in `/home/rian/Projects/myhyundai-hub`.

1. Confirm pending stack choices (`pnpm` or `npm`, chart library, and optional Supabase persistence) listed in `ARCHITECTURE.md` and `TODO.md`.
2. Initialize the Next.js application in `/home/rian/Projects/myhyundai-hub` following `ARCHITECTURE.md` and `DESIGN.md`.
3. Install dependencies, run the local development server on `http://localhost:3000`, and verify the production build before deploying to Vercel.
