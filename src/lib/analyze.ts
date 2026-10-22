// ── Shared types used by both PSI backend and heuristic fallback ──────────────

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';
export type Severity = 'low' | 'medium' | 'high';
export type Category = 'images' | 'javascript' | 'caching' | 'accessibility' | 'seo' | 'mobile';
export type Effort = 'easy' | 'medium' | 'hard';
export type DataSource = 'pagespeed' | 'heuristic' | 'heuristic-fallback';
export type Strategy = 'mobile' | 'desktop';
export type Platform =
  | 'shopify' | 'wordpress' | 'wix' | 'squarespace' | 'webflow'
  | 'github-pages' | 'vercel' | 'netlify' | 'cloudflare-pages' | 'unknown';

export interface MetricValue {
  value: number | null;
  displayValue: string | null;
  score?: number | null;
}

export interface PerformanceIssue {
  title: string;
  category: string;
  severity: string;
  description: string;
  displayValue?: string | null;
  score?: number | null;
}

export interface PerformanceRecommendation {
  title: string;
  category: string;
  priority?: string;
  effort?: Effort;
  description: string;
  savings?: string | null;
}

export interface CategoryScores {
  performance: number;
  accessibility: number | null;
  seo: number | null;
  bestPractices: number | null;
}

export interface PerformanceMetrics {
  firstContentfulPaint: MetricValue | null;
  largestContentfulPaint: MetricValue | null;
  totalBlockingTime: MetricValue | null;
  cumulativeLayoutShift: MetricValue | null;
  speedIndex: MetricValue | null;
  totalByteWeight: { value: number | null; displayValue: string | null } | null;
  requestCount: number | null;
}

export interface PerformanceResult {
  source: DataSource;
  strategy: Strategy;
  url: string;
  hostname: string;
  score: number;
  categoryScores: CategoryScores;
  riskLevel: RiskLevel;
  platform: Platform;
  metrics: PerformanceMetrics;
  issues: PerformanceIssue[];
  recommendations: PerformanceRecommendation[];
  summary: string;
  reportText: string;
  generatedAt: string;
}

// ── URL normalization ─────────────────────────────────────────────────────────

export function normalizeUrl(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) throw new Error('URL cannot be empty.');
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const u = new URL(withProto);
    if (!u.hostname.includes('.')) throw new Error('invalid');
    return u.href;
  } catch {
    throw new Error(`"${input}" doesn't look like a valid URL.`);
  }
}

// ── Platform detection ────────────────────────────────────────────────────────

function detectPlatform(hostname: string): Platform {
  const h = hostname.toLowerCase();
  if (h.endsWith('.myshopify.com')) return 'shopify';
  if (h.endsWith('.wordpress.com')) return 'wordpress';
  if (h.endsWith('.wixsite.com') || h === 'wix.com' || h.endsWith('.wix.com')) return 'wix';
  if (h.endsWith('.squarespace.com')) return 'squarespace';
  if (h.endsWith('.webflow.io')) return 'webflow';
  if (h.endsWith('.github.io')) return 'github-pages';
  if (h.endsWith('.vercel.app')) return 'vercel';
  if (h.endsWith('.netlify.app')) return 'netlify';
  if (h.endsWith('.pages.dev')) return 'cloudflare-pages';
  return 'unknown';
}

// ── Fetch real PSI data via backend ───────────────────────────────────────────

export async function fetchAnalysis(
  input: string,
  strategy: Strategy = 'mobile',
): Promise<PerformanceResult> {
  const url = normalizeUrl(input);
  const hostname = new URL(url).hostname;
  const platform = detectPlatform(hostname);

  try {
    const resp = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, strategy }),
    });

    if (!resp.ok) {
      throw new Error(`API returned ${resp.status}`);
    }

    const data = await resp.json();

    if (data.source === 'heuristic-fallback' || data.error) {
      const fallback = heuristicAnalyze(url, strategy);
      fallback.source = 'heuristic-fallback';
      return fallback;
    }

    return psiToResult(data, platform, strategy);
  } catch {
    return heuristicAnalyze(url, strategy);
  }
}

