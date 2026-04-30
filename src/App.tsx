import { useState, useRef } from 'react';
import { analyzeWebsite, type PerformanceResult, type Issue, type Recommendation } from './lib/analyze';

const EXAMPLES = [
  'stripe.com',
  'github.com',
  'notion.so',
  'mystore.myshopify.com',
  'example.vercel.app',
  'myblog.wordpress.com',
];

const CATEGORY_LABELS: Record<string, string> = {
  images: 'Images',
  javascript: 'JavaScript',
  caching: 'Caching',
  accessibility: 'Accessibility',
  seo: 'SEO',
  mobile: 'Mobile',
};

const PLATFORM_LABELS: Record<string, string> = {
  shopify: 'Shopify',
  wordpress: 'WordPress',
  wix: 'Wix',
  squarespace: 'Squarespace',
  webflow: 'Webflow',
  'github-pages': 'GitHub Pages',
  vercel: 'Vercel',
  netlify: 'Netlify',
  'cloudflare-pages': 'Cloudflare Pages',
  unknown: 'Custom',
};

const EFFORT_LABELS: Record<string, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
};

// ── Small components ──────────────────────────────────────────────────────────

function ScoreRing({ score }: { score: number }) {
  const r = 52;
  const circ = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;
  const color =
    score >= 80 ? 'var(--green)' : score >= 60 ? 'var(--yellow)' : score >= 40 ? 'var(--orange)' : 'var(--red)';

  return (
    <div className="score-ring-wrap">
      <svg width="120" height="120" viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r={r} fill="none" stroke="var(--border)" strokeWidth="9" />
        <circle
          cx="60" cy="60" r={r} fill="none"
          stroke={color} strokeWidth="9"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform="rotate(-90 60 60)"
          style={{ transition: 'stroke-dashoffset 0.7s cubic-bezier(.4,0,.2,1)' }}
        />
      </svg>
      <div className="score-ring-label">
        <span className="score-number" style={{ color }}>{score}</span>
        <span className="score-sub">/100</span>
      </div>
    </div>
  );
}

function SeverityBadge({ severity }: { severity: Issue['severity'] }) {
  return <span className={`severity-badge sev-${severity}`}>{severity}</span>;
}

function CategoryChip({ category }: { category: string }) {
  return <span className={`cat-chip cat-${category}`}>{CATEGORY_LABELS[category] ?? category}</span>;
}

function EffortChip({ effort }: { effort: string }) {
  return <span className={`effort-chip effort-${effort}`}>{EFFORT_LABELS[effort] ?? effort}</span>;
}

function RiskBadge({ level }: { level: PerformanceResult['riskLevel'] }) {
  return <span className={`risk-badge risk-${level}`}>{level} risk</span>;
}

function PlatformBadge({ platform }: { platform: PerformanceResult['platform'] }) {
  if (platform === 'unknown') return null;
  return <span className="platform-badge">{PLATFORM_LABELS[platform]}</span>;
}

function MetricCard({ label, value, unit }: { label: string; value: string | number; unit?: string }) {
  return (
    <div className="metric-card">
      <span className="metric-value">
        {value}
        {unit && <span className="metric-unit">{unit}</span>}
      </span>
      <span className="metric-label">{label}</span>
    </div>
  );
}

// ── Results ───────────────────────────────────────────────────────────────────

