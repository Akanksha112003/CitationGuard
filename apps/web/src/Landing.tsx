import { useState } from 'react';
import { ArrowDown, ArrowRight, Check, CircleHelp, FileText, RotateCcw, ShieldCheck, X } from 'lucide-react';
import { Appearance } from './Appearance';
import './styles/landing.css';

const samples = [
  { id: 'launch', tab: 'Launch year', claim: 'Project Atlas launched in 2022.', highlight: '2022', verdict: 'Supported',
    state: 'supported', icon: Check, reason: 'The source gives the same launch year.' },
  { id: 'team', tab: 'Team size', claim: 'Project Atlas launched with 15 engineers.', highlight: '12 engineers', verdict: 'Contradicted',
    state: 'contradicted', icon: X, reason: 'The source says 12 engineers.' },
  { id: 'owner', tab: 'Acquisition', claim: 'Microsoft acquired Project Atlas in 2024.', highlight: '', verdict: 'Insufficient evidence',
    state: 'insufficient_evidence', icon: CircleHelp, reason: 'The source does not mention an acquisition.' },
] as const;

const source = 'Project Atlas launched in 2022 with 12 engineers and an initial budget of $500,000.';

export function Landing() {
  const [active, setActive] = useState(0);
  const [replay, setReplay] = useState(0);
  const sample = samples[active];
  const Icon = sample.icon;
  const [before, after] = sample.highlight ? source.split(sample.highlight) : [source, ''];

  return <div className="landing" id="home">
    <a className="skip-link" href="#landing-main">Skip to content</a>
    <header className="landing-header">
      <div className="landing-container landing-header-inner">
        <a href="#home" className="landing-brand"><ShieldCheck size={22} aria-hidden="true" />CitationGuard</a>
        <nav aria-label="Site" className="landing-nav">
          <a href="#workflow">How it works</a>
          <Appearance />
          <a className="button" href="#workspace">Workspace</a>
        </nav>
      </div>
    </header>
    <main id="landing-main" tabIndex={-1} className="landing-container">
      <section className="landing-hero" aria-labelledby="landing-title">
        <div className="landing-copy">
          <h1 id="landing-title">Trace every claim to its source.</h1>
          <p>Give CitationGuard your documents and an answer. See what the sources support, contradict, or leave unresolved.</p>
          <div className="landing-actions">
            <a className="button primary" href="#workspace">Open workspace <ArrowRight size={17} aria-hidden="true" /></a>
            <a className="landing-demo-link" href="#demo">Try the example <ArrowDown size={16} aria-hidden="true" /></a>
          </div>
          <p className="landing-privacy"><ShieldCheck size={16} aria-hidden="true" />Verification runs in your browser.</p>
        </div>
        <section id="demo" className="trace" aria-labelledby="trace-title">
          <div className="trace-heading">
            <div><h2 id="trace-title">Follow the evidence</h2><p>Project Atlas example</p></div>
            <button className="trace-replay" aria-label="Replay evidence animation" onClick={() => setReplay(current => current + 1)}>
              <RotateCcw size={17} aria-hidden="true" />
            </button>
          </div>
          <div className="trace-options" aria-label="Example claims">
            {samples.map((item, index) => <button key={item.id} aria-pressed={active === index} onClick={() => {
              setActive(index);
              setReplay(current => current + 1);
            }}>{item.tab}</button>)}
          </div>
          <div className="trace-sequence" key={replay} aria-live="polite">
            <div className="trace-claim"><span>Claim</span><p>{sample.claim}</p></div>
            <div className="trace-connection" aria-hidden="true"><i /></div>
            <figure className="trace-source">
              <figcaption><FileText size={15} aria-hidden="true" />Project brief</figcaption>
              <blockquote>{before}{sample.highlight && <mark>{sample.highlight}</mark>}{after}</blockquote>
              <div className="trace-scan" aria-hidden="true" />
            </figure>
            <div className="trace-connection second" aria-hidden="true"><i /></div>
            <div className="trace-verdict">
              <span className={'trace-verdict-icon ' + sample.state}><Icon size={19} aria-hidden="true" /></span>
              <div><strong>{sample.verdict}</strong><p>{sample.reason}</p></div>
            </div>
          </div>
        </section>
      </section>
      <section className="landing-workflow" id="workflow" aria-labelledby="workflow-title">
        <h2 id="workflow-title">How verification works</h2>
        <ol>
          <li><h3>Add your sources</h3><p>Paste source text or upload one or more PDF and TXT files.</p></li>
          <li><h3>Review the claims</h3><p>Split the answer into factual claims and edit them before running verification.</p></li>
          <li><h3>Check the evidence</h3><p>Inspect quotations, trace PDF page numbers, and export the report.</p></li>
        </ol>
      </section>
    </main>
    <footer className="landing-footer landing-container"><span>CitationGuard</span>
      <a href="https://github.com/Akanksha112003/CitationGuard" target="_blank" rel="noreferrer">Source on GitHub <ArrowRight size={14} aria-hidden="true" /></a>
    </footer>
  </div>;
}
