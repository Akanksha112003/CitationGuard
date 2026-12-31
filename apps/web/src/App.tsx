import { useEffect, useRef, useState } from 'react';
import { Evaluation } from './Evaluation';
import { ShieldCheck } from 'lucide-react';
import { extractClaims, type ExtractedClaim, type SourceDocument, type VerificationReport } from '@citationguard/engine';

import { examples } from './examples';
import { prepareOfflineApp } from './offline';
import { clearWorkspace, restoreWorkspace, saveWorkspace } from './workspace';
const verdicts = {
  supported: ['Supported', 'text-green-800'],
  contradicted: ['Contradicted', 'text-red-800'],
  insufficient_evidence: ['Insufficient evidence', 'text-slate-700'],
  conflicting_evidence: ['Conflicting evidence', 'text-amber-800'],
};

async function readDocument(file: File): Promise<SourceDocument> {
  if (file.size > 15 * 1024 * 1024) throw new Error(file.name + ' exceeds the 15 MB limit.');
  const id = crypto.randomUUID();
  if (/\.txt$/i.test(file.name)) {
    const text = await file.text();
    if (!text.trim()) throw new Error(file.name + ' is empty.');
    return { id, name: file.name, text };
  }
  if (!/\.pdf$/i.test(file.name)) throw new Error('Upload a TXT or PDF document.');
  const pdf = await import('pdfjs-dist');
  const { default: workerUrl } = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdf.GlobalWorkerOptions.workerSrc = workerUrl;
  const task = pdf.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false });
  try {
    const document = await task.promise;
    const pages = [];
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber++) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      const text = content.items.map(item => 'str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : '').join('');
      pages.push({ pageNumber, text });
    }
    const text = pages.map(page => page.text).join('\n');
    if (!text.trim()) throw new Error(file.name + ' has no extractable text.');
    return { id, name: file.name, text, pages };
  } finally {
    await task.destroy();
  }
}

