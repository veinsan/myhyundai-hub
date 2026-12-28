# PRD: myHyundai Hub

- **Status:** Draft
- **Author:** Rian
- **Last updated:** 2026-12-28

## 1. Problem Statement

PT Hyundai Motors Indonesia (HMID) lost 89.0% of its profit before tax between 2023 and 2025 (from Rp999 billion to Rp110 billion) as annual unit sales fell from 35,700 to 19,600. Public dealer ratings across 30 Jabodetabek outlets show 8.5% one-star reviews for Hyundai compared with 3.4% for Toyota. In 23 documented cases where Indonesian car shoppers dropped or regretted Hyundai, 22 cited after-sales service inconsistency, warranty claim rejections that differed across dealers, and spare part wait times.

Prospective family buyers considering the Hyundai Neira electric SUV (Rp388 million to Rp453 million OTR Jakarta) also hesitate over three ownership questions before visiting a dealer: whether the three-row cabin fits daily family cargo, whether total five-year costs including regional vehicle taxes beat hybrid or petrol rivals, and whether EV battery degradation will depress resale value (used Hyundai Ioniq 5 resale values dropped 40% to 57%). Existing HMID web pages list specifications and quote forms, but do not let buyers test cabin space, compare city-level five-year ownership costs, preview standardized warranty claim tracking, or inspect modular battery health records before purchasing.

## 2. Goals

Provide a public, no-login web prototype that extends the existing myHyundai web and mobile experience across the full vehicle ownership cycle: pre-purchase evaluation, order tracking, standardized after-sales service, and certified resale.

- Enable prospective family and fleet buyers to evaluate Neira cabin fit and five-year city-specific ownership costs in under three minutes without logging in.
- Demonstrate HMID's standardized national warranty workflow (three business day SLA, written decision reasons, and HQ appeal flow) and expanded 24-hour genuine parts availability (500 priority SKUs).
- Illustrate how Hyundai Bluelink telemetry powers a modular Battery and Service Health Passport to support Hyundai Promise resale value and capped Resale Value Guarantee (RVG) governance.
- Support the 28th Indonesia Accounting Fair (IAF) Business Case Competition preliminary paper (submission deadline 4 January 2027) with clean UI captures and a live demo URL.
- Target adoption benchmarks for the proposed HMID rollout (illustrative competition targets, not official HMID commitments): 30% of Neira orders initiated through the platform by end of 2028, 80% active owner account usage, and 90% of warranty claims answered within three business days.

## 3. Target Users

- **Prospective Indonesian family buyers:** One-car households in Jakarta, Bandung (West Java), Surabaya (East Java), Yogyakarta, Semarang (Central Java), and Makassar (South Sulawesi) comparing Neira EV against petrol and hybrid MPVs or SUVs in the Rp240 million to Rp480 million range.
- **B2B fleet and B2G procurement evaluators:** Corporate fleet managers, airport or shuttle operators, and government procurement teams evaluating total cost of ownership (TCO) per kilometer and TKDN compliance (claimed 80% TKDN plus 15% BMP for Neira under Perpres 46/2025).
- **Existing Hyundai owners:** Particularly the 67,600 owners from 2022 to 2023 approaching the end of their three to four year warranty period who need claim transparency, parts availability checks, and trade-in estimates.
- **Competition judges and evaluators:** Accounting, finance, and automotive industry judges reviewing the live prototype via QR code or presentation demo.
- **Project owner and team:** Rian (prototype owner) alongside teammates Nagita and Taufiq.
- **Coding agent and developer:** The developer or AI coding agent building the application from this PRD and `ARCHITECTURE.md`.

## 4. User Stories

### Pre-Purchase: Cabin and Cargo Simulator

- As a family buyer, I want to toggle the second-row and third-row seats of the Hyundai Neira and add everyday family items so that I can verify whether the cabin fits my family and luggage before visiting a dealer.
  - **Acceptance criteria:** Users can switch seat folding states (all rows up, third row folded, second and third rows folded) and add or remove at least four everyday items (stroller, water gallon, medium suitcase, grocery bags). The visual layout and remaining cargo capacity indicator update immediately when selections change.

