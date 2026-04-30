# ⚡ PerfSnap

A fast, open-source web performance snapshot tool. Enter any URL and get an instant performance report — score, estimated load time, page weight, request count, detected issues, and actionable recommendations.

**No backend. No signup. No tracking.**

---

## Features

- **Performance score** — 0–100 composite score based on speed, weight, and request count
- **Risk level** — low / medium / high / critical classification
- **Issue detection** — surfaces common bottlenecks like render-blocking scripts, missing caching, and unoptimized images
- **Recommendations** — prioritized, actionable fixes you can apply today
- **Copy summary** — one-click plain-English report to share with teammates or clients
- **Dark UI** — polished, zero-dependency dark interface
- **Fully client-side** — runs entirely in your browser

---

## Getting started

```bash
git clone https://github.com/Mageester/perfsnap.git
cd perfsnap
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Build for production

```bash
npm run build
npm run preview
```

---

## How scoring works

> **Note:** PerfSnap generates deterministic, illustrative metrics derived from the URL hostname — it does **not** perform live network measurements or use real Lighthouse/PageSpeed data.

Scores are computed via a deterministic hash of the hostname, producing consistent results for the same URL across sessions. This makes PerfSnap useful for:

- Demos and presentations
- Teaching web performance concepts
- Prototyping dashboards and tooling
- Exploring what good vs. poor performance reports look like

For real measurements, pair PerfSnap with [Google PageSpeed Insights](https://pagespeed.web.dev/) or [WebPageTest](https://www.webpagetest.org/).

---

## Stack

- [React 19](https://react.dev/)
- [Vite](https://vitejs.dev/)
- [TypeScript](https://www.typescriptlang.org/)
- Plain CSS (no Tailwind, no UI library)

---

## Roadmap

- [ ] Real performance data via PageSpeed Insights API (optional key)
- [ ] Share results via URL hash
- [ ] Historical comparison (localStorage)
- [ ] Export as PDF
- [ ] Light mode toggle
- [ ] Score breakdown chart

---

## Contributing

Contributions are welcome. Please open an issue first to discuss significant changes.

1. Fork the repo
2. Create a feature branch: `git checkout -b feat/my-feature`
3. Commit your changes: `git commit -m 'feat: add my feature'`
4. Push and open a pull request

---

## License

[MIT](LICENSE) © Aidan Magee
