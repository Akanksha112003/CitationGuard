import { useMemo, useState } from 'react';
import { Check, CircleHelp, Copy, Download, FileCheck2, FileText, Search, X, TriangleAlert } from 'lucide-react';
import type { VerificationReport, Verdict } from '@citationguard/engine';

export const verdicts = {
  supported: { label: 'Supported', icon: Check },
  contradicted: { label: 'Contradicted', icon: X },
  insufficient_evidence: { label: 'Insufficient', icon: CircleHelp },
  conflicting_evidence: { label: 'Conflicting', icon: TriangleAlert },
};

type Format = 'json' | 'md' | 'csv';
const spreadsheetField = (value: string) => '"' + (/^\s*[=+@-]/u.test(value) ? "'" + value : value).replaceAll('"', '""') + '"';

function download(report: VerificationReport, format: Format) {
  const markdown = ['# CitationGuard verification report',
    'Groundedness: ' + Math.round(report.summary.groundednessScore * 100) + '%',
    ...report.results.flatMap(result => [
      '## ' + verdicts[result.verdict].label, result.claim.text, result.explanation,
      ...result.evidence.flatMap(({ chunk }) => [
        chunk.documentName + (chunk.pageNumber ? ', page ' + chunk.pageNumber : ''),
        chunk.text.split(/\r?\n/).map(line => '> ' + line).join('\n'),
      ]),
    ])].join('\n\n');
  const csv = [
    ['Claim', 'Verdict', 'Source', 'Page', 'Evidence'],
    ...report.results.map(({ claim, verdict, bestEvidence }) => [
      claim.text, verdicts[verdict].label, bestEvidence?.chunk.documentName ?? '',
      String(bestEvidence?.chunk.pageNumber ?? ''), bestEvidence?.chunk.text ?? '',
    ]),
  ].map(row => row.map(spreadsheetField).join(',')).join('\r\n');
  const content = format === 'json' ? JSON.stringify(report, null, 2) : format === 'md' ? markdown : csv;
  const mime = { json: 'application/json', md: 'text/markdown', csv: 'text/csv' };
  const url = URL.createObjectURL(new Blob([content], { type: mime[format] }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'citationguard-report.' + format;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Report({ report, busy }: { report?: VerificationReport; busy: boolean }) {
  const [query, setQuery] = useState('');
  const [verdict, setVerdict] = useState<Verdict | ''>('');
  const [selection, setSelection] = useState('');
  const [message, setMessage] = useState('');
  const results = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return (report?.results ?? []).filter(result => (!verdict || result.verdict === verdict) &&
      (!term || [result.claim.text, ...result.evidence.flatMap(({ chunk }) => [chunk.documentName, chunk.text])]
        .some(text => text.toLocaleLowerCase().includes(term))));
  }, [report, query, verdict]);
  const active = results.find(result => result.claim.id === selection) ?? results[0];

  return <section className="review panel" aria-labelledby="review-title">
    <div className="panel-heading"><div className="panel-title"><FileCheck2 aria-hidden="true" /><h2 id="review-title">Evidence review</h2></div>
      {report && <span className="subtle">{report.summary.totalClaims} claims</span>}
    </div>
    {!report ? <div className="review-empty">
      <div className="review-illustration" aria-hidden="true">
        <div className="paper paper-back" /><div className="paper paper-front"><FileText size={24} /><i /><i /></div>
        <div className="paper-check"><Check size={15} /></div>
      </div>
      <h3>{busy ? 'Preparing the analysis' : 'No analysis yet'}</h3>
      <p>{busy ? 'Results appear here when verification finishes.' : 'Run an analysis to see a verdict for each claim and the source passages behind it.'}</p>
      <div className="legend">{Object.entries(verdicts).map(([key, item]) => <span key={key}><i className={'verdict-dot ' + key} />{item.label}</span>)}</div>
    </div> : <>
      <div className="report-summary">
        <div><p>Groundedness</p><strong>{Math.round(report.summary.groundednessScore * 100)}<small>%</small></strong></div>
        <div><p>{report.summary.supportedCount} of {report.summary.totalClaims} claims supported</p><progress aria-label="Groundedness" max={1} value={report.summary.groundednessScore} /><small>{report.summary.backendLabel} · {report.summary.retrievalMethod} retrieval</small></div>
      </div>
      <div className="report-tools">
        <label className="search"><Search size={16} aria-hidden="true" /><input aria-label="Search claims and evidence" type="search" placeholder="Search claims and evidence…" value={query} onChange={event => setQuery(event.target.value)} /></label>
        <select aria-label="Filter verdicts" value={verdict} onChange={event => setVerdict(event.target.value as Verdict | '')}>
          <option value="">All verdicts</option>{Object.entries(verdicts).map(([key, item]) => <option key={key} value={key}>{item.label}</option>)}
        </select>
      </div>
      <div className="report-list" aria-label="Claims">
        {results.map((result) => {
          const { label, icon: Icon } = verdicts[result.verdict];
          return <button className="result-row" key={result.claim.id} aria-pressed={active === result} onClick={() => { setSelection(result.claim.id); setMessage(''); }}>
            <span className={'verdict-icon ' + result.verdict}><Icon size={15} aria-hidden="true" /></span><span>{result.claim.text}</span><small>{label}</small>
          </button>;
        })}
        {!results.length && <p className="no-results">No claims match these filters.</p>}
      </div>
      {active && <div className="evidence">
        <h3>Source passages</h3><p>{active.explanation}</p>
        {active.evidence.map(({ chunk, label }) => <figure key={chunk.id} className="citation">
          <figcaption><span><FileText size={14} aria-hidden="true" />{chunk.documentName}{chunk.pageNumber ? ' · page ' + chunk.pageNumber : ''}</span>
            <button className="icon-button" aria-label={'Copy passage from ' + chunk.documentName} onClick={async () => {
              try { await navigator.clipboard.writeText(chunk.text); setMessage('Passage copied.'); }
              catch { setMessage('Copy is unavailable. You can select the passage text.'); }
            }}><Copy size={15} aria-hidden="true" /></button></figcaption>
          <blockquote>{chunk.text}</blockquote><small>{label}</small>
        </figure>)}
        {message && <p role="status">{message}</p>}
      </div>}
      <div className="report-export"><Download size={15} aria-hidden="true" /><span>Export</span>
        {(['json', 'md', 'csv'] as const).map(format => <button key={format} className="button compact" onClick={() => download(report, format)}>
          {format === 'md' ? 'Markdown' : format.toUpperCase()}
        </button>)}
      </div>
    </>}
  </section>;
}
