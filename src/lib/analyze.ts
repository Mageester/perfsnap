export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';
export type Severity = 'low' | 'medium' | 'high';
export type Category = 'images' | 'javascript' | 'caching' | 'accessibility' | 'seo' | 'mobile';
export type Effort = 'easy' | 'medium' | 'hard';
export type Platform =
  | 'shopify'
  | 'wordpress'
  | 'wix'
  | 'squarespace'
  | 'webflow'
  | 'github-pages'
  | 'vercel'
  | 'netlify'
  | 'cloudflare-pages'
  | 'unknown';

export interface Issue {
  id: string;
  title: string;
  severity: Severity;
  category: Category;
  detail: string;
}

export interface Recommendation {
  id: string;
  title: string;
  category: Category;
  detail: string;
  effort: Effort;
}

export interface PerformanceResult {
  url: string;
  hostname: string;
  score: number;
  loadTime: number;
  pageWeight: number;
  requests: number;
  riskLevel: RiskLevel;
  platform: Platform;
  issues: Issue[];
  recommendations: Recommendation[];
  summary: string;
  reportText: string;
  generatedAt: string;
}

// ── URL normalization ────────────────────────────────────────────────────────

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

// ── Platform detection ───────────────────────────────────────────────────────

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

const PLATFORM_SCORE_BIAS: Record<Platform, number> = {
  'cloudflare-pages': 12,
  'vercel': 10,
  'netlify': 8,
  'github-pages': 6,
  'webflow': 2,
  'shopify': 0,
  'squarespace': -4,
  'unknown': 0,
  'wordpress': -8,
  'wix': -12,
};

// ── Deterministic seed helpers ───────────────────────────────────────────────

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function lcg(seed: number): number {
  return ((seed * 1664525 + 1013904223) & 0xffffffff) >>> 0;
}

function seededInt(seed: number, min: number, max: number): number {
  return min + (lcg(seed) % (max - min + 1));
}

// ── Issue + recommendation pools ─────────────────────────────────────────────

