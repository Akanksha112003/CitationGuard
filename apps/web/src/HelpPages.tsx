import { useState } from 'react';
import { ArrowRight, ArrowUpRight, ChevronDown, Copy, Mail } from 'lucide-react';
import { contactAddress, SiteFooter, SiteHeader } from './Site';
import { examples } from './examples';

const steps = [
  ['Add sources', 'Open the workspace. Paste a passage or upload TXT and PDF files. A good source directly mentions the people, numbers, or dates in the answer.'],
  ['Add the answer', 'Paste the answer you want to check. Choose Review claims if you want to split, add, remove, or edit statements before verification.'],
  ['Verify and read the report', 'Choose Verify claims. Select a result to see its quoted evidence. PDF quotations include a page number when available.'],
  ['Keep a copy', 'Use Export to download JSON, Markdown, or CSV. Save locally keeps a draft in this browser for later.'],
] as const;

export const verdictGuide = [
  ['Supported', 'A passage backs up the claim.', 'supported'],
  ['Contradicted', 'A passage says something incompatible with the claim.', 'contradicted'],
  ['Insufficient evidence', 'The sources do not give enough information to decide.', 'insufficient_evidence'],
  ['Conflicting evidence', 'Some passages support the claim and others contradict it.', 'conflicting_evidence'],
] as const;

export function VerdictGuide() {
  return <dl className="verdict-guide">
    {verdictGuide.map(([name, meaning, state]) => <div key={state}><dt><i className={state} aria-hidden="true" />{name}</dt><dd>{meaning}</dd></div>)}
  </dl>;
}

function CopyExample() {
  const incident = examples.incident;
  const [status, setStatus] = useState('');
  const source = (incident.documents ?? []).map(doc => doc.text).join('\n\n');
  async function copy(label: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus(label + ' copied.');
    } catch {
      setStatus('Clipboard access is unavailable. Select the text below and copy it.');
    }
  }
  return <section className="guide-example" aria-labelledby="copy-example-title">
    <h2 id="copy-example-title">Try an incident review</h2>
    <p>Paste the sources and answer into their matching fields, then verify. Look for the difference between the first improvement and full recovery.</p>
    <div className="copy-example-grid">
      <div><div className="copy-example-heading"><h3>Source text</h3><button className="button compact" onClick={() => void copy('Sources', source)}><Copy size={14} aria-hidden="true" />Copy sources</button></div>
        <pre tabIndex={0} aria-label="Example source text">{source}</pre></div>
      <div><div className="copy-example-heading"><h3>Answer</h3><button className="button compact" onClick={() => void copy('Answer', incident.answer)}><Copy size={14} aria-hidden="true" />Copy answer</button></div>
        <pre tabIndex={0} aria-label="Example answer">{incident.answer}</pre></div>
    </div>
    <p role="status">{status}</p>
    <p>To see filenames on the citations, choose <strong>Incident review across three reports</strong> from Load example in the workspace.</p>
    <a className="landing-demo-link" href="#workspace">Open workspace <ArrowRight size={16} aria-hidden="true" /></a>
  </section>;
}

export function Guide() {
  return <div className="landing">
    <a className="skip-link" href="#docs-content">Skip to guide</a>
    <SiteHeader active="docs" />
    <main id="docs-content" tabIndex={-1} className="landing-container help-page">
      <div className="help-intro">
        <h1>User guide</h1><p>Check an answer, read its evidence, and keep a copy of the report.</p>
        <a className="button primary" href="#workspace">Open workspace <ArrowRight size={16} aria-hidden="true" /></a>
      </div>
      <div className="guide-grid">
        <section aria-labelledby="guide-start"><h2 id="guide-start">Run your first check</h2>
          <ol className="guide-steps">{steps.map(([title, copy]) => <li key={title}><h3>{title}</h3><p>{copy}</p></li>)}</ol>
        </section>
        <section aria-labelledby="guide-verdicts"><h2 id="guide-verdicts">What the verdicts mean</h2><VerdictGuide />
          <p className="guide-callout">A groundedness score of 75% means three out of four claims were supported by the supplied documents.</p>
        </section>
      </div>
      <CopyExample />
      <section className="guide-faq" aria-labelledby="guide-faq"><h2 id="guide-faq">Common questions</h2>
        <details><summary>Can I use it offline?<ChevronDown size={16} aria-hidden="true" /></summary><p>Yes, after the app and models have been downloaded. Run verification once while online, then use the same browser. If the browser clears its cache, download the models again.</p></details>
        <details><summary>Why did a PDF upload fail?<ChevronDown size={16} aria-hidden="true" /></summary><p>The PDF needs selectable text and must be 15 MB or smaller. For a scanned document, run text recognition before uploading or paste the extracted text.</p></details>
        <details><summary>Does CitationGuard check the web?<ChevronDown size={16} aria-hidden="true" /></summary><p>No. It compares claims with the sources you provide. Open the cited passage to confirm an important result.</p></details>
      </section>
    </main>
    <SiteFooter />
  </div>;
}

export function Contact() {
  return <div className="landing">
    <a className="skip-link" href="#contact-content">Skip to contact form</a>
    <SiteHeader active="contact" />
    <main id="contact-content" tabIndex={-1} className="landing-container help-page">
      <div className="contact-layout">
        <div className="help-intro">
          <h1>Contact us</h1><p>Send a question, tell us about a problem, or suggest an improvement.</p>
          <a className="contact-address" href={'mailto:' + contactAddress}><Mail size={17} aria-hidden="true" />{contactAddress}</a>
        </div>
        <form className="contact-form" action="https://mail.google.com/mail/" method="get" target="_blank" rel="noopener noreferrer" aria-labelledby="draft-title">
          <h2 id="draft-title">Write a message</h2>
          <input type="hidden" name="view" value="cm" /><input type="hidden" name="fs" value="1" />
          <input type="hidden" name="to" value={contactAddress} />
          <label htmlFor="contact-subject">Subject</label>
          <input id="contact-subject" name="su" placeholder="What can we help with?" maxLength={120} required autoComplete="off" />
          <label htmlFor="contact-message">Message</label>
          <textarea id="contact-message" name="body" placeholder="Tell us a little about your question…" rows={6} maxLength={1500} required />
          <p id="contact-hint">Gmail opens in a new tab with a draft. Review and send it from your account.</p>
          <button className="button primary" type="submit" aria-describedby="contact-hint">Open in Gmail <ArrowUpRight size={16} aria-hidden="true" /></button>
        </form>
      </div>
    </main>
    <SiteFooter />
  </div>;
}
