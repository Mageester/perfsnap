# Contributing to PerfSnap

Thanks for your interest in contributing! Here's how to get up and running.

## Prerequisites

- Node.js ≥ 18
- npm ≥ 9
- A GitHub account

## Local setup

```bash
git clone https://github.com/Mageester/perfsnap.git
cd perfsnap
npm install
npm run dev
```

## Before you submit a PR

1. **TypeScript must pass:** `npm run build` — fix all errors before opening a PR.
2. **Keep it client-side:** No backend, no API keys, no external network calls without an explicit user action.
3. **No new dependencies** without a clear reason. PerfSnap intentionally stays lean.
4. **One feature / fix per PR.** Easier to review, easier to merge.
5. **Update CHANGELOG.md** under the `[Unreleased]` section.

## Project layout

```
src/
  lib/
    analyze.ts   ← All scoring / heuristic logic lives here
  App.tsx        ← All UI components
  index.css      ← All styles (plain CSS, no Tailwind)
  main.tsx       ← Entry point
```

## Adding issues or recommendations

Open `src/lib/analyze.ts`. The `ALL_ISSUES` and `ALL_RECS` arrays are the source of truth. Add an entry with a unique `id`, pick a `severity`, `category`, and write a concise `detail` sentence aimed at a developer who may not know the term.

## Submitting

1. Fork the repo
2. Create a branch: `git checkout -b feat/my-feature`
3. Commit your changes with a descriptive message
4. Open a pull request against `main`

We'll review within a few days. Thank you!