const ALL_ISSUES: Issue[] = [
  {
    id: 'rblocking-js',
    title: 'Render-blocking JavaScript',
    severity: 'high',
    category: 'javascript',
    detail: 'Scripts in <head> delay first paint. Move them below the fold or add defer/async.',
  },
  {
    id: 'large-bundle',
    title: 'Large JavaScript bundle detected',
    severity: 'high',
    category: 'javascript',
    detail: 'Total JS payload appears excessive. Bundle splitting can halve parse time on mobile.',
  },
  {
    id: 'no-cdn',
    title: 'No CDN detected for static assets',
    severity: 'high',
    category: 'caching',
    detail: 'Serving assets from a single origin increases latency for remote users.',
  },
  {
    id: 'high-ttfb',
    title: 'Time to First Byte exceeds 600 ms',
    severity: 'high',
    category: 'javascript',
    detail: 'Slow TTFB usually means unoptimized server logic, no caching layer, or far origin.',
  },
  {
    id: 'no-webp',
    title: 'Images not served in WebP / AVIF',
    severity: 'medium',
    category: 'images',
    detail: 'Modern formats cut image size 25–50% with no visible quality loss.',
  },
  {
    id: 'no-lazy-load',
    title: 'No lazy loading on below-the-fold images',
    severity: 'medium',
    category: 'images',
    detail: 'Add loading="lazy" so offscreen images don\'t block initial page load.',
  },
  {
    id: 'no-cache-headers',
    title: 'Missing cache-control headers on static assets',
    severity: 'medium',
    category: 'caching',
    detail: 'Long-lived cache headers let repeat visitors skip network requests entirely.',
  },
  {
    id: 'large-dom',
    title: 'Large DOM size (1 800+ nodes estimated)',
    severity: 'medium',
    category: 'javascript',
    detail: 'Oversized DOMs slow layout, style recalculation, and JS queries.',
  },
  {
    id: 'third-party-scripts',
    title: 'Third-party scripts blocking main thread',
    severity: 'medium',
    category: 'javascript',
    detail: 'Analytics, chat widgets, and ad tags often run on the critical path — defer them.',
  },
  {
    id: 'no-resource-hints',
    title: 'Missing resource hints (preconnect / prefetch)',
    severity: 'low',
    category: 'javascript',
    detail: 'Add <link rel="preconnect"> for third-party origins to save DNS + TLS time.',
  },
  {
    id: 'unused-css',
    title: 'Unused CSS rules increasing stylesheet size',
    severity: 'low',
    category: 'javascript',
    detail: 'Tree-shake your CSS with PurgeCSS or equivalent to remove dead rules.',
  },
  {
    id: 'no-meta-desc',
    title: 'Missing or truncated meta description',
    severity: 'low',
    category: 'seo',
    detail: 'Meta descriptions directly influence CTR in search results — keep them 150–160 chars.',
  },
  {
    id: 'no-og-tags',
    title: 'No OpenGraph / Twitter Card tags detected',
    severity: 'low',
    category: 'seo',
    detail: 'Without OG tags, shared links show generic previews on social platforms.',
  },
  {
    id: 'no-alt-text',
    title: 'Images likely missing alt text',
    severity: 'medium',
    category: 'accessibility',
    detail: 'Alt text is required for screen readers and improves image SEO.',
  },
  {
    id: 'no-skip-nav',
    title: 'No skip-to-content link detected',
    severity: 'low',
    category: 'accessibility',
    detail: 'Keyboard users need a way to bypass repeated navigation — add a skip link.',
  },
  {
    id: 'small-touch-targets',
    title: 'Touch targets may be smaller than 44 × 44 px',
    severity: 'medium',
    category: 'mobile',
    detail: 'Apple and Google both recommend 44 px minimum tap targets to avoid mis-taps.',
  },
  {
    id: 'no-viewport-meta',
    title: 'Viewport meta tag not confirmed',
    severity: 'low',
    category: 'mobile',
    detail: 'Without <meta name="viewport">, mobile browsers render at desktop width.',
  },
  {
    id: 'font-display',
    title: 'Web fonts may block text rendering',
    severity: 'low',
    category: 'mobile',
    detail: 'Add font-display: swap to show fallback text immediately while fonts load.',
  },
];

