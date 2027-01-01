import { StrictMode, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { Evaluation } from './Evaluation';
import { Landing } from './Landing';
import { Contact, Guide } from './HelpPages';
import { AppearanceProvider } from './Appearance';
import { SiteFooter, SiteHeader, type SitePage } from './Site';
import './styles/index.css';

function requestedExample(hash: string): 'interview' | 'incident' | undefined {
  if (hash === '#workspace/interview') return 'interview';
  if (hash === '#workspace/incident') return 'incident';
}

function currentPage(): SitePage {
  const hash = window.location.hash;
  if (hash === '#workspace' || hash === '#main-content' || requestedExample(hash)) return 'workspace';
  if (hash === '#benchmark' || hash === '#benchmark-content') return 'benchmark';
  if (hash === '#docs' || hash === '#docs-content') return 'docs';
  if (hash === '#contact' || hash === '#contact-content') return 'contact';
  return 'home';
}

const pageContent = { workspace: 'main-content', benchmark: 'benchmark-content', docs: 'docs-content', contact: 'contact-content', home: 'landing-main' };

function CitationGuard() {
  const [page, setPage] = useState(currentPage);
  const [workspaceOpened, setWorkspaceOpened] = useState(() => currentPage() === 'workspace');
  const [contactOpened, setContactOpened] = useState(() => currentPage() === 'contact');
  const [example, setExample] = useState(() => requestedExample(location.hash));
  const previous = useRef(page);

  useEffect(() => {
    document.title = ({ home: 'CitationGuard', workspace: 'Workspace | CitationGuard', benchmark: 'Benchmark | CitationGuard',
      docs: 'Docs | CitationGuard', contact: 'Contact | CitationGuard' })[page];
  }, [page]);
  useEffect(() => {
    const navigate = () => {
      const next = currentPage();
      if (next === 'workspace') setWorkspaceOpened(true);
      if (next === 'contact') setContactOpened(true);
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
      const section = document.getElementById('workflow');
      section?.focus();
      section?.scrollIntoView();
      return;
    }
    window.scrollTo(0, 0);
    document.getElementById(pageContent[page])?.focus({ preventScroll: true });
  }, [page]);

  return <div className="site-frame">
    <a className="skip-link" href={'#' + pageContent[page]} onClick={event => {
      event.preventDefault();
      document.getElementById(pageContent[page])?.focus();
    }}>Skip to content</a>
    <SiteHeader active={page} />
    <div className="site-content">
      {page === 'home' && <div className="page-arrival"><Landing /></div>}
      {page === 'docs' && <div className="page-arrival"><Guide /></div>}
      {page === 'benchmark' && <div className="page-arrival"><Evaluation /></div>}
      {contactOpened && <div className="page-arrival" hidden={page !== 'contact'}><Contact /></div>}
      {workspaceOpened && <div className="page-arrival" hidden={page !== 'workspace'}><App requestedExample={example} /></div>}
    </div>
    <SiteFooter />
  </div>;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode><AppearanceProvider><CitationGuard /></AppearanceProvider></StrictMode>,
);
