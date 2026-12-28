---
name: verify-data-and-ui
description: Use before deploying myHyundai Hub or capturing competition screenshots to verify competition data accuracy, tax formulas, disclaimers, Hyundai design tokens, and responsive build quality.
---

# Verify Data and UI

Run this procedure after completing any simulator module (`M-02` through `M-07`) and before deploying to Vercel (`M-09`) or capturing paper screenshots (`M-08`).

## Inputs

- `PRD.md` (functional acceptance criteria and disclaimer rules)
- `DESIGN.md` (Hyundai Indonesia color palette, `0px` corner rules, and typography tokens)
- `ARCHITECTURE.md` (completion criteria for each `M-*` step)
- Domain data files in `src/data/` and pure calculators in `src/lib/calculators/`

## Procedure

1. **Audit domain numbers against verified competition facts.**
   - Check that Hyundai Neira pricing stays within Rp388 million to Rp453 million OTR Jakarta (illustrative midpoint Rp418 million) and claimed TKDN is explicitly labeled as a company claim (80% TKDN plus 15% BMP), not a verified Kemenperin certificate.
   - Check that no expired 2025 fiscal incentives (10% PPN DTP for EVs or 3% PPnBM DTP for hybrids under PMK 12/2025) are applied as active 2026/2027 tax discounts.
   - Check that regional tax logic applies 66% provincial opsen on PKB and BBNKB outside DKI Jakarta, zero PKB/BBNKB for EVs in Jakarta and Central Java (with a note that 2027 regional exemptions depend on each province), and PPnBM 0% for EVs.
   - Check that modular battery replacement costs (Rp15 million to Rp40 million per module) versus full pack costs (Rp300 million to Rp400 million) and capped RVG terms match `PRD.md`.
2. **Audit required UI disclaimers.**
   - Confirm that TCO comparisons, HCFI monthly installments, trade-in value ranges, and mock Bluelink or claim records display visible notices marking illustrative prototype estimates.
   - Confirm no form requests personally identifiable information (name, phone, email, or NIK) in MVP views.
3. **Audit visual alignment with `DESIGN.md`.**
   - Verify primary buttons use `#002C5F` (`#063162` hover) with `0px` border radius, EV highlights use `#00AAD2`, alternating bands use `#FFFFFF` and `#F6F3F2`, and all currency/percentage columns use `tabular-nums`.
   - Confirm zero off-palette gradients, zero pill buttons (`rounded-full`) on primary CTAs, and zero proprietary Hyundai font files bundled in the repo.
4. **Run build and viewport checks.**
   - Run the project build command configured in `CLAUDE.md` (`npm run build` or `pnpm build` once `M-01` is complete) and confirm zero TypeScript or compilation errors.
   - Inspect all four modules at `375px`, `768px`, and `1280px` widths for overflow, broken tables, or unreadable chart labels.

## Expected Output

Report a concise pass/fail checklist covering:

- Data and tax formula verification (with file paths and any mismatches found).
- Disclaimer and privacy compliance check.
- `DESIGN.md` token and responsive viewport check.
- Build command run and exit status.
