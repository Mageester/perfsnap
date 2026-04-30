import { useState, useRef } from 'react';
import { analyzeWebsite, type PerformanceResult } from './lib/analyze';

const EXAMPLES = ['github.com', 'stripe.com', 'notion.so', 'vercel.com', 'linear.app'];

function ScoreRing({ score }: { score: number }) {
  const r = 54;
  const circ = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;
  const color =
    score >= 80 ? '#22c55e' : score >= 60 ? '#eab308' : score >= 40 ? '#f97316' : '#ef4444';

  return (
    <div className="score-ring-wrap">
      <svg width="128" height="128" viewBox="0 0 128 128">
        <circle cx="64" cy="64" r={r} fill="none" stroke="var(--border)" strokeWidth="10" />
        <circle
          cx="64" cy="64" r={r} fill="none"
          stroke={color} strokeWidth="10"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform="rotate(-90 64 64)"
          style={{ transition: 'stroke-dashoffset 0.6s ease' }}
        />
      </svg>
      <div className="score-ring-label">
        <span className="score-number" style={{ color }}>{score}</span>
        <span className="score-sub">/100</span>
      </div>
    </div>
  );
}

function RiskBadge({ level }: { level: PerformanceResult['riskLevel'] }) {
  return <span className={`risk-badge risk-${level}`}>{level}</span>;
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

function Results({ result, onReset }: { result: PerformanceResult; onReset: () => void }) {
  const [copied, setCopied] = useState(false);

  function copySummary() {
    navigator.clipboard.writeText(result.summary).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <section className="results">
      <div className="results-header">
        <div className="results-meta">
          <p className="results-url">{result.url}</p>
          <div className="results-risk-row">
            <span>Risk level:</span>
            <RiskBadge level={result.riskLevel} />
          </div>
        </div>
        <ScoreRing score={result.score} />
      </div>

      <div className="metrics-grid">
        <MetricCard label="Load Time" value={result.loadTime} unit="s" />
        <MetricCard label="Page Weight" value={result.pageWeight} unit=" KB" />
        <MetricCard label="Requests" value={result.requests} />
      </div>

      <div className="lists-grid">
        <div className="list-card">
          <h3 className="list-title issues-title">Issues detected</h3>
          <ul className="issue-list">
            {result.issues.map((issue, i) => (
              <li key={i} className="issue-item">
                <span className="issue-dot" />
                {issue}
              </li>
            ))}
          </ul>
        </div>
        <div className="list-card">
          <h3 className="list-title rec-title">Recommendations</h3>
          <ul className="rec-list">
            {result.recommendations.map((rec, i) => (
              <li key={i} className="rec-item">
                <span className="rec-check">✓</span>
                {rec}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="summary-card">
        <p className="summary-text">{result.summary}</p>
      </div>

      <div className="results-actions">
        <button className="btn btn-secondary" onClick={onReset}>Analyze another</button>
        <button className="btn btn-primary" onClick={copySummary}>
          {copied ? '✓ Copied!' : 'Copy summary'}
        </button>
      </div>
    </section>
  );
}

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
    }, 800);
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

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <div className="logo">
            <span className="logo-icon">⚡</span>
            <span className="logo-text">PerfSnap</span>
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
        {!result && (
          <section className="hero">
            <div className="hero-badge">Free · No signup · Instant</div>
            <h1 className="hero-title">Snap your site's performance</h1>
            <p className="hero-sub">
              Enter any URL and get a realistic performance snapshot — score, load time, issues, and
              actionable recommendations.
            </p>

            <form className="search-form" onSubmit={handleSubmit}>
              <div className="input-wrap">
                <span className="input-icon">🔍</span>
                <input
                  ref={inputRef}
                  className="url-input"
                  type="text"
                  placeholder="Enter a URL — e.g. stripe.com"
                  value={input}
                  onChange={e => { setInput(e.target.value); setError(''); }}
                  autoFocus
                  spellCheck={false}
                />
              </div>
              <button
                className="btn btn-primary btn-lg"
                type="submit"
                disabled={loading || !input.trim()}
              >
                {loading ? <span className="spinner" /> : 'Analyze'}
              </button>
            </form>

            {error && <p className="error-msg">⚠ {error}</p>}

            <div className="examples">
              <span className="examples-label">Try an example:</span>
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
          </section>
        )}

        {loading && (
          <div className="loading-state">
            <div className="loading-ring" />
            <p className="loading-text">Analyzing performance…</p>
          </div>
        )}

        {result && !loading && <Results result={result} onReset={reset} />}

        {!result && !loading && (
          <section className="features">
            <div className="feature-card">
              <span className="feature-icon">📊</span>
              <h3>Performance Score</h3>
              <p>Composite score from 0–100 covering speed, weight, and request count.</p>
            </div>
            <div className="feature-card">
              <span className="feature-icon">🔎</span>
              <h3>Issue Detection</h3>
              <p>Identifies common bottlenecks like render-blocking scripts and unoptimized images.</p>
            </div>
            <div className="feature-card">
              <span className="feature-icon">✅</span>
              <h3>Recommendations</h3>
              <p>Actionable fixes ranked by impact so you know exactly what to tackle first.</p>
            </div>
            <div className="feature-card">
              <span className="feature-icon">📋</span>
              <h3>Copy Summary</h3>
              <p>One-click copy of a plain-English summary to share with your team or client.</p>
            </div>
          </section>
        )}
      </main>

      <footer className="footer">
        <p>PerfSnap — open source performance snapshot tool. Scores are illustrative, not live measurements.</p>
        <p>
          <a
            href="https://github.com/Mageester/perfsnap"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
          {' · '}
          <a
            href="https://github.com/Mageester/perfsnap/blob/main/LICENSE"
            target="_blank"
            rel="noopener noreferrer"
          >
            MIT License
          </a>
        </p>
      </footer>
    </div>
  );
}