// ── Map PSI backend response → PerformanceResult ──────────────────────────────

function psiToResult(
  data: Record<string, unknown>,
  platform: Platform,
  strategy: Strategy,
): PerformanceResult {
  const hostname = data.hostname as string;
  const url = data.url as string;
  const score = data.score as number;
  const riskLevel = data.riskLevel as RiskLevel;
  const categoryScores = data.categoryScores as CategoryScores;
  const metrics = data.metrics as PerformanceMetrics;
  const issues = (data.issues ?? []) as PerformanceIssue[];
  const recommendations = (data.recommendations ?? []) as PerformanceRecommendation[];
  const summary = data.summary as string;
  const generatedAt = data.generatedAt as string;

  const reportText = buildReportText({
    source: 'pagespeed',
    strategy,
    hostname,
    url,
    score,
    categoryScores,
    riskLevel,
    platform,
    metrics,
    issues,
    recommendations,
    summary,
    generatedAt,
  });

  return {
    source: 'pagespeed',
    strategy,
    url,
    hostname,
    score,
    categoryScores,
    riskLevel,
    platform,
    metrics,
    issues,
    recommendations,
    summary,
    reportText,
    generatedAt,
  };
}

// ── Heuristic fallback analyzer (unchanged deterministic logic) ───────────────

const PLATFORM_SCORE_BIAS: Record<Platform, number> = {
  'cloudflare-pages': 12, vercel: 10, netlify: 8, 'github-pages': 6, webflow: 2,
  shopify: 0, squarespace: -4, unknown: 0, wordpress: -8, wix: -12,
};

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function seededInt(seed: number, min: number, max: number): number {
  const r = ((seed * 1664525 + 1013904223) & 0xffffffff) >>> 0;
  return min + (r % (max - min + 1));
}

interface HeuristicIssue {
  id: string;
  title: string;
  severity: Severity;
  category: Category;
  detail: string;
}

interface HeuristicRec {
  id: string;
  title: string;
  category: Category;
  detail: string;
  effort: Effort;
}

const ALL_ISSUES: HeuristicIssue[] = [
  { id: 'rblocking-js', title: 'Render-blocking script risk', severity: 'high', category: 'javascript', detail: 'Scripts in <head> likely delay first paint. Consider defer/async attributes.' },
  { id: 'large-bundle', title: 'JavaScript bundle size risk', severity: 'high', category: 'javascript', detail: 'Sites of this type often ship large JS payloads. Bundle splitting recommended.' },
  { id: 'no-cdn', title: 'CDN coverage gap likely', severity: 'high', category: 'caching', detail: 'Without a CDN, users far from the origin server experience higher latency.' },
  { id: 'high-ttfb', title: 'Elevated TTFB risk based on hosting pattern', severity: 'high', category: 'caching', detail: 'Hosting pattern suggests server response time may be a bottleneck.' },
  { id: 'no-webp', title: 'Image format optimization opportunity', severity: 'medium', category: 'images', detail: 'Modern formats (WebP/AVIF) can reduce image size 25–50 %.' },
  { id: 'no-lazy-load', title: 'Below-the-fold image loading risk', severity: 'medium', category: 'images', detail: 'loading="lazy" prevents offscreen images from blocking initial page load.' },
  { id: 'no-cache-headers', title: 'Static asset caching gap likely', severity: 'medium', category: 'caching', detail: 'Long-lived cache headers let repeat visitors skip network requests.' },
  { id: 'large-dom', title: 'DOM complexity risk', severity: 'medium', category: 'javascript', detail: 'Complex DOMs slow layout, style recalc, and JavaScript queries.' },
  { id: 'third-party', title: 'Third-party script performance risk', severity: 'medium', category: 'javascript', detail: 'Analytics, chat widgets, and ad tags on the critical path increase load time.' },
  { id: 'no-hints', title: 'Missing resource hints', severity: 'low', category: 'javascript', detail: '<link rel="preconnect"> for third-party origins saves DNS + TLS time.' },
  { id: 'unused-css', title: 'Potential unused CSS', severity: 'low', category: 'javascript', detail: 'Tree-shaking CSS removes rules that never match any element.' },
  { id: 'no-meta', title: 'Meta description may be missing', severity: 'low', category: 'seo', detail: 'Meta descriptions influence CTR in search results.' },
  { id: 'no-og', title: 'OpenGraph tags may be missing', severity: 'low', category: 'seo', detail: 'Without OG tags shared links show generic previews.' },
  { id: 'no-alt', title: 'Image alt text likely incomplete', severity: 'medium', category: 'accessibility', detail: 'Alt text is required for screen readers and improves image SEO.' },
  { id: 'no-skip', title: 'Skip-to-content link likely missing', severity: 'low', category: 'accessibility', detail: 'Keyboard users need a way to bypass repeated navigation.' },
  { id: 'small-touch', title: 'Touch target size risk', severity: 'medium', category: 'mobile', detail: 'Apple and Google recommend ≥ 44 px minimum tap targets.' },
  { id: 'no-viewport', title: 'Viewport meta tag risk', severity: 'low', category: 'mobile', detail: 'Without <meta name="viewport"> mobile browsers render at desktop width.' },
  { id: 'font-display', title: 'Web font rendering risk', severity: 'low', category: 'mobile', detail: 'font-display: swap prevents invisible text during font load.' },
];

