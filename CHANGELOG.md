# Changelog

All notable changes to PerfSnap are documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

---

## [Unreleased]

_Changes not yet released._

---

## [0.2.0] — 2025-04-30

### Added
- Platform detection for Shopify, WordPress, Wix, Squarespace, Webflow, GitHub Pages, Vercel, Netlify, Cloudflare Pages
- Platform-aware score bias (CDN platforms score higher; heavy JS platforms score lower)
- Structured `Issue` type with `severity` (high / medium / low) and `category`
- Structured `Recommendation` type with `category` and `effort` (easy / medium / hard)
- 6 audit categories: Images, JavaScript, Caching, Accessibility, SEO, Mobile UX
- 18 issues and 20 recommendations in the pool
- **Copy report** button — exports full markdown report to clipboard
- **Download JSON** button — exports structured report as a `.json` file
- Heuristic disclaimer notice in results view
- Header badges: "Local-first", "No API keys", "Free"
- Severity badges (high / medium / low) with colour coding
- Category chips with distinct colours per category
- Effort chips (easy / medium / hard) on recommendations
- 6-card feature grid on empty state
- `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `CHANGELOG.md`
- `.env.example`

### Changed
- Rewrote `analyzeWebsite` with richer deterministic heuristics
- `PerformanceResult` now includes `hostname`, `platform`, structured `issues` and `recommendations`, `reportText`, `generatedAt`
- Full UI rewrite: stronger result hierarchy, professional empty state, improved mobile layout
- CSS design tokens updated for premium dark aesthetic

### Removed
- Unused `App.css` import and default Vite template files

---

## [0.1.0] — 2025-04-30

### Added
- Initial release: URL input, score ring, load time / page weight / requests metrics
- Basic issues and recommendations lists
- Copy summary button
- Dark UI