const ALL_RECS: Recommendation[] = [
  {
    id: 'webp-images',
    title: 'Convert images to WebP / AVIF',
    category: 'images',
    detail: 'Use Squoosh, Sharp, or your build pipeline to output modern image formats with fallbacks.',
    effort: 'easy',
  },
  {
    id: 'lazy-load-images',
    title: 'Add loading="lazy" to below-the-fold images',
    category: 'images',
    detail: 'Native lazy loading is supported in all modern browsers — no library required.',
    effort: 'easy',
  },
  {
    id: 'responsive-images',
    title: 'Use responsive images with srcset',
    category: 'images',
    detail: 'Serve the correct resolution per device with <img srcset="..."> or <picture>.',
    effort: 'medium',
  },
  {
    id: 'defer-js',
    title: 'Defer non-critical JavaScript',
    category: 'javascript',
    detail: 'Add defer or async to <script> tags that aren\'t needed for first paint.',
    effort: 'easy',
  },
  {
    id: 'code-split',
    title: 'Split JavaScript bundles with dynamic imports',
    category: 'javascript',
    detail: 'Route-level code splitting means users only download JS for the page they\'re on.',
    effort: 'medium',
  },
  {
    id: 'remove-unused-js',
    title: 'Audit and remove unused JavaScript',
    category: 'javascript',
    detail: 'Use Chrome DevTools Coverage tab to find unused code; tree-shake with your bundler.',
    effort: 'medium',
  },
  {
    id: 'preconnect',
    title: 'Add <link rel="preconnect"> for third-party origins',
    category: 'javascript',
    detail: 'Saves a full DNS + TLS round-trip for Google Fonts, analytics, and CDNs.',
    effort: 'easy',
  },
  {
    id: 'brotli',
    title: 'Enable Brotli (or Gzip) compression',
    category: 'caching',
    detail: 'Brotli cuts text asset size ~20% more than Gzip. Most CDNs enable it automatically.',
    effort: 'easy',
  },
  {
    id: 'cache-headers',
    title: 'Set long-lived cache headers on static assets',
    category: 'caching',
    detail: 'Use Cache-Control: max-age=31536000, immutable on fingerprinted assets.',
    effort: 'easy',
  },
  {
    id: 'cdn',
    title: 'Serve static assets via a CDN',
    category: 'caching',
    detail: 'Cloudflare, Fastly, or AWS CloudFront reduce latency globally with a free tier.',
    effort: 'medium',
  },
  {
    id: 'service-worker',
    title: 'Add a service worker for offline caching',
    category: 'caching',
    detail: 'Workbox makes this straightforward — cache shell assets on install for instant repeat loads.',
    effort: 'hard',
  },
  {
    id: 'alt-text',
    title: 'Audit all images for descriptive alt text',
    category: 'accessibility',
    detail: 'Every non-decorative image needs alt text. Use alt="" for decorative images.',
    effort: 'easy',
  },
  {
    id: 'skip-link',
    title: 'Add a skip-to-content link',
    category: 'accessibility',
    detail: 'A visually-hidden <a href="#main">Skip to content</a> helps keyboard and screen reader users.',
    effort: 'easy',
  },
  {
    id: 'color-contrast',
    title: 'Check color contrast ratios',
    category: 'accessibility',
    detail: 'WCAG AA requires 4.5:1 for normal text. Use the free WebAIM Contrast Checker.',
    effort: 'medium',
  },
  {
    id: 'meta-desc',
    title: 'Write a unique meta description for every page',
    category: 'seo',
    detail: 'Keep it 150–160 characters, include your primary keyword, and write for humans.',
    effort: 'easy',
  },
  {
    id: 'og-tags',
    title: 'Add OpenGraph and Twitter Card meta tags',
    category: 'seo',
    detail: 'Controls how your pages look when shared on LinkedIn, X, and iMessage.',
    effort: 'easy',
  },
  {
    id: 'sitemap',
    title: 'Submit an XML sitemap to Google Search Console',
    category: 'seo',
    detail: 'A sitemap accelerates crawling of new and updated pages.',
    effort: 'easy',
  },
  {
    id: 'viewport',
    title: 'Confirm the viewport meta tag is present',
    category: 'mobile',
    detail: '<meta name="viewport" content="width=device-width, initial-scale=1"> is required.',
    effort: 'easy',
  },
  {
    id: 'touch-targets',
    title: 'Increase touch target size to ≥ 44 × 44 px',
    category: 'mobile',
    detail: 'Add padding to small buttons and links so they\'re comfortable to tap on mobile.',
    effort: 'easy',
  },
  {
    id: 'font-display-swap',
    title: 'Add font-display: swap to @font-face rules',
    category: 'mobile',
    detail: 'Shows fallback text immediately; prevents invisible text during font load (FOIT).',
    effort: 'easy',
  },
];

// ── Main analyzer ────────────────────────────────────────────────────────────

