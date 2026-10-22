import { useState, useRef } from 'react';
import {
  fetchAnalysis,
  heuristicAnalyze,
  type PerformanceResult,
  type PerformanceIssue,
  type PerformanceRecommendation,
  type Strategy,
} from './lib/analyze';

const EXAMPLES = ['stripe.com', 'github.com', 'notion.so', 'vercel.com', 'dev.to', 'cloudflare.com'];

const CATEGORY_LABELS: Record<string, string> = {
  images: 'Images', javascript: 'JavaScript', caching: 'Caching',
  accessibility: 'Accessibility', seo: 'SEO', mobile: 'Mobile',
};

const PLATFORM_LABELS: Record<string, string> = {
  shopify: 'Shopify', wordpress: 'WordPress', wix: 'Wix',
  squarespace: 'Squarespace', webflow: 'Webflow', 'github-pages': 'GitHub Pages',
  vercel: 'Vercel', netlify: 'Netlify', 'cloudflare-pages': 'Cloudflare Pages', unknown: 'Custom',
};

// ── Small UI components ───────────────────────────────────────────────────────

function ScoreRing({ score, label }: { score: number; label?: string }) {
  const r = 52;
  const circ = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;
  const color =
    score >= 90 ? 'var(--green)' : score >= 50 ? 'var(--yellow)' : score >= 25 ? 'var(--orange)' : 'var(--red)';

  return (
    <div className="score-ring-wrap">
      <svg width="120" height="120" viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r={r} fill="none" stroke="var(--border)" strokeWidth="9" />
        <circle cx="60" cy="60" r={r} fill="none" stroke={color} strokeWidth="9"
          strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
          transform="rotate(-90 60 60)"
          style={{ transition: 'stroke-dashoffset 0.7s cubic-bezier(.4,0,.2,1)' }} />
      </svg>
      <div className="score-ring-label">
        <span className="score-number" style={{ color }}>{score}</span>
        <span className="score-sub">{label ?? '/100'}</span>
      </div>
    </div>
  );
}

function MiniScore({ score, label }: { score: number; label: string }) {
  const color =
    score >= 90 ? 'var(--green)' : score >= 50 ? 'var(--yellow)' : score >= 25 ? 'var(--orange)' : 'var(--red)';
  return (
    <div className="mini-score">
      <span className="mini-score-value" style={{ color }}>{score}</span>
      <span className="mini-score-label">{label}</span>
    </div>
  );
}

function SeverityBadge({ severity }: { severity: string }) {
  return <span className={`severity-badge sev-${severity}`}>{severity}</span>;
}

function CategoryChip({ category }: { category: string }) {
  return <span className={`cat-chip cat-${category}`}>{CATEGORY_LABELS[category] ?? category}</span>;
}

function RiskBadge({ level }: { level: string }) {
  return <span className={`risk-badge risk-${level}`}>{level} risk</span>;
}

function SourceBadge({ source }: { source: PerformanceResult['source'] }) {
  if (source === 'pagespeed') {
    return <span className="source-badge source-real">Lighthouse data</span>;
  }
  if (source === 'heuristic-fallback') {
    return <span className="source-badge source-fallback">Heuristic fallback</span>;
  }
  return <span className="source-badge source-heuristic">Heuristic estimate</span>;
}

function MetricCard({ label, value, unit }: { label: string; value: string | number; unit?: string }) {
  return (
    <div className="metric-card">
      <span className="metric-value">{value}{unit && <span className="metric-unit">{unit}</span>}</span>
      <span className="metric-label">{label}</span>
    </div>
  );
}

function VitalCard({ label, displayValue, score }: { label: string; displayValue: string; score?: number | null }) {
  let color = 'var(--text-h)';
  if (score !== null && score !== undefined) {
    color = score >= 0.9 ? 'var(--green)' : score >= 0.5 ? 'var(--yellow)' : 'var(--red)';
  }
  return (
    <div className="vital-card">
      <span className="vital-value" style={{ color }}>{displayValue}</span>
      <span className="vital-label">{label}</span>
    </div>
  );
}