function Results({ result, onReset }: { result: PerformanceResult; onReset: () => void }) {
  const [copied, setCopied] = useState(false);

  function copyReport() {
    navigator.clipboard.writeText(result.reportText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function downloadJson() {
    const data = {
      url: result.url,
      hostname: result.hostname,
      score: result.score,
      riskLevel: result.riskLevel,
      platform: result.platform,
      metrics: {
        loadTime: result.loadTime,
        pageWeight: result.pageWeight,
        requests: result.requests,
      },
      issues: result.issues,
      recommendations: result.recommendations,
      summary: result.summary,
      generatedAt: result.generatedAt,
      note: 'Metrics are heuristic estimates based on hostname analysis, not live measurements.',
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `perfsnap-${result.hostname}-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <section className="results" aria-label="Performance results">
      {/* Header row */}
      <div className="results-header">
        <div className="results-meta">
          <p className="results-url" title={result.url}>{result.url}</p>
          <div className="results-badges">
            <RiskBadge level={result.riskLevel} />
            <PlatformBadge platform={result.platform} />
          </div>
        </div>
        <ScoreRing score={result.score} />
      </div>

      {/* Core metrics */}
      <div className="metrics-grid">
        <MetricCard label="Load Time" value={result.loadTime} unit="s" />
        <MetricCard label="Page Weight" value={result.pageWeight} unit=" KB" />
        <MetricCard label="HTTP Requests" value={result.requests} />
      </div>

      {/* Heuristic notice */}
      <div className="heuristic-notice">
        <span className="heuristic-icon">ℹ</span>
        <span>
          These are <strong>heuristic estimates</strong> derived from hostname analysis — not live network measurements.
          Use them to explore common performance patterns. For real data, try{' '}
          <a href="https://pagespeed.web.dev" target="_blank" rel="noopener noreferrer">PageSpeed Insights</a>.
        </span>
      </div>

      {/* Issues */}
      <div className="section-head">
        <h2 className="section-title">Issues detected</h2>
        <span className="section-count">{result.issues.length}</span>
      </div>
      <div className="issue-list">
        {result.issues.map(issue => (
          <IssueRow key={issue.id} issue={issue} />
        ))}
      </div>

      {/* Recommendations */}
      <div className="section-head" style={{ marginTop: 28 }}>
        <h2 className="section-title">Recommendations</h2>
        <span className="section-count">{result.recommendations.length}</span>
      </div>
      <div className="rec-list">
        {result.recommendations.map(rec => (
          <RecRow key={rec.id} rec={rec} />
        ))}
      </div>

      {/* Summary */}
      <div className="summary-card">
        <p className="summary-text">{result.summary}</p>
      </div>

      {/* Actions */}
      <div className="results-actions">
        <button className="btn btn-ghost" onClick={onReset}>← Analyze another</button>
        <div className="results-actions-right">
          <button className="btn btn-secondary" onClick={copyReport}>
            {copied ? '✓ Copied' : 'Copy report'}
          </button>
          <button className="btn btn-primary" onClick={downloadJson}>
            Download JSON
          </button>
        </div>
      </div>
    </section>
  );
}

function IssueRow({ issue }: { issue: Issue }) {
  return (
    <div className="issue-row">
      <div className="issue-row-left">
        <SeverityBadge severity={issue.severity} />
        <CategoryChip category={issue.category} />
      </div>
      <div className="issue-row-body">
        <p className="issue-title">{issue.title}</p>
        <p className="issue-detail">{issue.detail}</p>
      </div>
    </div>
  );
}

function RecRow({ rec }: { rec: Recommendation }) {
  return (
    <div className="rec-row">
      <div className="rec-row-left">
        <CategoryChip category={rec.category} />
        <EffortChip effort={rec.effort} />
      </div>
      <div className="rec-row-body">
        <p className="rec-title">{rec.title}</p>
        <p className="rec-detail">{rec.detail}</p>
      </div>
    </div>
  );
}

// ── App ───────────────────────────────────────────────────────────────────────

export default function App() {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<PerformanceResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function analyze(value: string) {
    setError('');
    setLoading(true);
    setResult(null);
    setTimeout(() => {
      try {
        setResult(analyzeWebsite(value));
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    }, 700);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (input.trim()) analyze(input);
  }

  function handleExample(ex: string) {
    setInput(ex);
    analyze(ex);
  }

  function reset() {
    setResult(null);
    setError('');
    setInput('');
    setTimeout(() => inputRef.current?.focus(), 50);
  }

  const showHero = !result && !loading;

  return (
    <div className="app">

      {/* ── Header ── */}
      <header className="header">
        <div className="header-inner">
          <div className="logo">
            <span className="logo-icon">⚡</span>
            <span className="logo-text">PerfSnap</span>
          </div>
          <div className="header-badges">
            <span className="hdr-badge">Local-first</span>
            <span className="hdr-badge">No API keys</span>
            <span className="hdr-badge">Free</span>
          </div>
          <nav className="nav">
            <a
              href="https://github.com/Mageester/perfsnap"
              target="_blank"
              rel="noopener noreferrer"
              className="nav-link"
            >
              GitHub
            </a>
          </nav>
        </div>
      </header>

      <main className="main">

        {/* ── Hero / input ── */}
        <section className="hero">
          {showHero && (
            <>
              <h1 className="hero-title">Website performance, snapped.</h1>
              <p className="hero-sub">
                Enter any URL for a heuristic performance audit — score, load estimate, issues, and
                categorised recommendations. Runs entirely in your browser. No keys, no backend.
              </p>
            </>
          )}

          <form className="search-form" onSubmit={handleSubmit}>
            <div className="input-wrap">
              <svg className="input-icon-svg" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <circle cx="9" cy="9" r="5.5" stroke="currentColor" strokeWidth="1.6" />
                <path d="M13.5 13.5L17 17" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
              <input
                ref={inputRef}
                className="url-input"
                type="text"
                placeholder="Enter a URL — e.g. stripe.com"
                value={input}
                onChange={e => { setInput(e.target.value); setError(''); }}
                autoFocus
                spellCheck={false}
                aria-label="Website URL"
              />
            </div>
            <button
              className="btn btn-primary btn-lg"
              type="submit"
              disabled={loading || !input.trim()}
            >
              {loading ? <span className="spinner" aria-hidden="true" /> : 'Analyze'}
            </button>
            {result && (
              <button type="button" className="btn btn-ghost btn-lg" onClick={reset}>
                Reset
              </button>
            )}
          </form>

          {error && <p className="error-msg" role="alert">⚠ {error}</p>}

          {showHero && (
            <div className="examples">
              <span className="examples-label">Try:</span>
              {EXAMPLES.map(ex => (
                <button
                  key={ex}
                  className="example-chip"
                  onClick={() => handleExample(ex)}
                  disabled={loading}
                >
                  {ex}
                </button>
              ))}
            </div>
          )}
        </section>

        {/* ── Loading ── */}
        {loading && (
          <div className="loading-state" aria-live="polite">
            <div className="loading-ring" aria-hidden="true" />
            <p className="loading-text">Running heuristic audit…</p>
          </div>
        )}

        {/* ── Results ── */}
        {result && !loading && <Results result={result} onReset={reset} />}

        {/* ── Feature grid (empty state) ── */}
        {showHero && (
          <section className="features" aria-label="Features">
            <FeatureCard icon="📊" title="Performance Score" desc="0–100 composite score from speed, weight, and request heuristics." />
            <FeatureCard icon="🔍" title="Platform Detection" desc="Recognises Shopify, WordPress, Vercel, Netlify, Cloudflare Pages, and more." />
            <FeatureCard icon="🏷" title="Severity Labels" desc="Issues ranked high / medium / low so you fix what matters most." />
            <FeatureCard icon="🗂" title="6 Audit Categories" desc="Images, JavaScript, Caching, Accessibility, SEO, and Mobile UX." />
            <FeatureCard icon="📋" title="Copy or Download" desc="Export a full markdown report or structured JSON in one click." />
            <FeatureCard icon="🔒" title="100 % Client-Side" desc="No backend, no API keys, no tracking. Runs entirely in your browser." />
          </section>
        )}
      </main>

      {/* ── Footer ── */}
      <footer className="footer">
        <p>
          PerfSnap is open source and free.{' '}
          <a href="https://github.com/Mageester/perfsnap" target="_blank" rel="noopener noreferrer">Star it on GitHub</a>
          {' '}or{' '}
          <a href="https://github.com/Mageester/perfsnap/blob/main/CONTRIBUTING.md" target="_blank" rel="noopener noreferrer">contribute</a>.
        </p>
        <p className="footer-sub">
          Scores are heuristic estimates — not live Lighthouse or PageSpeed data.{' '}
          <a href="https://github.com/Mageester/perfsnap/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">MIT License</a>
        </p>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, desc }: { icon: string; title: string; desc: string }) {
  return (
    <div className="feature-card">
      <span className="feature-icon" aria-hidden="true">{icon}</span>
      <h3 className="feature-title">{title}</h3>
      <p className="feature-desc">{desc}</p>
    </div>
  );
}
