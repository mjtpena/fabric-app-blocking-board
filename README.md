# Blocking Board

Enter your blocked swatch and target measurements; get stitch counts rounded to the motif repeat, even increase and decrease schedules, an ease classification, and a predicted fit compared against what you actually measure on a true-scale blocking mat.

![Screenshot](apps/blocking-board/docs/screenshot.png)


## This repository

```text
apps/blocking-board/   the app: React + Vite frontend, Rayfin data model (rayfin/), tests, demo walkthrough
shared/         shared package (@x10/shared): data store, sign-in runtime, UI kit, charts
tools/          deploy, seed, SQL and secrets-check scripts
```

Quick start (no Fabric tenant needed, runs in demo mode with sample data):

```bash
npm install
npm run dev
```

## The problem

Members resize sweater patterns by hand. Cast-on counts do not divide cleanly by the motif repeat, sleeve increases bunch up unevenly, and finished garments end up eight centimetres wider than planned because the swatch was measured dry before washing.

Blocking Board enforces five deterministic fit rules:
1. **Stitch counts** always use **blocked** gauge rounded to the motif repeat.
2. **Even shaping** (`spreadChanges(k, r)`) distributes `k` changes over `r` rows with gaps of `floor(r/k)` and `floor(r/k) + 1` summing to `r`.
3. **Ease bands** classify `targetChest - bust` into negative (`< 0`), close (`0–5`), classic (`5–10`), loose (`10–20`), and oversized (`≥ 20` cm).
4. **Predicted fit** flags deviations above ±2 cm (amber) and ±4 cm (red), replacing predictions with actual blocking records once logged.
5. **Tech check** requires a washed swatch at least 10 cm wide, a resolvable sleeve schedule, and an admin checker who is not the plan owner.

## What it looks like

The home screen is a 1 cm felt blocking mat (SVG) with the sweater drawn to true scale as a T-shaped schematic, T-pins at each key measurement, and a faint knit texture scaled directly to the blocked gauge. Target (thin solid), predicted (dashed), and recorded (bold solid) outlines layer cleanly, with optional plan stacking to compare sizes. Five lenses switch between Target vs Predicted, Ease Band, Stitch Counts, Blocking Stage, and Checks Passed; the List toggle shows the same data in an accessible table. Tools: **Pins**, **Swatch Ruler**, **Schedule Slip**, **Steam**, and **Tech Check**.

## Prerequisites

- Microsoft Fabric Apps workload enabled in a workspace on a capacity
- Edit permission on the workspace
- Node.js 20+

## Run locally

```bash
npm install
cd apps/blocking-board
npm run dev        # Demo mode with deterministic seed and persona switcher (port 5244)
npm run dev:fabric # Connected to Fabric backend
```

## Deploy

```bash
cd apps/blocking-board
npx rayfin up --workspace-id <workspace-id>
```

## Seed

```bash
cd apps/blocking-board
npm run seed:fabric -- --admin-email you@org.com
```

Assign the first persona (`isAdmin: true`) or add your email as admin to act as a Pattern Checker.

## How it works

| Entity | Purpose | Row security |
| --- | --- | --- |
| `Swatch` | Dry & blocked gauge per 10 cm, wash state, size | Owner-scoped create/update/delete (`claims.sub.eq(item.ownerSub)`) |
| `SweaterPlan` | Target dimensions, repeat, status, checker | Owner-scoped create/update/delete; checker sign-off enforced in domain |
| `BlockingRecord` | Actual measurements at cast-on, post-wash, blocked final | Owner-scoped via copied `ownerSub` |

All domain rules live as pure functions in `src/domain/rules.ts` with thresholds in `src/domain/config.ts`. All store access runs through `src/domain/store.ts`.

## Known limits

- Checker sign-off (`status: 'checked'`) is enforced in the domain layer (admin + not owner) rather than database RLS because Rayfin RLS policies express owner equality rather than cross-entity swatch validation.
- Sleeve geometry assumes a standard set-in / drop-shoulder T-schematic taper.

## Later

- Raglan and circular-yoke shaping calculators
- PDF export for multi-size pattern grading sheets

## Gallery

**Title:** 12 Days of Fabric Apps: Day 2.2 – Blocking Board

**Blurb:** Built for AI at Work, Blocking Board turns hand-knitting gauge and sizing maths into a true-scale interactive blocking mat. Enter your washed swatch and target measurements to calculate repeat-aligned cast-on counts, evenly distributed sleeve shaping schedules, and ease bands. Layer target, predicted, and post-wash outlines to spot bloom before it ruins a garment, and run independent tech checks that block unwashed swatches and self-approvals—all backed by Microsoft Fabric Apps.

**Tags:** `Partner | 12 Days of Fabric Apps`

## License

MIT. See [LICENSE](LICENSE).
