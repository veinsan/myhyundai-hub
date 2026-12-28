# Workflow: myHyundai Hub

Rules governing how coding agents and developers work across sessions in this repository.

## Working Rules

- **Proceed within scope.** Start each session by reading `CLAUDE.md` (or `AGENTS.md`), `WORKFLOW.md`, and `TODO.md`. Work independently on tasks listed in `TODO.md` whose dependencies are complete and whose decisions are confirmed.
- **Ask when a decision matters.** Stop and ask the owner before changing agreed MVP scope in `PRD.md`, enabling optional Phase 2 infrastructure (Supabase or FastAPI), adding paid dependencies, or resolving pending choices (package manager, chart library, Indonesian language toggle, or font substitute).
- **Keep calculations traceable.** Put all numeric inputs in `src/data/` and calculation logic in `src/lib/calculators/`. Never invent prices, expired tax incentives, or unverified HMID promises.
- **Verify completion.** Before marking any task `Done` in `TODO.md`, check its completion criteria in `ARCHITECTURE.md`, its acceptance criteria in `PRD.md`, and the visual/data rules in `DESIGN.md`. Run the production build and `skills/verify-data-and-ui/SKILL.md`, then record the verification result and any remaining blockers in `TODO.md`.
- **Hand off Git commands.** The owner handles all Git staging, commits, and pushes. After completing file changes, summarize the work and provide exact commands in order: `git add -- <changed-files>`, `git diff --cached`, `git commit -m "<message>"`, and `git push origin main`.
- **Keep the project documents current.** Whenever a product, design, data, or technical decision changes, update `PRD.md`, `DESIGN.md`, `ARCHITECTURE.md`, `CLAUDE.md`, `AGENTS.md`, and `TODO.md` in the same session so the repository stays consistent.
