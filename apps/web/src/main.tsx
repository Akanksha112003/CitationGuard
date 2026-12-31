import { StrictMode, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { Landing } from './Landing';
import { AppearanceProvider } from './Appearance';
import './styles/index.css';

const isWorkspace = () => ['#workspace', '#main-content'].includes(window.location.hash);

function CitationGuard() {
  const [workspace, setWorkspace] = useState(isWorkspace);
  const [workspaceOpened, setWorkspaceOpened] = useState(isWorkspace);
  const previous = useRef(workspace);

  useEffect(() => {
    const navigate = () => {
      const next = isWorkspace();
      if (next) setWorkspaceOpened(true);
      setWorkspace(next);
    };
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);
  useEffect(() => {
    if (previous.current === workspace) return;
    previous.current = workspace;
    if (['#workspace', '#home', ''].includes(location.hash)) {
      window.scrollTo(0, 0);
      document.getElementById(workspace ? 'main-content' : 'landing-main')?.focus({ preventScroll: true });
    }
  }, [workspace]);

  return <>
    {!workspace && <Landing />}
    {workspaceOpened && <div hidden={!workspace}><App /></div>}
  </>;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode><AppearanceProvider><CitationGuard /></AppearanceProvider></StrictMode>,
);
