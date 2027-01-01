import { StrictMode, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { Landing } from './Landing';
import { Contact, Guide } from './HelpPages';
import { AppearanceProvider } from './Appearance';
import { SiteFooter, SiteHeader } from './Site';
import './styles/index.css';

function requestedExample(hash: string): 'interview' | 'incident' | undefined {
  if (hash === '#workspace/interview') return 'interview';
  if (hash === '#workspace/incident') return 'incident';
}

function currentPage(): 'home' | 'workspace' | 'docs' | 'contact' {
  const hash = window.location.hash;
  if (hash === '#workspace' || hash === '#main-content' || requestedExample(hash)) return 'workspace';
  if (hash === '#docs' || hash === '#docs-content') return 'docs';
  if (hash === '#contact' || hash === '#contact-content') return 'contact';
  return 'home';
}

const pageContent = { workspace: 'main-content', docs: 'docs-content', contact: 'contact-content', home: 'landing-main' };

function CitationGuard() {
  const [page, setPage] = useState(currentPage);
  const [workspaceOpened, setWorkspaceOpened] = useState(() => currentPage() === 'workspace');
  const [example, setExample] = useState(() => requestedExample(location.hash));
  const previous = useRef(page);

  useEffect(() => {
    const navigate = () => {
      const next = currentPage();
      if (next === 'workspace') setWorkspaceOpened(true);
      setPage(next);
      setExample(requestedExample(location.hash));
    };
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);
  useEffect(() => {
    if (previous.current === page) return;
    previous.current = page;
    if (location.hash === '#workflow') {
      document.getElementById('workflow')?.scrollIntoView();
      return;
    }
    window.scrollTo(0, 0);
    document.getElementById(pageContent[page])?.focus({ preventScroll: true });
  }, [page]);

  return <div className="site-frame">
    <SiteHeader active={page} />
    <div className="site-content">
      {page === 'home' && <div className="page-arrival"><Landing /></div>}
      {page === 'docs' && <div className="page-arrival"><Guide /></div>}
      {page === 'contact' && <div className="page-arrival"><Contact /></div>}
      {workspaceOpened && <div className="page-arrival" hidden={page !== 'workspace'}><App requestedExample={example} /></div>}
    </div>
    <SiteFooter />
  </div>;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode><AppearanceProvider><CitationGuard /></AppearanceProvider></StrictMode>,
);