// ── Results ───────────────────────────────────────────────────────────────────

function Results({ result, onReset }: { result: PerformanceResult; onReset: () => void }) {
  const [copied, setCopied] = useState(false);
  const isPSI = result.source === 'pagespeed';

  function copyReport() {
    navigator.clipboard.writeText(result.reportText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function downloadJson() {
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `perfsnap-${result.hostname}-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const m = result.metrics;
  const hasVitals = m.firstContentfulPaint || m.largestContentfulPaint || m.totalBlockingTime || m.cumulativeLayoutShift;
  const cs = result.categoryScores;

  return (
    <section className="results" aria-label="Performance results">
      {/* Header */}
      <div className="results-header">
        <div className="results-meta">
          <p className="results-url" title={result.url}>{result.url}</p>
          <div className="results-badges">
            <SourceBadge source={result.source} />
            <RiskBadge level={result.riskLevel} />
            <span className="strategy-badge">{result.strategy}</span>
            {result.platform !== 'unknown' && (
              <span className="platform-badge">{PLATFORM_LABELS[result.platform]}</span>
            )}
          </div>
        </div>
        <ScoreRing score={result.score} />
      </div>

      {/* Category scores (PSI only) */}
      {isPSI && (cs.accessibility !== null || cs.seo !== null || cs.bestPractices !== null) && (
        <div className="category-scores">
          {cs.accessibility !== null && <MiniScore score={cs.accessibility} label="Accessibility" />}
          {cs.bestPractices !== null && <MiniScore score={cs.bestPractices} label="Best Practices" />}
          {cs.seo !== null && <MiniScore score={cs.seo} label="SEO" />}
        </div>
      )}

      {/* Core Web Vitals (PSI only) */}
      {hasVitals && (
        <>
          <div className="section-head">
            <h2 className="section-title">Core Web Vitals</h2>
          </div>
          <div className="vitals-grid">
            {m.firstContentfulPaint?.displayValue && (
              <VitalCard label="FCP" displayValue={m.firstContentfulPaint.displayValue} score={m.firstContentfulPaint.score} />
            )}
            {m.largestContentfulPaint?.displayValue && (
              <VitalCard label="LCP" displayValue={m.largestContentfulPaint.displayValue} score={m.largestContentfulPaint.score} />
            )}
            {m.totalBlockingTime?.displayValue && (
              <VitalCard label="TBT" displayValue={m.totalBlockingTime.displayValue} score={m.totalBlockingTime.score} />
            )}
            {m.cumulativeLayoutShift?.displayValue && (
              <VitalCard label="CLS" displayValue={m.cumulativeLayoutShift.displayValue} score={m.cumulativeLayoutShift.score} />
            )}
            {m.speedIndex?.displayValue && (
              <VitalCard label="Speed Index" displayValue={m.speedIndex.displayValue} score={m.speedIndex.score} />
            )}
          </div>
        </>
      )}

      {/* Page metrics */}
      {(m.totalByteWeight || m.requestCount !== null) && (
        <div className="metrics-grid" style={{ marginTop: hasVitals ? 16 : 0 }}>
          {m.totalByteWeight?.displayValue && (
            <MetricCard label="Page Weight" value={m.totalByteWeight.displayValue} />
          )}
          {m.requestCount !== null && (
            <MetricCard label="HTTP Requests" value={m.requestCount} />
          )}
        </div>
      )}

      {/* Data source notice */}
      <div className={`source-notice ${isPSI ? 'source-notice-real' : 'source-notice-heuristic'}`}>
        <span className="source-notice-icon">{isPSI ? '✓' : 'ℹ'}</span>
        <span>
          {isPSI ? (
            <>This report uses <strong>real Lighthouse lab data</strong> from Google PageSpeed Insights ({result.strategy} strategy).</>
          ) : result.source === 'heuristic-fallback' ? (
            <>
              <strong>Heuristic fallback</strong> — real analysis was unavailable. These are pattern-based estimates, not live measurements.
              For real data, try <a href="https://pagespeed.web.dev" target="_blank" rel="noopener noreferrer">PageSpeed Insights</a>.
            </>
          ) : (
            <>
              <strong>Heuristic estimate</strong> — pattern-based, not measured. Deploy to Cloudflare Pages for real PageSpeed data,
              or try <a href="https://pagespeed.web.dev" target="_blank" rel="noopener noreferrer">PageSpeed Insights</a>.
            </>
          )}
        </span>
      </div>

      {/* Issues */}
      {result.issues.length > 0 && (
        <>
          <div className="section-head">
            <h2 className="section-title">Issues</h2>
            <span className="section-count">{result.issues.length}</span>
          </div>
          <div className="issue-list">
            {result.issues.map((issue, i) => <IssueRow key={i} issue={issue} />)}
          </div>
        </>
      )}

      {/* Recommendations */}
      {result.recommendations.length > 0 && (
        <>
          <div className="section-head" style={{ marginTop: 28 }}>
            <h2 className="section-title">Recommendations</h2>
            <span className="section-count">{result.recommendations.length}</span>
          </div>
          <div className="rec-list">
            {result.recommendations.map((rec, i) => <RecRow key={i} rec={rec} />)}
          </div>
        </>
      )}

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
          <button className="btn btn-primary" onClick={downloadJson}>Download JSON</button>
        </div>
      </div>
    </section>
  );
}

function IssueRow({ issue }: { issue: PerformanceIssue }) {
  return (
    <div className="issue-row">
      <div className="issue-row-left">
        <SeverityBadge severity={issue.severity} />
        <CategoryChip category={issue.category} />
      </div>
      <div className="issue-row-body">
        <p className="issue-title">{issue.title}</p>
        {issue.displayValue && <p className="issue-display-value">{issue.displayValue}</p>}
        <p className="issue-detail">{issue.description}</p>
      </div>
    </div>
  );
}

function RecRow({ rec }: { rec: PerformanceRecommendation }) {
  return (
    <div className="rec-row">
      <div className="rec-row-left">
        <CategoryChip category={rec.category} />
        {rec.effort && <span className={`effort-chip effort-${rec.effort}`}>{rec.effort}</span>}
        {rec.priority && !rec.effort && <span className={`severity-badge sev-${rec.priority}`}>{rec.priority}</span>}
      </div>
      <div className="rec-row-body">
        <p className="rec-title">{rec.title}</p>
        {rec.savings && <p className="rec-savings">{rec.savings}</p>}
        <p className="rec-detail">{rec.description}</p>
      </div>
    </div>
  );
}

// ── App ───────────────────────────────────────────────────────────────────────

export default function App() {
  const [input, setInput] = useState('');
  const [strategy, setStrategy] = useState<Strategy>('mobile');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<PerformanceResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function analyze(value: string) {
    setError('');
    setLoading(true);
    setResult(null);
    try {
      const r = await fetchAnalysis(value, strategy);
      setResult(r);
    } catch {
      try {
        setResult(heuristicAnalyze(value, strategy));
      } catch (e2) {
        setError((e2 as Error).message);
      }
    } finally {
      setLoading(false);
    }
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
      {/* Header */}
      <header className="header">
        <div className="header-inner">
          <div className="logo">
            <span className="logo-icon">⚡</span>
            <span className="logo-text">PerfSnap</span>
          </div>
          <div className="header-badges">
            <span className="hdr-badge">Real Lighthouse data</span>
            <span className="hdr-badge">No API key required</span>
            <span className="hdr-badge">Free</span>
          </div>
          <nav className="nav">
            <a href="https://github.com/Mageester/perfsnap" target="_blank" rel="noopener noreferrer" className="nav-link">GitHub</a>
          </nav>
        </div>
      </header>

      <main className="main">
        {/* Hero */}
        <section className="hero">
          {showHero && (
            <>
              <h1 className="hero-title">Real performance data, instantly.</h1>
              <p className="hero-sub">
                Enter any URL for a real Lighthouse audit via Google PageSpeed Insights — Core Web Vitals, issues,
                and recommendations. Free, open source, no API key required.
              </p>
            </>
          )}

          <form className="search-form" onSubmit={handleSubmit}>
            <div className="input-wrap">
              <svg className="input-icon-svg" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <circle cx="9" cy="9" r="5.5" stroke="currentColor" strokeWidth="1.6" />
                <path d="M13.5 13.5L17 17" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
              <input ref={inputRef} className="url-input" type="text"
                placeholder="Enter a URL — e.g. stripe.com" value={input}
                onChange={e => { setInput(e.target.value); setError(''); }}
                autoFocus spellCheck={false} aria-label="Website URL" />
            </div>

            <div className="strategy-toggle">
              <button type="button" className={`strat-btn ${strategy === 'mobile' ? 'strat-active' : ''}`}
                onClick={() => setStrategy('mobile')}>Mobile</button>
              <button type="button" className={`strat-btn ${strategy === 'desktop' ? 'strat-active' : ''}`}
                onClick={() => setStrategy('desktop')}>Desktop</button>
            </div>

            <button className="btn btn-primary btn-lg" type="submit" disabled={loading || !input.trim()}>
              {loading ? <span className="spinner" aria-hidden="true" /> : 'Analyze'}
            </button>
            {result && <button type="button" className="btn btn-ghost btn-lg" onClick={reset}>Reset</button>}
          </form>

          {error && <p className="error-msg" role="alert">⚠ {error}</p>}

          {showHero && (
            <div className="examples">
              <span className="examples-label">Try:</span>
              {EXAMPLES.map(ex => (
                <button key={ex} className="example-chip" onClick={() => handleExample(ex)} disabled={loading}>{ex}</button>
              ))}
            </div>
          )}
        </section>

        {/* Loading */}
        {loading && (
          <div className="loading-state" aria-live="polite">
            <div className="loading-ring" aria-hidden="true" />
            <p className="loading-text">Running Lighthouse audit via PageSpeed Insights…</p>
            <p className="loading-sub">This takes 10–30 seconds for real data.</p>
          </div>
        )}

        {/* Results */}
        {result && !loading && <Results result={result} onReset={reset} />}

        {/* Features (empty state) */}
        {showHero && (
          <section className="features" aria-label="Features">
            <FeatureCard icon="🔬" title="Real Lighthouse Data" desc="Actual lab measurements from Google PageSpeed Insights — FCP, LCP, TBT, CLS, Speed Index." />
            <FeatureCard icon="📱" title="Mobile & Desktop" desc="Toggle between mobile and desktop strategies to see how your site performs on each." />
            <FeatureCard icon="🏷" title="Severity Labels" desc="Issues ranked by impact so you fix what matters most." />
            <FeatureCard icon="🗂" title="Multi-Category Audit" desc="Performance, Accessibility, SEO, and Best Practices — all in one report." />
            <FeatureCard icon="📋" title="Export Anywhere" desc="Copy a full markdown report or download structured JSON." />
            <FeatureCard icon="🔄" title="Smart Fallback" desc="Heuristic analysis keeps PerfSnap useful even without the backend." />
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="footer">
        <p>
          PerfSnap is open source.{' '}
          <a href="https://github.com/Mageester/perfsnap" target="_blank" rel="noopener noreferrer">Star on GitHub</a>
          {' · '}
          <a href="https://github.com/Mageester/perfsnap/blob/main/CONTRIBUTING.md" target="_blank" rel="noopener noreferrer">Contribute</a>
        </p>
        <p className="footer-sub">
          Real data powered by Google PageSpeed Insights. Local fallback uses heuristic estimates.{' '}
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
