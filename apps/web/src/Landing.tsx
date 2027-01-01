import { useState } from 'react';
import { ArrowRight, Check, CircleHelp, FileText, RotateCcw, ShieldCheck, X } from 'lucide-react';
import { SiteFooter, SiteHeader } from './Site';
import { VerdictGuide } from './HelpPages';
import './styles/landing.css';

const samples = [
  { id: 'recovery', tab: 'Recovery time', claim: 'Harbor Checkout recovered completely after 14 minutes.',
    title: 'Incident review', passage: 'Harbor Checkout was fully restored after 28 minutes.', highlight: '28 minutes',
    context: 'The status update reported the first improvement at 14 minutes.',
    verdict: 'Contradicted', state: 'contradicted', icon: X, reason: 'The first improvement came before full recovery.' },
  { id: 'latency', tab: 'Response time', claim: 'After recovery, Harbor Checkout had a 95th percentile latency of 410 milliseconds.',
    title: 'Recovery monitoring notes', passage: 'After Harbor Checkout recovered, its 95th percentile response time was 410 milliseconds.',
    highlight: '410 milliseconds', context: 'The same notes report a median of 180 milliseconds.',
    verdict: 'Supported', state: 'supported', icon: Check, reason: 'The claim matches the percentile and the measurement window.' },
  { id: 'cause', tab: 'Root cause', claim: 'A DNS provider outage caused the Harbor Checkout incident.',
    title: 'Incident review', passage: 'The team isolated the failing queue consumer and switched routing to the backup worker pool.',
    highlight: '', context: 'The three reports describe impact, mitigation, and recovery.',
    verdict: 'Insufficient evidence', state: 'insufficient_evidence', icon: CircleHelp, reason: 'The reports do not establish a DNS provider outage.' },
] as const;

export function Landing() {
  const [active, setActive] = useState(0);
  const [replay, setReplay] = useState(0);
  const sample = samples[active];
  const Icon = sample.icon;
  const [before, after] = sample.highlight ? sample.passage.split(sample.highlight) : [sample.passage, ''];

  return <div className="landing" id="home">
    <a className="skip-link" href="#landing-main">Skip to content</a>
    <SiteHeader active="home" />
    <main id="landing-main" tabIndex={-1} className="landing-container">
      <section className="landing-hero" aria-labelledby="landing-title">
        <div className="landing-copy">
          <h1 id="landing-title">Trace every claim to its source.</h1>
          <p>Give CitationGuard your documents and an answer. See what the sources support, contradict, or leave unresolved.</p>
          <div className="landing-actions">
            <a className="button primary" href="#workspace">Open workspace <ArrowRight size={17} aria-hidden="true" /></a>
            <a className="landing-demo-link" href="#workspace/incident">Try the example <ArrowRight size={16} aria-hidden="true" /></a>
          </div>
          <p className="landing-privacy"><ShieldCheck size={16} aria-hidden="true" />Verification runs in your browser.</p>
        </div>
        <section id="demo" className="trace" aria-labelledby="trace-title">
          <div className="trace-heading">
            <div><h2 id="trace-title">Follow the evidence</h2><p>Harbor Checkout incident · three reports</p></div>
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
              <figcaption><FileText size={15} aria-hidden="true" />{sample.title}</figcaption>
              <blockquote>{before}{sample.highlight && <mark>{sample.highlight}</mark>}{after}</blockquote>
              <p className="trace-context">{sample.context}</p>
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
      <section className="landing-details" aria-labelledby="landing-details-title">
        <div className="details-intro"><h2 id="landing-details-title">Read the verdict. Check the quote.</h2>
          <p>Each claim has a verdict and the passages used to reach it. The score summarizes support across your documents.</p>
          <a className="landing-demo-link" href="#docs">Read the user guide <ArrowRight size={16} aria-hidden="true" /></a>
        </div>
        <VerdictGuide />
      </section>
    </main>
    <SiteFooter />
  </div>;
}
