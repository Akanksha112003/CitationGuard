import { ShieldCheck, FileText, FlaskConical } from 'lucide-react';
import { ENGINE_VERSION, VERIFIED_MODELS } from '@citationguard/engine';

export function App() {
  return (
    <div className="min-h-screen bg-[#fafafa] text-[#18181b]">
      <header className="border-b border-[#e4e4e7] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#0f4c5c]" aria-hidden="true" />
            <span className="text-sm font-semibold tracking-tight">CitationGuard</span>
            <span className="text-xs text-[#71717a]">v{ENGINE_VERSION}</span>
          </div>
          <nav aria-label="Primary" className="flex items-center gap-4 text-xs font-medium text-[#52525b]">
            <span className="text-[#18181b]">Verify</span>
            <span className="inline-flex items-center gap-1">
              <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
              Evaluation
            </span>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#e4e4e7] pb-3">
          <div>
            <h1 className="text-base font-semibold text-[#18181b]">
              Claim &amp; Evidence Verification Workspace
            </h1>
            <p className="text-xs text-[#52525b]">
              Evaluates statements against supplied source documents locally in your browser.
            </p>
          </div>
          <div className="font-mono text-[11px] text-[#52525b]">
            Engine ready · NLI: {VERIFIED_MODELS.nli}
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded border border-[#e4e4e7] bg-white p-4">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#52525b]">
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              Source Documents
            </div>
            <p className="text-xs text-[#71717a]">
              Foundation scaffold ready. Document ingestion, chunking, and TXT/PDF upload will be enabled in M01.
            </p>
          </section>

          <section className="rounded border border-[#e4e4e7] bg-white p-4">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#52525b]">
              Answer to Verify
            </div>
            <p className="text-xs text-[#71717a]">
              Hybrid retrieval (BM25 + embeddings + RRF) and local Transformers.js NLI inference will be wired in M01–M02.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
