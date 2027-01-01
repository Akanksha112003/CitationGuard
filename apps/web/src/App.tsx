import { useCallback, useEffect, useRef, useState } from 'react';
import { BarChart3, ChevronDown, FileText, LayoutDashboard, Plus, ShieldCheck, Trash2, Upload, X } from 'lucide-react';
import { extractClaims, type ExtractedClaim, type RetrievalMethod, type SourceDocument, type VerificationReport } from '@citationguard/engine';
import { Evaluation } from './Evaluation';
import { Appearance } from './Appearance';
import { Report } from './Report';
import { examples, type ExampleKey } from './examples';
import { prepareOfflineApp } from './offline';
import { clearWorkspace, restoreWorkspace, saveWorkspace } from './workspace';

const evidenceHelp: Record<RetrievalMethod, string> = {
  hybrid: 'Finds passages using both matching words and similar meaning. Start here.',
  lexical: 'Looks for matching terms. Useful for names, dates, and exact numbers.',
  semantic: 'Looks for the same idea in different words. Useful for paraphrased answers.',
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

export function App({ requestedExample }: { requestedExample?: ExampleKey }) {
  const [view, setView] = useState<'workspace' | 'benchmark'>('workspace');
  const [source, setSource] = useState('');
  const [answer, setAnswer] = useState('');
  const [files, setFiles] = useState<SourceDocument[]>([]);
  const [selectedExample, setSelectedExample] = useState<ExampleKey | ''>('');
  const [savedDraft, setSavedDraft] = useState<'checking' | 'empty' | 'saved' | 'unavailable'>('checking');
  const [draftMessage, setDraftMessage] = useState('');
  const [exampleContext, setExampleContext] = useState('');
  const [claims, setClaims] = useState<ExtractedClaim[] | null>(null);
  const [retrieval, setRetrieval] = useState<RetrievalMethod>('hybrid');
  const [report, setReport] = useState<VerificationReport>();
  const [status, setStatus] = useState('');
  const [modelDetail, setModelDetail] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [offlineApp, setOfflineApp] = useState(false);
  const [workerBusy, setWorkerBusy] = useState(false);
  const [overDrop, setOverDrop] = useState(false);
  const worker = useRef<Worker | null>(null);
  const loadedRequest = useRef<ExampleKey | undefined>(undefined);
  const upload = useRef<HTMLInputElement>(null);
  const storage = useRef<HTMLDetailsElement>(null);
  const busy = Boolean(status);
  const hasSource = Boolean(source.trim() || files.length);
  const documentCount = files.length + Number(Boolean(source.trim()));
  const estimate = claims?.length ?? extractClaims(answer).length;

  useEffect(() => { void prepareOfflineApp().then(setOfflineApp); }, []);
  useEffect(() => () => worker.current?.terminate(), []);
  useEffect(() => {
    let active = true;
    void restoreWorkspace().then(
      saved => { if (active) setSavedDraft(saved ? 'saved' : 'empty'); },
      () => { if (active) setSavedDraft('unavailable'); },
    );
    return () => { active = false; };
  }, []);
  useEffect(() => {
    function closeOnOutsideClick(event: PointerEvent) {
      const menu = storage.current;
      if (menu?.open && event.target instanceof Node && !menu.contains(event.target)) menu.open = false;
    }
    function closeOnEscape(event: KeyboardEvent) {
      const menu = storage.current;
      if (event.key !== 'Escape' || !menu?.open) return;
      menu.open = false;
      if (menu.contains(document.activeElement)) menu.querySelector('summary')?.focus();
    }
    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, []);

  function clearFeedback() {
    setError('');
    setNotice('');
  }

  function finishWorker() {
    setWorkerBusy(false);
    setStatus('');
    setModelDetail('');
  }

  function startWorker(task: { type: 'extract'; answer: string } |
    { type: 'verify'; documents: SourceDocument[]; answer: string; claims: ExtractedClaim[]; retrieval: RetrievalMethod }) {
    clearFeedback();
    setReport(undefined);
    setWorkerBusy(true);
    setStatus(task.type === 'extract' ? 'Starting claim splitting…' : 'Starting verification…');
    setModelDetail('');
    try {
      const instance = worker.current ??= new Worker(new URL('./verify.worker.ts', import.meta.url), { type: 'module' });
      instance.onmessage = ({ data }) => {
        if (worker.current !== instance) return;
        if (data.type === 'status') { setStatus(data.text); setModelDetail(data.detail ?? ''); }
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
    setDraftMessage('');
    clearFeedback();
    try {
      if (action === 'save') {
        await saveWorkspace({ source, answer, files, claims: claims ?? [], claimsEdited: claims !== null, retrieval });
        setSavedDraft('saved');
        setDraftMessage('Workspace saved in this browser.');
      } else if (action === 'restore') {
        const saved = await restoreWorkspace();
        if (saved) {
          setSource(saved.source); setAnswer(saved.answer); setFiles(saved.files);
          setExampleContext('');
          setSelectedExample('');
          setClaims((saved.claimsEdited ?? Boolean(saved.claims.length)) ? saved.claims : null);
          setRetrieval(saved.retrieval ?? 'hybrid');
          setReport(undefined);
        }
        setSavedDraft(saved ? 'saved' : 'empty');
        setDraftMessage(saved ? 'Saved workspace restored.' : 'No draft is saved in this browser.');
      } else {
        await clearWorkspace();
        setSavedDraft('empty');
        setDraftMessage('Saved copy removed. Your open workspace is unchanged.');
      }
    } catch {
      setDraftMessage('Browser storage is unavailable or full. Your open workspace is unchanged.');
    } finally {
      setStatus('');
    }
  }

  const loadExample = useCallback((key: ExampleKey) => {
    const example = examples[key];
    setSelectedExample(key);
    setDraftMessage('');
    setSource(example.source ?? ''); setAnswer(example.answer); setFiles(example.documents ?? []); setClaims(null);
    setExampleContext(example.context ?? '');
    setReport(undefined); setError(''); setNotice('');
    setRetrieval('hybrid');
    setView('workspace');
  }, []);

  useEffect(() => {
    if (!requestedExample) {
      loadedRequest.current = undefined;
    } else if (loadedRequest.current !== requestedExample && !busy) {
      loadedRequest.current = requestedExample;
      loadExample(requestedExample);
    }
  }, [requestedExample, busy, loadExample]);

  function updateClaims(next: ExtractedClaim[]) {
    setClaims(next);
    setReport(undefined);
  }

  return <div className="shell">
    <a className="skip-link" href="#main-content">Skip to workspace</a>
    <aside className="sidebar">
      <a className="brand" href="#home" aria-label="CitationGuard home"><span className="brand-mark"><ShieldCheck size={22} aria-hidden="true" /></span>
        <span><strong>CitationGuard</strong><small>Evidence workspace</small></span>
      </a>
      <nav aria-label="Application" className="navigation">
        <button aria-current={view === 'workspace' ? 'page' : undefined} onClick={() => setView('workspace')}><LayoutDashboard size={17} aria-hidden="true" />Workspace</button>
        <button aria-current={view === 'benchmark' ? 'page' : undefined} onClick={() => setView('benchmark')}><BarChart3 size={17} aria-hidden="true" />Benchmark</button>
      </nav>
      <div className="sidebar-footer">
        <a href="https://github.com/Akanksha112003/CitationGuard" target="_blank" rel="noreferrer">GitHub</a>
        <div className="local-engine"><span><strong>Local inference</strong><small>Sources stay on this device</small></span></div>
      </div>
    </aside>
    <div className="surface">
      <header className="topbar">
        <div className="breadcrumb"><span>CitationGuard</span><span aria-hidden="true">/</span><strong>{view === 'workspace' ? 'Workspace' : 'Benchmark'}</strong></div>
        <nav aria-label="Help and appearance" className="workspace-help">
          <a href="#docs">Docs</a><a href="#contact">Contact us</a><Appearance />
        </nav>
      </header>
      <main id="main-content" tabIndex={-1}>
        {view === 'benchmark' ? <Evaluation /> : <>
          <div className="page-heading">
            <div><h1>Verify an answer</h1><p>Check each claim against the documents you trust.</p></div>
            <div className="page-actions">
              <div className="workspace-control example-control">
                <label htmlFor="example-picker">Load example</label>
                <select id="example-picker" aria-describedby="example-help" value={selectedExample} disabled={busy}
                  onChange={event => loadExample(event.target.value as ExampleKey)}>
                  <option value="" disabled>Choose an example…</option>
                  {Object.entries(examples).map(([key, example]) => <option key={key} value={key}>{example.name}</option>)}
                </select>
                <small id="example-help">{selectedExample ? 'Example loaded. Click Verify claims.' : 'Fills the sources and answer.'}</small>
              </div>
              <div className="workspace-control draft-control">
                <span className="control-label">Local draft</span>
                <details ref={storage} className="storage-menu">
                  <summary className="button" aria-label="Draft options" aria-describedby="draft-state">Options<ChevronDown size={14} aria-hidden="true" /></summary>
                  <div className="menu-content">
                    <p>Keep one copy of your sources, answer, and claim edits in this browser. Saving again replaces that copy.</p>
                    <button disabled={busy || savedDraft === 'checking' || savedDraft === 'unavailable' || (!hasSource && !answer.trim())} onClick={() => void manageWorkspace('save')}>Save current work</button>
                    <button disabled={busy || savedDraft !== 'saved'} onClick={() => void manageWorkspace('restore')}>Replace current work with saved draft</button>
                    <button disabled={busy || savedDraft !== 'saved'} onClick={() => void manageWorkspace('clear')}>Delete saved copy</button>
                  </div>
                </details>
                <small id="draft-state" role="status">{draftMessage || ({
                  checking: 'Checking for a saved draft…', empty: 'No draft saved', saved: 'Draft saved in this browser', unavailable: 'Browser storage unavailable',
                }[savedDraft])}</small>
              </div>
            </div>
          </div>
          {exampleContext && <p className="example-context">{exampleContext}</p>}
          <div className="workspace-layout">
            <div className="draft">
              <fieldset disabled={busy} className="panel editor-panel" aria-labelledby="sources-heading">
                <div className="panel-heading"><div className="panel-title"><h2 id="sources-heading">Source documents</h2></div><span className="subtle">{documentCount} added</span></div>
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
                <div className="panel-heading"><div className="panel-title"><h2 id="answer-heading">Answer and claims</h2></div><span className="subtle">{estimate} {estimate === 1 ? 'claim' : 'claims'}</span></div>
                <div className="editor-body">
                  <label className="sr-only" htmlFor="answer">Answer to verify</label>
                  <textarea id="answer" name="answer" rows={4} value={answer} placeholder="Paste the answer you want to check…" onChange={event => { setAnswer(event.target.value); setClaims(null); setReport(undefined); }} />
                  <div className="claim-actions">
                    <button className="button" disabled={!answer.trim()} onClick={() => updateClaims(extractClaims(answer))}>Review claims</button>
                    <button className="text-button" aria-describedby="claim-splitting-help" disabled={!answer.trim() || typeof Worker === 'undefined'} onClick={() => startWorker({ type: 'extract', answer })}>Split with AI (optional)</button>
                  </div>
                  <p className="control-help" id="claim-splitting-help">Review claims splits the answer by sentence. AI splitting can separate multiple facts in a sentence and downloads an extra model on first use.</p>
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
                <label className="retrieval-control"><span>Find evidence</span><select aria-label="Retrieval method" aria-describedby="retrieval-help" value={retrieval} disabled={busy} onChange={event => setRetrieval(event.target.value as RetrievalMethod)}>
                  <option value="hybrid">Hybrid (recommended)</option><option value="lexical">Exact words</option><option value="semantic">Similar meaning</option>
                </select></label>
                <div className="run-actions">
                  {workerBusy && <button className="button" onClick={cancel}>Cancel</button>}
                  <button className="button primary" disabled={busy || !hasSource || !(claims?.some(claim => claim.text.trim()) ?? answer.trim()) || typeof Worker === 'undefined'} onClick={run}>Verify claims</button>
                </div>
                <p className="control-help run-help" id="retrieval-help">{evidenceHelp[retrieval]}</p>
              </div>
              {status && <div className="feedback" role="status"><strong>{status}</strong>{modelDetail && <p>{modelDetail}</p>}</div>}
              {notice && <p className="feedback" role="status">{notice}</p>}
              {error && <p className="feedback error" role="alert">{error}</p>}
              {typeof Worker === 'undefined' && <p className="feedback error" role="alert">This browser does not support local inference workers.</p>}
            </div>
            <Report key={report?.id ?? 'empty'} report={report} busy={workerBusy} />
          </div>
          <footer className="workspace-footer"><span>{offlineApp ? 'App available offline after model download' : 'Models download on the first run'}</span></footer>
        </>}
      </main>
    </div>
  </div>;
}