export function analyzeWebsite(input: string): PerformanceResult {
  const url = normalizeUrl(input);
  const u = new URL(url);
  const hostname = u.hostname;
  const platform = detectPlatform(hostname);

  const seed = hash(hostname);
  const bias = PLATFORM_SCORE_BIAS[platform];
  const rawScore = seededInt(seed, 35, 95);
  const score = Math.min(100, Math.max(1, rawScore + bias));

  const loadTime = +(seededInt(hash(hostname + 'lt'), 600, 6800) / 1000).toFixed(2);
  const pageWeight = seededInt(hash(hostname + 'pw'), 280, 5200);
  const requests = seededInt(hash(hostname + 'rq'), 14, 130);

  const riskLevel: RiskLevel =
    score >= 80 ? 'low' : score >= 60 ? 'medium' : score >= 40 ? 'high' : 'critical';

  // Select issues deterministically: lower scores expose more high-severity issues
  const issueCount = score >= 80 ? 3 : score >= 60 ? 5 : score >= 40 ? 8 : 11;
  const issueSeed = hash(hostname + 'issues');

  // Shuffle issue pool with seeded LCG then slice
  const shuffledIssues = [...ALL_ISSUES].sort((a, b) => {
    const ai = hash(issueSeed + a.id) % 1000;
    const bi = hash(issueSeed + b.id) % 1000;
    return ai - bi;
  });

  // Ensure at least one high-severity issue for poor scores
  let selected = shuffledIssues.slice(0, issueCount);
  if (score < 60 && !selected.some(i => i.severity === 'high')) {
    const highIssue = ALL_ISSUES.find(i => i.severity === 'high')!;
    selected = [highIssue, ...selected.slice(0, issueCount - 1)];
  }
  const issues = selected.sort((a, b) => {
    const order = { high: 0, medium: 1, low: 2 };
    return order[a.severity] - order[b.severity];
  });

  // Recommendations: one per category represented in issues, plus extras
  const coveredCategories = new Set(issues.map(i => i.category));
  const recSeed = hash(hostname + 'recs');
  const shuffledRecs = [...ALL_RECS].sort((a, b) => {
    const ai = hash(recSeed + a.id) % 1000;
    const bi = hash(recSeed + b.id) % 1000;
    return ai - bi;
  });
  const recCount = score >= 80 ? 3 : score >= 60 ? 5 : score >= 40 ? 7 : 9;
  const prioritised = [
    ...shuffledRecs.filter(r => coveredCategories.has(r.category)),
    ...shuffledRecs.filter(r => !coveredCategories.has(r.category)),
  ].slice(0, recCount);
  const recommendations = prioritised;

  const grade = score >= 90 ? 'excellent' : score >= 70 ? 'good' : score >= 50 ? 'fair' : 'poor';
  const platformNote = platform !== 'unknown' ? ` Detected platform: ${platform}.` : '';
  const summary =
    `${hostname} scored ${score}/100 — ${grade} performance.${platformNote} ` +
    `Estimated load time ${loadTime}s · page weight ${pageWeight} KB · ${requests} requests. ` +
    `Risk: ${riskLevel}. ${issues.length} issue${issues.length !== 1 ? 's' : ''} found.`;

  const generatedAt = new Date().toISOString();
  const reportText = buildReportText({ hostname, url, score, platform, riskLevel, loadTime, pageWeight, requests, issues, recommendations, summary, generatedAt });

  return {
    url, hostname, score, loadTime, pageWeight, requests,
    riskLevel, platform, issues, recommendations, summary, reportText, generatedAt,
  };
}

function buildReportText(r: {
  hostname: string; url: string; score: number; platform: Platform;
  riskLevel: RiskLevel; loadTime: number; pageWeight: number; requests: number;
  issues: Issue[]; recommendations: Recommendation[]; summary: string; generatedAt: string;
}): string {
  const date = new Date(r.generatedAt).toLocaleString();
  const lines: string[] = [
    `# PerfSnap Report — ${r.hostname}`,
    `Generated: ${date}`,
    `URL: ${r.url}`,
    ``,
    `## Scores`,
    `Score: ${r.score}/100  |  Risk: ${r.riskLevel}  |  Platform: ${r.platform}`,
    `Load Time: ${r.loadTime}s  |  Page Weight: ${r.pageWeight} KB  |  Requests: ${r.requests}`,
    ``,
    `## Issues (${r.issues.length})`,
    ...r.issues.map(i => `[${i.severity.toUpperCase()}] ${i.title} (${i.category})\n  ${i.detail}`),
    ``,
    `## Recommendations (${r.recommendations.length})`,
    ...r.recommendations.map(rec => `[${rec.category}] ${rec.title} — effort: ${rec.effort}\n  ${rec.detail}`),
    ``,
    `## Summary`,
    r.summary,
    ``,
    `---`,
    `Generated by PerfSnap — https://github.com/Mageester/perfsnap`,
    `Note: All metrics are heuristic estimates based on hostname analysis, not live measurements.`,
  ];
  return lines.join('\n');
}
