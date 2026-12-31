import { useRef, useState } from 'react';
import { Evaluation } from './Evaluation';
import { ShieldCheck } from 'lucide-react';
import { extractClaims, type ExtractedClaim, type SourceDocument, type VerificationReport } from '@citationguard/engine';

const example = {
  source: 'Project Atlas launched in 2022 with 12 engineers and an initial budget of $500,000.',
  answer: 'Project Atlas launched in 2022. Project Atlas launched with 15 engineers. The initial budget for Project Atlas was $500,000. Microsoft acquired Project Atlas in 2024.',
};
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
  const worker = useRef<Worker | null>(null);
  const busy = Boolean(status);
  const hasSource = Boolean(source.trim() || files.length);
  const button = 'rounded border border-slate-300 px-3 py-2 text-sm font-medium disabled:opacity-50';
  const input = 'mt-2 w-full rounded border border-slate-300 bg-white p-3 text-sm';

  function run() {
    const selectedClaims = (claims.length ? claims : extractClaims(answer))
      .filter(claim => claim.text.trim());
    if (!selectedClaims.length) {
      setError('Enter at least one claim.');
      return;
    }
    setClaims(selectedClaims);
    setError('');
    setReport(undefined);
    setStatus('Loading local models…');
    try {
      worker.current ??= new Worker(new URL('./verify.worker.ts', import.meta.url), { type: 'module' });
      worker.current.onmessage = ({ data }) => {
        if (data.type === 'status') setStatus(data.text);
        if (data.type === 'report') { setReport(data.report); setStatus(''); }
        if (data.type === 'error') { setError(data.text); setStatus(''); }
      };
      worker.current.onerror = () => {
        worker.current?.terminate();
        worker.current = null;
        setStatus('');
        setError('The verification worker stopped. Try running verification again.');
      };
      const documents = source.trim() ? [{ id: 'pasted', name: 'Pasted source', text: source }, ...files] : files;
      worker.current.postMessage({ documents, answer, claims: selectedClaims });
    } catch (err) {
      setStatus('');
      setError(String(err));
    }
  }

  function exportReport() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'citationguard-report.json';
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
        <button className={button} disabled={busy} onClick={() => {
          setSource(example.source); setAnswer(example.answer); setFiles([]); setClaims([]); setReport(undefined); setError('');
        }}>Load Atlas example</button>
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
      {status && <p role="status" className="break-all text-sm text-slate-700">{status}</p>}
      {error && <p role="alert" className="break-words text-sm text-red-800">{error}</p>}
      {report && <section className="space-y-3" aria-label="Verification report">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><h2 className="font-semibold">Verification report</h2>
            <p className="text-sm text-slate-600">{Math.round(report.summary.groundednessScore * 100)}% grounded · {report.summary.supportedCount} of {report.summary.totalClaims} supported · {report.summary.backendLabel}</p>
          </div>
          <button className={button} onClick={exportReport}>Export JSON</button>
        </div>
        {report.results.map(result => <article key={result.claim.id} className="rounded border border-slate-200 bg-white p-4">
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
