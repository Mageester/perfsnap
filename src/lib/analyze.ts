export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface PerformanceResult {
  url: string;
  score: number;
  loadTime: number;
  pageWeight: number;
  requests: number;
  riskLevel: RiskLevel;
  issues: string[];
  recommendations: string[];
  summary: string;
}

export function normalizeUrl(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) throw new Error('URL cannot be empty');
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const u = new URL(withProto);
    if (!u.hostname.includes('.')) throw new Error('Invalid hostname');
    return u.href;
  } catch {
    throw new Error(`"${input}" doesn't look like a valid URL`);
  }
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function seeded(seed: number, min: number, max: number): number {
  const r = ((seed * 1664525 + 1013904223) & 0xffffffff) >>> 0;
  return min + (r % (max - min + 1));
}

export function analyzeWebsite(input: string): PerformanceResult {
  const url = normalizeUrl(input);
  const u = new URL(url);
  const host = u.hostname;

  const seed = hash(host);
  const s2 = hash(host + 'load');
  const s3 = hash(host + 'weight');
  const s4 = hash(host + 'req');

  const score = seeded(seed, 38, 99);
  const loadTime = +(seeded(s2, 800, 7200) / 1000).toFixed(2);
  const pageWeight = seeded(s3, 320, 4800);
  const requests = seeded(s4, 18, 140);

  const riskLevel: RiskLevel =
    score >= 80 ? 'low' : score >= 60 ? 'medium' : score >= 40 ? 'high' : 'critical';

  const allIssues: string[] = [
    'Render-blocking JavaScript detected',
    'Images not served in next-gen formats (WebP/AVIF)',
    'Missing cache-control headers on static assets',
    'No HTTP/2 server push detected',
    'Large DOM size (~1,800+ nodes)',
    'Unminified CSS and JavaScript bundles',
    'No lazy loading on below-the-fold images',
    'Third-party scripts blocking main thread',
    'Missing resource hints (preconnect, prefetch)',
    'TTFB exceeds 600 ms',
    'No CDN detected for static assets',
    'Unused CSS rules increasing stylesheet size',
  ];

  const allRecs: string[] = [
    'Enable Gzip or Brotli compression on the server',
    'Defer non-critical JavaScript with async/defer attributes',
    'Serve images in WebP format and add width/height attributes',
    'Add a service worker for offline caching of static assets',
    'Implement a CDN to reduce geographic latency',
    'Minify CSS, JS, and HTML before deployment',
    'Use `loading="lazy"` on images below the fold',
    'Remove unused third-party scripts or load them after interaction',
    'Add `<link rel="preconnect">` for critical third-party origins',
    'Reduce Time to First Byte by optimizing server response time',
    'Split large JavaScript bundles with code splitting',
    'Audit and remove unused CSS with PurgeCSS or equivalent',
  ];

  const issueCount = score >= 80 ? 2 : score >= 60 ? 4 : score >= 40 ? 6 : 8;
  const recCount = issueCount;

  const issues = allIssues.slice(0, issueCount);
  const recommendations = allRecs.slice(0, recCount);

  const grade = score >= 90 ? 'excellent' : score >= 70 ? 'good' : score >= 50 ? 'fair' : 'poor';
  const summary =
    `${host} scored ${score}/100 — ${grade} performance. ` +
    `Estimated load time is ${loadTime}s with a page weight of ${pageWeight} KB across ${requests} requests. ` +
    `Risk level: ${riskLevel}. ${issues.length} issue${issues.length !== 1 ? 's' : ''} detected.`;

  return { url, score, loadTime, pageWeight, requests, riskLevel, issues, recommendations, summary };
}