export function App() {
  const [source, setSource] = useState('');
  const [answer, setAnswer] = useState('');
  const [files, setFiles] = useState<SourceDocument[]>([]);
  const [claims, setClaims] = useState<ExtractedClaim[]>([]);
  const [report, setReport] = useState<VerificationReport>();
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [offlineApp, setOfflineApp] = useState(false);
  const [filter, setFilter] = useState('all');
  const worker = useRef<Worker | null>(null);
  const busy = Boolean(status);
  const hasSource = Boolean(source.trim() || files.length);
  const button = 'rounded border border-slate-300 px-3 py-2 text-sm font-medium disabled:opacity-50';
  const input = 'mt-2 w-full rounded border border-slate-300 bg-white p-3 text-sm';

  useEffect(() => { void prepareOfflineApp().then(setOfflineApp); }, []);

  function startWorker(task: { type: 'extract'; answer: string } |
    { type: 'verify'; documents: SourceDocument[]; answer: string; claims: ExtractedClaim[] }) {
    setError('');
    setNotice('');
    setReport(undefined);
    setFilter('all');
    setStatus(task.type === 'extract' ? 'Loading SmolLM2…' : 'Loading local models…');
    try {
      worker.current ??= new Worker(new URL('./verify.worker.ts', import.meta.url), { type: 'module' });
      worker.current.onmessage = ({ data }) => {
        if (data.type === 'status') setStatus(data.text);
        if (data.type === 'report') { setReport(data.report); setStatus(''); }
        if (data.type === 'claims') { setClaims(data.claims); setNotice(data.notice ?? ''); setStatus(''); }
        if (data.type === 'error') { setError(data.text); setStatus(''); }
      };
      worker.current.onerror = () => {
        worker.current?.terminate();
        worker.current = null;
        setStatus('');
        setError('The verification worker stopped. Try running verification again.');
      };
      worker.current.postMessage(task);
    } catch (err) {
      setStatus('');
      setError(String(err));
    }
  }

  function run() {
    const selectedClaims = (claims.length ? claims : extractClaims(answer)).filter(claim => claim.text.trim());
    if (!selectedClaims.length) {
      setError('Enter at least one claim.');
      return;
    }
    setClaims(selectedClaims);
    const documents = source.trim() ? [{ id: 'pasted', name: 'Pasted source', text: source }, ...files] : files;
    startWorker({ type: 'verify', documents, answer, claims: selectedClaims });
  }

  async function manageWorkspace(action: 'save' | 'restore' | 'clear') {
    setStatus('Updating saved workspace…');
    setError('');
    setNotice('');
    try {
      if (action === 'save') {
        await saveWorkspace({ source, answer, files, claims });
        setNotice('Workspace saved in this browser.');
      } else if (action === 'restore') {
        const saved = await restoreWorkspace();
        if (saved) {
          setSource(saved.source); setAnswer(saved.answer); setFiles(saved.files); setClaims(saved.claims);
          setReport(undefined);
        }
        setNotice(saved ? 'Saved workspace restored.' : 'There is no saved workspace.');
      } else {
        await clearWorkspace();
        setNotice('Saved workspace removed from this browser.');
      }
    } catch {
      setError('Browser storage is unavailable or full.');
    } finally {
      setStatus('');
    }
  }

  function exportReport(format: 'json' | 'md') {
    if (!report) return;
    const markdown = ['# CitationGuard verification report',
      'Groundedness: ' + Math.round(report.summary.groundednessScore * 100) + '%',
      ...report.results.flatMap(result => [
        '## ' + verdicts[result.verdict][0], result.claim.text, result.explanation,
        ...result.evidence.flatMap(({ chunk }) => [
          chunk.documentName + (chunk.pageNumber ? ', page ' + chunk.pageNumber : ''),
          chunk.text.split(/\r?\n/).map(line => '> ' + line).join('\n'),
        ]),
      ])].join('\n\n');
    const content = format === 'json' ? JSON.stringify(report, null, 2) : markdown;
    const url = URL.createObjectURL(new Blob([content], { type: format === 'json' ? 'application/json' : 'text/markdown' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'citationguard-report.' + format;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <div className="min-h-screen bg-slate-50 text-slate-900">
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-4 font-semibold">
        <ShieldCheck size={20} className="text-slate-700" aria-hidden="true" /> CitationGuard
      </div>
    </header>
    <main className="mx-auto max-w-5xl space-y-5 px-4 py-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Verify claims against your sources</h1>
          <p className="mt-1 text-sm text-slate-600">Documents stay in your browser. The first run downloads the verification models.</p>
        </div>
        <label className="text-sm">Load an example
          <select className="ml-2 rounded border border-slate-300 bg-white p-2" disabled={busy} value="" onChange={event => {
            const example = examples[event.target.value as keyof typeof examples];
            if (!example) return;
            setSource(example.source); setAnswer(example.answer); setFiles([]); setClaims([]); setReport(undefined); setError('');
          }}>
            <option value="">Choose an example</option>
            {Object.entries(examples).map(([key, example]) => <option key={key} value={key}>{example.name}</option>)}
          </select>
        </label>
      </div>
      <fieldset disabled={busy} className="grid gap-4 md:grid-cols-2">
        <section className="rounded border border-slate-200 bg-white p-4">
          <label className="text-sm font-semibold" htmlFor="source">Source documents</label>
          <textarea id="source" rows={7} className={input} value={source}
            onChange={event => { setSource(event.target.value); setReport(undefined); }} placeholder="Paste source text" />
          <label className="mt-2 block text-sm" htmlFor="upload">Upload TXT or PDF files</label>
          <input id="upload" type="file" multiple accept=".txt,.pdf" className="mt-1 max-w-full text-sm" onChange={async event => {
            const selected = Array.from(event.target.files ?? []);
            event.target.value = '';
            if (!selected.length) return;
            setStatus('Reading documents…'); setError(''); setReport(undefined);
            const results = await Promise.allSettled(selected.map(readDocument));
            setFiles(current => [...current, ...results.flatMap(result => result.status === 'fulfilled' ? [result.value] : [])]);
            setError(results.flatMap(result => result.status === 'rejected' ? [String(result.reason)] : []).join(' '));
            setStatus('');
          }} />
          <ul className="mt-2 space-y-1 text-sm">{files.map(file => <li key={file.id} className="flex justify-between gap-2">
            <span className="break-all">{file.name}{file.pages ? ' · ' + file.pages.length + ' pages' : ''}</span>
            <button className="underline" aria-label={'Remove ' + file.name} onClick={() => {
              setFiles(current => current.filter(item => item.id !== file.id)); setReport(undefined);
            }}>Remove</button>
          </li>)}</ul>
        </section>
        <section className="rounded border border-slate-200 bg-white p-4">
          <label className="text-sm font-semibold" htmlFor="answer">Answer to verify</label>
          <textarea id="answer" rows={7} className={input} value={answer}
            onChange={event => { setAnswer(event.target.value); setClaims([]); setReport(undefined); }} />
          <button disabled={!answer.trim()} className={button} onClick={() => {
            setClaims(extractClaims(answer)); setReport(undefined);
          }}>Extract editable claims</button>
          <button disabled={!answer.trim() || typeof Worker === 'undefined'} className={button + ' ml-2 mt-2'}
            onClick={() => startWorker({ type: 'extract', answer })}>Extract with SmolLM2 (optional)</button>
        </section>
      </fieldset>
      {claims.length > 0 && <fieldset disabled={busy} className="space-y-2">
        <legend className="text-sm font-semibold">Claims</legend>
        {claims.map((claim, index) => <input key={claim.id} aria-label={'Claim ' + (index + 1)} className={input}
          value={claim.text} onChange={event => {
            setClaims(current => current.map(item => item.id === claim.id ? { ...item, text: event.target.value } : item));
            setReport(undefined);
          }} />)}
      </fieldset>}
      <button className={button + ' bg-slate-800 text-white'} disabled={busy || !hasSource || !answer.trim() || typeof Worker === 'undefined'}
        onClick={run}>Verify claims</button>
      {typeof Worker === 'undefined' && <p role="alert" className="text-sm text-slate-700">This browser does not support the worker needed for local inference.</p>}
      <div className="flex flex-wrap gap-2">
        <button className={button} disabled={busy || (!hasSource && !answer.trim())} onClick={() => void manageWorkspace('save')}>Save locally</button>
        <button className={button} disabled={busy} onClick={() => void manageWorkspace('restore')}>Restore saved workspace</button>
        <button className={button} disabled={busy} onClick={() => void manageWorkspace('clear')}>Remove saved workspace</button>
      </div>
      {offlineApp && <p className="text-sm text-slate-600">App files cached. Models can be reused offline after a successful run.</p>}
      {status && <p role="status" className="break-all text-sm text-slate-700">{status}</p>}
      {notice && <p role="status" className="text-sm text-slate-700">{notice}</p>}
      {error && <p role="alert" className="break-words text-sm text-red-800">{error}</p>}
      {report && <section className="space-y-3" aria-label="Verification report">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><h2 className="font-semibold">Verification report</h2>
            <p className="text-sm text-slate-600">{Math.round(report.summary.groundednessScore * 100)}% grounded · {report.summary.supportedCount} of {report.summary.totalClaims} supported · {report.summary.backendLabel}</p>
            <p className="text-sm text-slate-600">
              {report.summary.contradictedCount} contradicted · {report.summary.insufficientEvidenceCount} insufficient evidence · {report.summary.conflictingEvidenceCount} conflicting
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className={button} onClick={() => exportReport('json')}>Export JSON</button>
            <button className={button} onClick={() => exportReport('md')}>Export Markdown</button>
          </div>
        </div>
        <label className="text-sm">Filter verdicts
          <select className="ml-2 rounded border border-slate-300 bg-white p-2" value={filter} onChange={event => setFilter(event.target.value)}>
            <option value="all">All verdicts</option>
            {Object.entries(verdicts).map(([key, [label]]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        {report.results.filter(result => filter === 'all' || result.verdict === filter).map(result => <article key={result.claim.id} className="rounded border border-slate-200 bg-white p-4">
          <p className={'text-sm font-semibold ' + verdicts[result.verdict][1]}>{verdicts[result.verdict][0]}</p>
          <h3 className="my-1 font-medium">{result.claim.text}</h3>
          <p className="text-sm text-slate-600">{result.explanation}</p>
          {result.evidence.length > 0 && <details className="mt-2 text-sm" open={result.verdict !== 'insufficient_evidence'}>
            <summary className="cursor-pointer font-medium">Evidence passages</summary>
            {result.evidence.map(({ chunk, label }) => <figure className="mt-2 rounded bg-slate-50 p-3" key={chunk.id}>
              <blockquote className="whitespace-pre-wrap break-words">{chunk.text}</blockquote>
              <figcaption className="mt-1 text-slate-600">{chunk.documentName}{chunk.pageNumber ? ', page ' + chunk.pageNumber : ''} · {label}</figcaption>
            </figure>)}
          </details>}
        </article>)}
      </section>}
      <Evaluation />
    </main>
  </div>;
}
