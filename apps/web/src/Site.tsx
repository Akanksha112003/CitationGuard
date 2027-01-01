import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Menu, ShieldCheck, X } from 'lucide-react';
import { Appearance } from './Appearance';

export const contactAddress = 'guptaakanksha1110@gmail.com';

export function SiteHeader({ active }: { active: 'home' | 'docs' | 'contact' | 'workspace' }) {
  const [open, setOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !header.current?.contains(event.target)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setOpen(false);
      menuButton.current?.focus();
    }
    const close = () => setOpen(false);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    const desktop = window.matchMedia('(min-width: 661px)');
    window.addEventListener('hashchange', close);
    desktop.addEventListener('change', close);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
      window.removeEventListener('hashchange', close);
      desktop.removeEventListener('change', close);
    };
  }, [open]);

  return <header className="landing-header" ref={header}>
    <div className="landing-container landing-header-inner">
      <a href="#home" className="landing-brand" aria-label="CitationGuard home" aria-current={active === 'home' ? 'page' : undefined} onClick={() => setOpen(false)}><ShieldCheck size={22} aria-hidden="true" />CitationGuard</a>
      <button ref={menuButton} className="button site-menu-toggle" type="button" aria-expanded={open} aria-controls="site-navigation"
        onClick={() => setOpen(value => !value)}>{open ? <X size={17} aria-hidden="true" /> : <Menu size={17} aria-hidden="true" />}Menu</button>
      <nav id="site-navigation" aria-label="Site" className="landing-nav" data-open={open}>
        <a className="workflow-link" href="#workflow" onClick={() => setOpen(false)}>How it works</a>
        <a href="#docs" aria-current={active === 'docs' ? 'page' : undefined} onClick={() => setOpen(false)}>Docs</a>
        <a href="#contact" aria-current={active === 'contact' ? 'page' : undefined} onClick={() => setOpen(false)}>Contact us</a>
        <Appearance />
        <a href="#workspace" aria-current={active === 'workspace' ? 'page' : undefined} onClick={() => setOpen(false)}>Workspace</a>
      </nav>
    </div>
  </header>;
}

export function SiteFooter() {
  return <footer className="site-footer">
    <div className="landing-container">
      <div className="site-footer-grid">
        <div className="footer-about">
          <a href="#home" className="landing-brand"><ShieldCheck size={19} aria-hidden="true" />CitationGuard</a>
          <p>Verify AI answers against the documents you provide.</p>
        </div>
        <nav aria-label="Product links">
          <h2>Product</h2>
          <a href="#workspace">Workspace</a>
          <a href="#workflow">How it works</a>
          <a href="#docs">Docs</a>
        </nav>
        <nav aria-label="Support links">
          <h2>Support</h2>
          <a href="#contact">Contact us</a>
          <a href="https://github.com/Akanksha112003/CitationGuard" target="_blank" rel="noreferrer">Source on GitHub <ArrowUpRight size={13} aria-hidden="true" /></a>
        </nav>
      </div>
      <div className="site-footer-note">Document analysis runs in your browser.</div>
    </div>
  </footer>;
}
