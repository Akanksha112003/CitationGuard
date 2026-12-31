import { StrictMode, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { Landing } from './Landing';
import { Contact, Guide } from './HelpPages';
import { AppearanceProvider } from './Appearance';
import './styles/index.css';

function currentPage(): 'home' | 'workspace' | 'docs' | 'contact' {
  const hash = window.location.hash;
  if (hash === '#workspace' || hash === '#main-content' || hash === '#workspace/interview') return 'workspace';
  if (hash === '#docs' || hash === '#docs-content') return 'docs';
  if (hash === '#contact' || hash === '#contact-content') return 'contact';
  return 'home';
}

const pageContent = { workspace: 'main-content', docs: 'docs-content', contact: 'contact-content', home: 'landing-main' };

function CitationGuard() {
  const [page, setPage] = useState(currentPage);
  const [workspaceOpened, setWorkspaceOpened] = useState(() => currentPage() === 'workspace');
  const [loadInterview, setLoadInterview] = useState(() => location.hash === '#workspace/interview');
  const previous = useRef(page);

  useEffect(() => {
    const navigate = () => {
      const next = currentPage();
      if (next === 'workspace') setWorkspaceOpened(true);
      setPage(next);
      setLoadInterview(location.hash === '#workspace/interview');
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

  return <>
    {page === 'home' && <Landing />}
    {page === 'docs' && <Guide />}
    {page === 'contact' && <Contact />}
    {workspaceOpened && <div hidden={page !== 'workspace'}><App loadInterview={loadInterview} /></div>}
  </>;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode><AppearanceProvider><CitationGuard /></AppearanceProvider></StrictMode>,
);