### Pre-Purchase: 5-Year Regional TCO and Tax Calculator

- As a prospective buyer, I want to select my city, daily driving distance, and comparison models so that I can compare five-year total ownership costs across Neira EV, petrol, and hybrid alternatives.
  - **Acceptance criteria:** Selecting a city applies that province's PKB, BBNKB, and 66% regional opsen rules (with zero PKB and BBNKB applied for EVs in Jakarta and Central Java, and standard regional taxes applied to petrol and hybrid vehicles). Changing city, annual mileage, or compared models recalculates purchase price, five-year tax, energy cost (electricity vs fuel), routine maintenance, estimated Hyundai Capital Finance Indonesia (HCFI) monthly installment, and five-year total cost immediately.

- As a B2B fleet or B2G evaluator, I want to switch the calculator to Fleet mode and enter fleet size and daily kilometers so that I can inspect cost per kilometer and payback comparison.
  - **Acceptance criteria:** Fleet mode accepts fleet size (1 to 100 units) and daily distance per unit, displays TCO per kilometer for Neira EV vs a hybrid or petrol baseline, and shows whether government procurement price preference (up to 25% under Perpres 46/2025 for TKDN-compliant EVs on tenders above Rp1 billion) applies as an informational note.

### Pre-Purchase and Resale: Trade-In Estimator and Bluelink Battery Health Passport

- As an existing car owner, I want to enter my current vehicle brand, model, year, and mileage so that I can see an indicative trade-in value range toward a Hyundai Neira.
  - **Acceptance criteria:** Submitting vehicle details returns a formatted Rupiah price range with an explicit notice stating that the figure is an indicative estimate subject to physical dealer inspection.

- As a second-hand EV shopper or current owner, I want to view a sample Bluelink Battery and Service Health Passport so that I can verify modular battery health and service history.
  - **Acceptance criteria:** The passport view displays an overall battery State of Health (SoH) percentage, a per-module health grid (24 or 32 modules), verified odometer and official service logs, a sample QR verification badge, and a cost comparison showing modular battery replacement (Rp15 million to Rp40 million per module) versus full battery pack replacement (Rp300 million to Rp400 million).

### After-Sales: Order Tracker, Warranty Claim Tracker, and 24-Hour Parts Checker

- As a Neira buyer or current Hyundai owner, I want to inspect an interactive preview of the Order Tracker, Warranty Claim Tracker, and 24-Hour Genuine Parts Checker so that I can see how HMID enforces transparent timelines and uniform warranty decisions.
  - **Acceptance criteria:** Users can view a sample Neira order queue with estimated delivery date and home wall-charger installation status; search or filter sample priority parts from the expanded 500-SKU 24-hour guarantee list with stock status and indicative price; and inspect a warranty claim ticket showing claim ID, three business day SLA countdown, decision reason, and an HQ appeal trigger when a dealer rejects a claim.

## 5. Functional Requirements

- **Public access without login:** All four core modules are accessible directly from the landing navigation with no authentication wall.
- **Module 1 (Cabin and Cargo Simulator):** Interactive Neira 7-seat configuration viewer with seat-fold toggles, selectable cargo items, passenger count display, and cargo space fit feedback.
- **Module 2 (5-Year Regional TCO Calculator):** City selector covering at least six Indonesian cities (Jakarta, Bandung, Surabaya, Yogyakarta, Semarang, Makassar), vehicle comparison selector (Hyundai Neira EV, Hyundai Stargazer Cartenz ICE, Toyota Veloz Hybrid, Toyota Innova Zenix Hybrid), annual mileage slider, HCFI installment preview, five-year cost breakdown chart, and a Retail vs Fleet/B2G mode toggle.
- **Module 3 (Trade-In Estimator and Bluelink Battery Passport):** Multi-brand trade-in form returning an indicative value range, paired with an interactive Bluelink Battery and Service Health Passport view displaying per-module SoH, verified service history, and capped RVG terms summary.
- **Module 4 (After-Sales Trust Hub):** Interactive preview combining three sub-views: Warranty Claim Tracker (showing centralized national rules, 3-day SLA, and HQ appeal flow), 24-Hour Genuine Parts Checker (searchable sample catalog highlighting Parts Center Cikarang stock and 24-hour guarantee coverage), and Neira Order and Wall-Charger Tracker.
- **Transparent data disclaimers:** Every financial estimate, TCO simulation, trade-in range, and mock owner record displays a clear notice distinguishing verified public/regulatory figures from illustrative prototype assumptions.
- **Language support:** Primary interface in English to match the English-language IAF preliminary paper and screenshots. Pending: the owner confirms whether an Indonesian language toggle (`id` / `en`) is required for MVP or deferred to post-submission.