const ALL_RECS: HeuristicRec[] = [
  { id: 'webp', title: 'Convert images to WebP/AVIF', category: 'images', detail: 'Use Squoosh, Sharp, or your build pipeline to output modern formats.', effort: 'easy' },
  { id: 'lazy', title: 'Add loading="lazy" to offscreen images', category: 'images', detail: 'Native lazy loading — no library required.', effort: 'easy' },
  { id: 'srcset', title: 'Use responsive images with srcset', category: 'images', detail: 'Serve the correct resolution per device.', effort: 'medium' },
  { id: 'defer', title: 'Defer non-critical JavaScript', category: 'javascript', detail: 'Add defer/async to scripts not needed for first paint.', effort: 'easy' },
  { id: 'split', title: 'Code-split JavaScript bundles', category: 'javascript', detail: 'Route-level splitting reduces initial download.', effort: 'medium' },
  { id: 'unused-js', title: 'Remove unused JavaScript', category: 'javascript', detail: 'DevTools Coverage tab helps identify dead code.', effort: 'medium' },
  { id: 'preconnect', title: 'Add preconnect for third-party origins', category: 'javascript', detail: 'Saves DNS + TLS round-trip for fonts, analytics, CDNs.', effort: 'easy' },
  { id: 'brotli', title: 'Enable Brotli/Gzip compression', category: 'caching', detail: 'Brotli cuts text assets ~20 % more than Gzip.', effort: 'easy' },
  { id: 'cache', title: 'Set long-lived cache headers', category: 'caching', detail: 'Cache-Control: max-age=31536000,immutable on fingerprinted assets.', effort: 'easy' },
  { id: 'cdn', title: 'Serve static assets via a CDN', category: 'caching', detail: 'Cloudflare, Fastly, or CloudFront reduce latency globally.', effort: 'medium' },
  { id: 'sw', title: 'Add a service worker for offline caching', category: 'caching', detail: 'Workbox makes this straightforward.', effort: 'hard' },
  { id: 'alt', title: 'Audit images for descriptive alt text', category: 'accessibility', detail: 'Every non-decorative image needs alt text.', effort: 'easy' },
  { id: 'skip', title: 'Add a skip-to-content link', category: 'accessibility', detail: 'Helps keyboard and screen reader users.', effort: 'easy' },
  { id: 'contrast', title: 'Check color contrast ratios', category: 'accessibility', detail: 'WCAG AA requires 4.5:1 for normal text.', effort: 'medium' },
  { id: 'meta', title: 'Write unique meta descriptions', category: 'seo', detail: '150–160 chars, include primary keyword.', effort: 'easy' },
  { id: 'og', title: 'Add OpenGraph and Twitter Card tags', category: 'seo', detail: 'Controls how shared links appear.', effort: 'easy' },
  { id: 'sitemap', title: 'Submit an XML sitemap', category: 'seo', detail: 'Accelerates crawling of new pages.', effort: 'easy' },
  { id: 'viewport', title: 'Confirm viewport meta tag', category: 'mobile', detail: '<meta name="viewport" content="width=device-width, initial-scale=1">.', effort: 'easy' },
  { id: 'touch', title: 'Increase touch targets to ≥ 44px', category: 'mobile', detail: 'Add padding to small buttons and links.', effort: 'easy' },
  { id: 'fontswap', title: 'Use font-display: swap', category: 'mobile', detail: 'Shows fallback text immediately.', effort: 'easy' },
];

