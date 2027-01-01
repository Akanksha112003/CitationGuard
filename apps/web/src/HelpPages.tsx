import { useState } from 'react';
import { ArrowRight, ArrowUpRight, ChevronDown, Copy, Download, Mail } from 'lucide-react';
import { contactAddress, SiteFooter, SiteHeader } from './Site';
import { examples } from './examples';

const steps = [
  ['Add sources', 'Open the workspace. Paste a passage or upload TXT and PDF files. A good source directly mentions the people, numbers, or dates in the answer.'],
  ['Add the answer', 'Paste the answer into Answer and claims. A claim is one statement you can check, such as “The service recovered at 9:40.”'],
  ['Verify and read the report', 'Leave Hybrid selected for your first check and choose Verify claims. Select a result to see the exact words from the source. A PDF quote can include the page number.'],
  ['Keep a copy', 'Use Export to download the verification report. Under Local draft, open Options and choose Save current work to keep your sources, answer, and claim edits in this browser.'],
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
  const example = examples.interview;
  const [status, setStatus] = useState('');
  const source = (example.documents ?? []).map(doc => doc.text).join('\n\n');
  async function copy(label: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus(label + ' copied.');
    } catch {
      setStatus('Clipboard access is unavailable. Select the text below and copy it.');
    }
  }
  return <section className="guide-example" aria-labelledby="copy-example-title">
    <h2 id="copy-example-title">Try a migration readiness review</h2>
    <p>Seven sample documents include a signed rollout decision, a draft proposal, pilot metrics, and two records that disagree about how long backups are kept. Check the draft executive summary against them.</p>
    <div className="example-start">
      <a className="button primary" href="#workspace/interview">Try this example <ArrowRight size={16} aria-hidden="true" /></a>
      <p>Fills the current workspace with the sample sources and answer. Then click <strong>Verify claims</strong>.</p>
    </div>
    <details className="example-notes">
      <summary>What to look for in the report</summary>
      <ul>
        <li>The signed decision approves the EU pilot. The proposed global rollout is still a draft.</li>
        <li>The pilot report separates the 182 ms p95 from the 76 ms median. The write-quality report gives the measured rate and its release threshold.</li>
        <li>The backup runbook and production audit disagree. Open that claim to see both quotations.</li>
        <li>The sources leave the hosting-cost savings claim unresolved.</li>
      </ul>
    </details>
    <h3 className="example-manual-title">Try it with a TXT upload</h3>
    <ol className="guide-steps copy-steps">
      <li>Choose <strong>Download source TXT</strong> and <strong>Copy answer</strong>.</li>
      <li><a className="manual-example-link" href="#workspace" target="_blank" rel="noopener">Open a fresh workspace</a>, upload <strong>northstar-migration-sources.txt</strong>, and paste the answer into <strong>Answer and claims</strong>.</li>
      <li>Keep <strong>Hybrid (recommended)</strong> selected and choose <strong>Verify claims</strong>. Open the backup retention result to compare the conflicting passages.</li>
    </ol>
    <div className="copy-example-grid">
      <div><div className="copy-example-heading"><h3>Source text</h3><a className="button compact" download="northstar-migration-sources.txt"
        href={'data:text/plain;charset=utf-8,' + encodeURIComponent(source)}><Download size={14} aria-hidden="true" />Download source TXT</a></div>
        <pre tabIndex={0} aria-label="Example source text">{source}</pre>
        <button className="text-button" onClick={() => void copy('Sources', source)}><Copy size={14} aria-hidden="true" />Copy sources instead</button>
      </div>
      <div><div className="copy-example-heading"><h3>Answer</h3><button className="button compact" onClick={() => void copy('Answer', example.answer)}><Copy size={14} aria-hidden="true" />Copy answer</button></div>
        <pre tabIndex={0} aria-label="Example answer">{example.answer}</pre></div>
    </div>
    <p role="status">{status}</p>
    <p>Prefer to paste the sources? Use <strong>Copy sources instead</strong>, paste into <strong>Source documents</strong>, then return here to copy the answer.</p>
    <p>Use <strong>Try this example</strong> to see citations attributed to each of the seven original source names.</p>
    <a className="landing-demo-link" href="#workspace">Open workspace <ArrowRight size={16} aria-hidden="true" /></a>
  </section>;
}

export function Guide() {
  return <div className="landing">
    <a className="skip-link" href="#docs-content">Skip to guide</a>
    <SiteHeader active="docs" />
    <main id="docs-content" tabIndex={-1} className="landing-container help-page">
      <div className="help-intro">
        <h1>User guide</h1>
        <p className="guide-definition">CitationGuard helps you check an answer against documents you provide. It breaks the answer into claims, shows which ones the documents support or contradict, and quotes the passages so you can check for yourself. If the sources disagree or leave a question open, it tells you that too. Your documents are processed in your browser.</p>
        <a className="button primary" href="#workspace">Open workspace <ArrowRight size={16} aria-hidden="true" /></a>
      </div>
      <CopyExample />
      <div className="guide-grid">
        <section aria-labelledby="guide-start"><h2 id="guide-start">Run your first check</h2>
          <ol className="guide-steps">{steps.map(([title, copy]) => <li key={title}><h3>{title}</h3><p>{copy}</p></li>)}</ol>
        </section>
        <section aria-labelledby="guide-verdicts"><h2 id="guide-verdicts">What the verdicts mean</h2><VerdictGuide />
          <p className="guide-callout">A groundedness score of 75% means three out of four claims were supported by the supplied documents.</p>
        </section>
      </div>
      <section className="guide-settings" aria-labelledby="guide-settings-title">
        <h2 id="guide-settings-title">What the controls do</h2>
        <div className="guide-grid">
          <div><h3>Split the answer into claims</h3>
            <p><strong>Review claims</strong> makes one editable claim per sentence. You can then add, edit, or remove claims.</p>
            <p><strong>Split with AI</strong> is optional. It tries to break a sentence like “Harbor Checkout recovered in 28 minutes and no payments were lost” into separate statements. It uses a small on-device model named SmolLM2. Check the proposed wording before you run verification.</p>
          </div>
          <div><h3>Choose how to find evidence</h3>
            <ul className="guide-modes">
              <li><strong>Hybrid (recommended)</strong> finds passages by both matching words and similar meaning.</li>
              <li><strong>Exact words (lexical)</strong> helps when you know a name, date, account code, or number.</li>
              <li><strong>Similar meaning (semantic)</strong> helps when the answer rephrases the source.</li>
            </ul>
            <p>These options change which passages are found. The verification model then checks whether those passages support each claim.</p>
          </div>
        </div>
      </section>
      <section className="guide-faq" aria-labelledby="guide-faq"><h2 id="guide-faq">Common questions</h2>
        <details><summary>Can I use it offline?<ChevronDown size={16} aria-hidden="true" /></summary><p>Yes, after the app and models have been downloaded. Run verification once while online, then use the same browser. If the browser clears its cache, download the models again.</p></details>
        <details><summary>Can I upload a full research paper?<ChevronDown size={16} aria-hidden="true" /></summary><p>Yes. A PDF can be up to 15 MB per file and needs selectable text. For a scanned document, run text recognition before uploading. Charts and image-only figures are outside the text check, and tables can lose their layout. Open the original PDF page when a result depends on a figure or table.</p></details>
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
