# ⚡ PerfSnap

**Heuristic web performance audits — in your browser, for free, forever.**

PerfSnap gives you an instant performance snapshot for any URL: a 0–100 score, estimated load time, page weight, HTTP requests, severity-ranked issues, and categorised recommendations — all computed client-side with zero external calls.

> **Live demo:** _coming soon — deploy your own in 60 seconds with the guide below._

---

## Why PerfSnap?

Most performance tools require an API key, a paid plan, a browser extension, or a server round-trip. PerfSnap is different:

| | PerfSnap | PageSpeed Insights | Lighthouse |
|---|---|---|---|
| Works offline | ✅ | ❌ | ✅ (CLI) |
| No API key | ✅ | ❌ (quota-limited) | ✅ |
| Instant (< 1 s) | ✅ | ❌ (~5–15 s) | ❌ (~10–30 s) |
| Deploys as static site | ✅ | — | — |
| Real network data | ❌ (heuristic) | ✅ | ✅ |

PerfSnap is best for **learning**, **demos**, **presentations**, and **prototyping dashboards**. For production monitoring use PageSpeed Insights or WebPageTest.

---

## Features

- **0–100 performance score** — deterministic, hostname-based heuristic
- **Platform detection** — Shopify, WordPress, Wix, Squarespace, Webflow, GitHub Pages, Vercel, Netlify, Cloudflare Pages
- **Severity-ranked issues** — high / medium / low, so you fix what matters most
- **6 audit categories** — Images, JavaScript, Caching, Accessibility, SEO, Mobile UX
- **Effort labels** — easy / medium / hard per recommendation
- **Copy full report** — markdown format, ready to paste into Notion, Linear, or Slack
- **Download JSON** — structured export for dashboards and tooling
- **100% client-side** — no backend, no API keys, no analytics, no tracking
- **Responsive dark UI** — works on mobile
- **Deploys to Cloudflare Pages** — one `npm run build` away

---

## Screenshots

> _Add screenshots here after your first deploy._

---

## Getting started

### Prerequisites

- Node.js ≥ 18
- npm ≥ 9

### Local development

```bash
git clone https://github.com/Mageester/perfsnap.git
cd perfsnap
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

### Production build

```bash
npm run build        # outputs to dist/
npm run preview      # preview the production build locally
```

---

## Deploy to Cloudflare Pages

PerfSnap is a static site — no server, no Workers, no paid plan required.

1. Push your fork to GitHub.
2. Go to [Cloudflare Pages](https://pages.cloudflare.com/) → **Create a project**.
3. Connect your GitHub repo.
4. Set build settings:
   - **Framework preset:** None (or Vite)
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
5. Click **Save and Deploy**.

That's it. Cloudflare's free tier handles unlimited bandwidth for static sites.

---

## How scoring works

> ⚠️ **Scores are heuristic estimates, not live measurements.**

PerfSnap hashes the hostname to produce deterministic metrics. The same URL always returns the same score. Platform detection (e.g. Vercel → CDN bonus, Wix → JS penalty) adjusts the baseline.

This makes results useful for:
- Learning what good vs. poor performance looks like
- Demonstrating performance concepts to clients
- Prototyping monitoring dashboards
- Quick gut-checks when exploring unfamiliar sites

For real data: [Google PageSpeed Insights](https://pagespeed.web.dev/) · [WebPageTest](https://www.webpagetest.org/) · [GTmetrix](https://gtmetrix.com/)

---

## Roadmap

- [ ] Optional PageSpeed Insights integration (bring your own free API key)
- [ ] Shareable results via URL hash
- [ ] History via `localStorage`
- [ ] PDF export
- [ ] Light / dark mode toggle
- [ ] Score breakdown chart (Recharts — already in dependencies)
- [ ] CLI version (`npx perfsnap stripe.com`)

---

## Tech stack

- [React 19](https://react.dev/)
- [Vite 8](https://vitejs.dev/)
- [TypeScript 6](https://www.typescriptlang.org/)
- Plain CSS — no UI library, no Tailwind config issues

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for how to get started.

Bug reports and feature requests go in [GitHub Issues](https://github.com/Mageester/perfsnap/issues).

---

## License

[MIT](LICENSE) © 2025 Aidan Magee