export function heuristicAnalyze(rawUrl: string, strategy: Strategy = 'mobile'): PerformanceResult {
  const url = normalizeUrl(rawUrl);
  const hostname = new URL(url).hostname;
  const platform = detectPlatform(hostname);

  const seed = hash(hostname);
  const bias = PLATFORM_SCORE_BIAS[platform];
  const score = Math.min(100, Math.max(1, seededInt(seed, 35, 95) + bias));

  const riskLevel: RiskLevel =
    score >= 80 ? 'low' : score >= 60 ? 'medium' : score >= 40 ? 'high' : 'critical';

  const issueCount = score >= 80 ? 3 : score >= 60 ? 5 : score >= 40 ? 8 : 11;
  const issueSeed = hash(hostname + 'issues');
  const shuffled = [...ALL_ISSUES].sort((a, b) =>
    (hash(issueSeed + a.id) % 1000) - (hash(issueSeed + b.id) % 1000),
  );

  let selected = shuffled.slice(0, issueCount);
  if (score < 60 && !selected.some(i => i.severity === 'high')) {
    selected = [ALL_ISSUES[0], ...selected.slice(0, issueCount - 1)];
  }
  const issues: PerformanceIssue[] = selected
    .sort((a, b) => ({ high: 0, medium: 1, low: 2 }[a.severity] - { high: 0, medium: 1, low: 2 }[b.severity]))
    .map(i => ({ title: i.title, category: i.category, severity: i.severity, description: i.detail }));

  const coveredCats = new Set(issues.map(i => i.category));
  const recSeed = hash(hostname + 'recs');
  const shuffledRecs = [...ALL_RECS].sort((a, b) =>
    (hash(recSeed + a.id) % 1000) - (hash(recSeed + b.id) % 1000),
  );
  const recCount = score >= 80 ? 3 : score >= 60 ? 5 : score >= 40 ? 7 : 9;
  const recs: PerformanceRecommendation[] = [
    ...shuffledRecs.filter(r => coveredCats.has(r.category)),
    ...shuffledRecs.filter(r => !coveredCats.has(r.category)),
  ]
    .slice(0, recCount)
    .map(r => ({ title: r.title, category: r.category, effort: r.effort, description: r.detail }));

  const grade = score >= 90 ? 'excellent' : score >= 70 ? 'good' : score >= 50 ? 'fair' : 'poor';
  const platformNote = platform !== 'unknown' ? ` Detected platform: ${platform}.` : '';
  const summary =
    `${hostname} — heuristic score ${score}/100 (${grade}).${platformNote} ` +
    `Risk: ${riskLevel}. ${issues.length} potential issue${issues.length !== 1 ? 's' : ''} identified. ` +
    `Note: These are pattern-based estimates, not live measurements.`;

  const generatedAt = new Date().toISOString();

  const result: PerformanceResult = {
    source: 'heuristic',
    strategy,
    url,
    hostname,
    score,
    categoryScores: { performance: score, accessibility: null, seo: null, bestPractices: null },
    riskLevel,
    platform,
    metrics: {
      firstContentfulPaint: null,
      largestContentfulPaint: null,
      totalBlockingTime: null,
      cumulativeLayoutShift: null,
      speedIndex: null,
      totalByteWeight: null,
      requestCount: null,
    },
    issues,
    recommendations: recs,
    summary,
    reportText: '',
    generatedAt,
  };

  result.reportText = buildReportText(result);
  return result;
}

