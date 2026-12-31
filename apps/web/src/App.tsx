import { useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, ArrowRight, BarChart3, BookOpen, ChevronDown, FileText, FlaskConical, HardDrive, Layers3, ListChecks, LockKeyhole, PanelLeft, Plus, ScanLine, ShieldCheck, SlidersHorizontal, SunMoon, Trash2, Upload, X } from 'lucide-react';
import { extractClaims, type ExtractedClaim, type RetrievalMethod, type SourceDocument, type VerificationReport } from '@citationguard/engine';
import { Evaluation } from './Evaluation';
import { Report } from './Report';
import { examples } from './examples';
import { prepareOfflineApp } from './offline';
import { clearWorkspace, restoreWorkspace, saveWorkspace } from './workspace';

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

type Theme = 'system' | 'light' | 'dark';
const themeKey = 'citationguard-theme';
function initialTheme(): Theme {
  try {
    const saved = localStorage.getItem(themeKey);
    return saved === 'dark' || saved === 'light' ? saved : 'system';
  } catch {
    return 'system';
  }
}

export function App() {
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [view, setView] = useState<'workspace' | 'benchmark'>('workspace');
  const [source, setSource] = useState('');
  const [answer, setAnswer] = useState('');
  const [files, setFiles] = useState<SourceDocument[]>([]);
  const [claims, setClaims] = useState<ExtractedClaim[] | null>(null);
  const [retrieval, setRetrieval] = useState<RetrievalMethod>('hybrid');
  const [report, setReport] = useState<VerificationReport>();
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [offlineApp, setOfflineApp] = useState(false);
  const [workerBusy, setWorkerBusy] = useState(false);
  const [overDrop, setOverDrop] = useState(false);
  const worker = useRef<Worker | null>(null);
  const upload = useRef<HTMLInputElement>(null);
  const storage = useRef<HTMLDetailsElement>(null);
  const busy = Boolean(status);
  const hasSource = Boolean(source.trim() || files.length);
  const documentCount = files.length + Number(Boolean(source.trim()));
  const estimate = claims?.length ?? extractClaims(answer).length;

  useEffect(() => { void prepareOfflineApp().then(setOfflineApp); }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem(themeKey, theme); } catch { /* The current session can still switch appearance. */ }
  }, [theme]);
  useEffect(() => () => worker.current?.terminate(), []);

  function clearFeedback() {
    setError('');
    setNotice('');
  }

  function finishWorker() {
    setWorkerBusy(false);
    setStatus('');
  }

  function startWorker(task: { type: 'extract'; answer: string } |
    { type: 'verify'; documents: SourceDocument[]; answer: string; claims: ExtractedClaim[]; retrieval: RetrievalMethod }) {
    clearFeedback();
    setReport(undefined);
    setWorkerBusy(true);
    setStatus(task.type === 'extract' ? 'Loading SmolLM2…' : 'Loading verification models…');
    try {
      const instance = worker.current ??= new Worker(new URL('./verify.worker.ts', import.meta.url), { type: 'module' });
      instance.onmessage = ({ data }) => {
        if (worker.current !== instance) return;
        if (data.type === 'status') setStatus(data.text);
        if (data.type === 'report') { setReport(data.report); finishWorker(); }
        if (data.type === 'claims') { setClaims(data.claims); setNotice(data.notice ?? ''); finishWorker(); }
        if (data.type === 'error') { setError(data.text); finishWorker(); }
      };
      instance.onerror = () => {
        if (worker.current !== instance) return;
        instance.terminate();
        worker.current = null;
        finishWorker();
        setError('The verification worker stopped. Try running verification again.');
      };
      instance.postMessage(task);
    } catch (err) {
      finishWorker();
      setError(String(err));
    }
  }

  function cancel() {
    worker.current?.terminate();
    worker.current = null;
    finishWorker();
    setNotice('Analysis canceled.');
  }

  function run() {
    const selected = (claims ?? extractClaims(answer)).filter(claim => claim.text.trim());
    if (!selected.length) {
      setError('Add at least one claim before verifying.');
      return;
    }
    const documents = source.trim() ? [{ id: 'pasted', name: 'Pasted source', text: source }, ...files] : files;
    startWorker({ type: 'verify', documents, answer, claims: selected, retrieval });
  }

  async function ingest(selected: File[]) {
    if (busy || !selected.length) return;
    setStatus('Reading documents…');
    clearFeedback();
    setReport(undefined);
    try {
      const loaded = await Promise.allSettled(selected.map(readDocument));
      setFiles(current => [...current, ...loaded.flatMap(result => result.status === 'fulfilled' ? [result.value] : [])]);
      setError(loaded.flatMap(result => result.status === 'rejected' ? [String(result.reason)] : []).join(' '));
    } finally {
      setStatus('');
    }
  }

  async function manageWorkspace(action: 'save' | 'restore' | 'clear') {
    if (storage.current) {
      storage.current.open = false;
      storage.current.querySelector('summary')?.focus();
    }
    setStatus('Updating saved workspace…');
    clearFeedback();
    try {
      if (action === 'save') {
        await saveWorkspace({ source, answer, files, claims: claims ?? [], claimsEdited: claims !== null, retrieval });
        setNotice('Workspace saved in this browser.');
      } else if (action === 'restore') {
        const saved = await restoreWorkspace();
        if (saved) {
          setSource(saved.source); setAnswer(saved.answer); setFiles(saved.files);
          setClaims((saved.claimsEdited ?? Boolean(saved.claims.length)) ? saved.claims : null);
          setRetrieval(saved.retrieval ?? 'hybrid');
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

  function loadExample(key: string) {
    const example = examples[key as keyof typeof examples];
    if (!example) return;
    setSource(example.source); setAnswer(example.answer); setFiles([]); setClaims(null);
    setReport(undefined); clearFeedback();
  }

  function updateClaims(next: ExtractedClaim[]) {
    setClaims(next);
    setReport(undefined);
  }

  return <div className="shell">
    <a className="skip-link" href="#main-content">Skip to workspace</a>
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark"><ShieldCheck size={22} aria-hidden="true" /></span>
        <span><strong>CitationGuard</strong><small>Evidence workspace</small></span>
      </div>
      <nav aria-label="Application" className="navigation">
        <button aria-current={view === 'workspace' ? 'page' : undefined} onClick={() => setView('workspace')}><Layers3 size={17} aria-hidden="true" />Workspace</button>
        <button aria-current={view === 'benchmark' ? 'page' : undefined} onClick={() => setView('benchmark')}><BarChart3 size={17} aria-hidden="true" />Benchmark</button>
      </nav>
      <div className="sidebar-footer">
        <a href="https://github.com/Akanksha112003/CitationGuard" target="_blank" rel="noreferrer"><BookOpen size={15} aria-hidden="true" />Project guide <ArrowRight size={13} aria-hidden="true" /></a>
        <div className="local-engine"><LockKeyhole size={15} aria-hidden="true" /><span><strong>Local inference</strong><small>Sources stay on this device</small></span></div>
      </div>
    </aside>
    <div className="surface">
      <header className="topbar">
        <div className="breadcrumb"><PanelLeft size={16} aria-hidden="true" /><span>CitationGuard</span><span aria-hidden="true">/</span><strong>{view === 'workspace' ? 'Workspace' : 'Benchmark'}</strong></div>
        <label className="theme-control"><SunMoon size={17} aria-hidden="true" /><select aria-label="Appearance" value={theme} onChange={event => setTheme(event.target.value as Theme)}>
          <option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option>
        </select></label>
      </header>
      <main id="main-content">
        {view === 'benchmark' ? <Evaluation /> : <>
          <div className="page-heading">
            <div><h1>Verify an answer</h1><p>Check each claim against the documents you trust.</p></div>
            <div className="page-actions">
              <label className="example-control"><FlaskConical size={16} aria-hidden="true" /><select aria-label="Load an example" value="" disabled={busy} onChange={event => loadExample(event.target.value)}>
                <option value="">Load example</option>{Object.entries(examples).map(([key, example]) => <option key={key} value={key}>{example.name}</option>)}
              </select></label>
              <details ref={storage} className="storage-menu">
                <summary className="button"><HardDrive size={16} aria-hidden="true" />Saved draft<ChevronDown size={14} aria-hidden="true" /></summary>
                <div className="menu-content">
                  <button disabled={busy || (!hasSource && !answer.trim())} onClick={() => void manageWorkspace('save')}>Save locally</button>
                  <button disabled={busy} onClick={() => void manageWorkspace('restore')}>Restore saved workspace</button>
                  <button disabled={busy} onClick={() => void manageWorkspace('clear')}>Remove saved workspace</button>
                </div>
              </details>
            </div>
          </div>
          <div className="workspace-layout">
            <div className="draft">
              <fieldset disabled={busy} className="panel editor-panel" aria-labelledby="sources-heading">
                <div className="panel-heading"><div className="panel-title"><FileText aria-hidden="true" /><h2 id="sources-heading">Source documents</h2></div><span className="subtle">{documentCount} added</span></div>
                <div className="editor-body">
                  <label className="sr-only" htmlFor="source">Source documents</label>
                  <textarea id="source" name="source" rows={4} value={source} placeholder="Paste a source passage…" onChange={event => { setSource(event.target.value); setReport(undefined); }} />
                  <input ref={upload} id="upload" className="sr-only" tabIndex={-1} aria-label="Upload TXT or PDF files" type="file" multiple accept=".txt,.pdf" onChange={event => {
                    const selected = Array.from(event.target.files ?? []);
                    event.target.value = '';
                    void ingest(selected);
                  }} />
                  <button type="button" className={'upload-zone' + (overDrop ? ' drag-over' : '')} onClick={() => upload.current?.click()}
                    onDragOver={event => { if (event.dataTransfer.types.includes('Files')) { event.preventDefault(); setOverDrop(true); } }}
                    onDragLeave={() => setOverDrop(false)} onDrop={event => {
                      event.preventDefault(); setOverDrop(false); void ingest(Array.from(event.dataTransfer.files));
                    }}>
                    <Upload size={18} aria-hidden="true" /><span><strong>Upload or drop files</strong><small>PDF or TXT · up to 15 MB each</small></span>
                  </button>
                  {files.length > 0 && <ul className="source-list">{files.map(file => <li key={file.id}>
                    <FileText size={15} aria-hidden="true" /><span>{file.name}{file.pages ? ' · ' + file.pages.length + ' pages' : ''}</span>
                    <button className="icon-button" aria-label={'Remove ' + file.name} onClick={() => { setFiles(current => current.filter(item => item.id !== file.id)); setReport(undefined); }}><X size={16} aria-hidden="true" /></button>
                  </li>)}</ul>}
                </div>
              </fieldset>
              <fieldset disabled={busy} className="panel editor-panel" aria-labelledby="answer-heading">
                <div className="panel-heading"><div className="panel-title"><ListChecks aria-hidden="true" /><h2 id="answer-heading">Answer and claims</h2></div><span className="subtle">{estimate} {estimate === 1 ? 'claim' : 'claims'}</span></div>
                <div className="editor-body">
                  <label className="sr-only" htmlFor="answer">Answer to verify</label>
                  <textarea id="answer" name="answer" rows={4} value={answer} placeholder="Paste the answer you want to check…" onChange={event => { setAnswer(event.target.value); setClaims(null); setReport(undefined); }} />
                  <div className="claim-actions">
                    <button className="button" disabled={!answer.trim()} onClick={() => updateClaims(extractClaims(answer))}><ScanLine size={16} aria-hidden="true" />Review claims</button>
                    <button className="text-button" disabled={!answer.trim() || typeof Worker === 'undefined'} onClick={() => startWorker({ type: 'extract', answer })}>Split with SmolLM2</button>
                  </div>
                  {claims && <div className="claim-editor">
                    {claims.map((claim, index) => <div key={claim.id} className="claim-input">
                      <input aria-label={'Claim ' + (index + 1)} value={claim.text} onChange={event => updateClaims(claims.map(item => item.id === claim.id ? { ...item, text: event.target.value } : item))} />
                      <button className="icon-button" aria-label={'Remove claim ' + (index + 1)} onClick={() => updateClaims(claims.filter(item => item.id !== claim.id))}><Trash2 size={15} aria-hidden="true" /></button>
                    </div>)}
                    <button className="text-button" onClick={() => updateClaims([...claims, { id: crypto.randomUUID(), text: '', sourceSentence: '', method: 'deterministic' }])}><Plus size={16} aria-hidden="true" />Add claim</button>
                  </div>}
                </div>
              </fieldset>
              <div className="run-bar panel">
                <label className="retrieval-control"><SlidersHorizontal size={16} aria-hidden="true" /><select aria-label="Retrieval method" value={retrieval} disabled={busy} onChange={event => setRetrieval(event.target.value as RetrievalMethod)}>
                  <option value="hybrid">Hybrid retrieval</option><option value="lexical">Lexical retrieval</option><option value="semantic">Semantic retrieval</option>
                </select></label>
                <div className="run-actions">
                  {workerBusy && <button className="button" onClick={cancel}>Cancel</button>}
                  <button className="button primary" disabled={busy || !hasSource || !(claims?.some(claim => claim.text.trim()) ?? answer.trim()) || typeof Worker === 'undefined'} onClick={run}>Verify claims<ArrowRight size={17} aria-hidden="true" /></button>
                </div>
              </div>
              {status && <p className="feedback" role="status">{status}</p>}
              {notice && <p className="feedback" role="status">{notice}</p>}
              {error && <p className="feedback error" role="alert">{error}</p>}
              {typeof Worker === 'undefined' && <p className="feedback error" role="alert">This browser does not support local inference workers.</p>}
            </div>
            <Report key={report?.id ?? 'empty'} report={report} busy={workerBusy} />
          </div>
          <footer className="workspace-footer"><span><LockKeyhole size={14} aria-hidden="true" />{offlineApp ? 'App available offline after model download' : 'Models download on the first run'}</span><span><ArrowDownToLine size={14} aria-hidden="true" />No account or API key required</span></footer>
        </>}
      </main>
    </div>
  </div>;
}