## 6. Non-Functional Requirements

- **Performance:** Initial page load completes in under 2 seconds on a standard desktop or mobile connection, and client-side simulator recalculations update in under 100 ms with zero full-page reloads.
- **Responsive layout:** Every module renders cleanly at mobile width (375 px), tablet width (768 px), and desktop width (1280 px to 1440 px) with no horizontal overflow.
- **Privacy and compliance:** The MVP collects no personally identifiable information (name, phone number, email, or NIK) by default, aligning with UU Nomor 27 Tahun 2022 (Personal Data Protection Law). Any optional form submission added later requires explicit consent notice.
- **Data integrity:** All displayed vehicle prices, regional tax rates (PKB, BBNKB, 66% opsen), and HMID figures must trace to verified competition datasets without invented statistics.
- **Accessibility:** Interactive controls have visible focus states, sufficient color contrast (WCAG AA minimum 4.5:1 for normal text), and keyboard navigation across tabs and forms.

## 7. Scope

- **In scope (MVP for 4 January 2027 submission):**
  - Landing overview structured around Hyundai Indonesia's visual identity (`hyundai.com/id/id`) and the four-stage ownership journey, featuring a selective 4-model showcase and live 3D vehicle preview.
  - Module 1: Interactive 3D Cabin and Cargo Simulator (Three.js / React Three Fiber with original, to-scale Blender models for curated Hyundai Indonesia vehicles: Hyundai NEIRA EV, Hyundai IONIQ 5, and Hyundai STARGAZER Cartenz).
  - Module 2: 5-Year Regional TCO and Tax Calculator (Retail and Fleet/B2G modes) with interactive charts.
  - Module 3: Indicative Trade-In Estimator and interactive Bluelink Battery and Service Health Passport preview.
  - Module 4: Interactive After-Sales Trust Hub (Warranty Claim Tracker, searchable 24-Hour Parts Checker sample, and Order Tracker).
  - Deployment to Vercel on a public demo URL ready for paper screenshots and QR codes.
- **Out of scope (Deferred beyond MVP):**
  - User authentication, account registration, or live myHyundai SSO integration.
  - Live API connections to Hyundai Dealer Management Systems (DMS), Parts Center Cikarang ERP, Hyundai Bluelink vehicle telemetry servers, or HCFI credit scoring engines.
  - Real payment processing, binding vehicle booking, or real-time VIN lookup.
  - Python FastAPI backend service and machine learning battery degradation inference (deferred until live telemetry or database workflows are required).
  - Heavy photogrammetry or proprietary OEM CAD asset pipelines (replaced with original Blender models built to published dimensions, exported as lightweight GLB files).
- **Optional (Pending owner confirmation):**
  - Supabase persistence for saving demo warranty claim submissions or anonymous feedback entries.
  - Bilingual English and Indonesian (`en` / `id`) UI toggle.
- **Changes:** 2026-12-28: Upgraded Module 1 from 2D/SVG to an interactive procedural 3D Cabin & Cargo Simulator (Three.js / React Three Fiber) across three curated Hyundai Indonesia models (NEIRA EV, IONIQ 5, STARGAZER Cartenz), paired with a selective Hyundai Indonesia landing refinement. 2026-12-28: Replaced the procedural vehicle geometry with original Blender-built models (`blender/`, exported to `public/models/`).