// ── Report text builder ──────────────────────────────────────────────────────

function buildReportText(r: PerformanceResult): string {
  const date = new Date(r.generatedAt).toLocaleString();
  const sourceLabel = r.source === 'pagespeed' ? 'Google PageSpeed Insights (Lighthouse)' :
    r.source === 'heuristic-fallback' ? 'Heuristic fallback (PSI unavailable)' : 'Heuristic estimate';

  const lines: string[] = [
    `# PerfSnap Report — ${r.hostname}`,
    `Generated: ${date}`,
    `Source: ${sourceLabel}`,
    `Strategy: ${r.strategy}`,
    `URL: ${r.url}`,
    ``,
    `## Scores`,
    `Performance: ${r.score}/100  |  Risk: ${r.riskLevel}`,
  ];

  if (r.categoryScores.accessibility !== null) lines.push(`Accessibility: ${r.categoryScores.accessibility}/100`);
  if (r.categoryScores.seo !== null) lines.push(`SEO: ${r.categoryScores.seo}/100`);
  if (r.categoryScores.bestPractices !== null) lines.push(`Best Practices: ${r.categoryScores.bestPractices}/100`);

  if (r.metrics.firstContentfulPaint || r.metrics.largestContentfulPaint) {
    lines.push(``, `## Core Web Vitals`);
    if (r.metrics.firstContentfulPaint?.displayValue) lines.push(`FCP: ${r.metrics.firstContentfulPaint.displayValue}`);
    if (r.metrics.largestContentfulPaint?.displayValue) lines.push(`LCP: ${r.metrics.largestContentfulPaint.displayValue}`);
    if (r.metrics.totalBlockingTime?.displayValue) lines.push(`TBT: ${r.metrics.totalBlockingTime.displayValue}`);
    if (r.metrics.cumulativeLayoutShift?.displayValue) lines.push(`CLS: ${r.metrics.cumulativeLayoutShift.displayValue}`);
    if (r.metrics.speedIndex?.displayValue) lines.push(`Speed Index: ${r.metrics.speedIndex.displayValue}`);
  }

  if (r.metrics.totalByteWeight?.displayValue) lines.push(`Page Weight: ${r.metrics.totalByteWeight.displayValue}`);
  if (r.metrics.requestCount !== null) lines.push(`Requests: ${r.metrics.requestCount}`);

  lines.push(``, `## Issues (${r.issues.length})`);
  for (const i of r.issues) {
    lines.push(`[${i.severity.toUpperCase()}] ${i.title} (${i.category})`);
    if (i.description) lines.push(`  ${i.description}`);
  }

  lines.push(``, `## Recommendations (${r.recommendations.length})`);
  for (const rec of r.recommendations) {
    lines.push(`[${rec.category}] ${rec.title}`);
    if (rec.description) lines.push(`  ${rec.description}`);
  }

  lines.push(
    ``, `## Summary`, r.summary,
    ``, `---`,
    `Generated by PerfSnap — https://github.com/Mageester/perfsnap`,
  );

  if (r.source !== 'pagespeed') {
    lines.push(`Note: Metrics are heuristic estimates, not live measurements.`);
  }

  return lines.join('\n');
}
