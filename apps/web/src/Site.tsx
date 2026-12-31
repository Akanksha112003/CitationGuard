import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { Appearance } from './Appearance';

export const contactAddress = 'guptaakanksha1110@gmail.com';

export function SiteHeader({ active }: { active: 'home' | 'docs' | 'contact' }) {
  return <header className="landing-header">
    <div className="landing-container landing-header-inner">
      <a href="#home" className="landing-brand"><ShieldCheck size={22} aria-hidden="true" />CitationGuard</a>
      <nav aria-label="Site" className="landing-nav">
        <a className="workflow-link" href="#workflow">How it works</a>
        <a href="#docs" aria-current={active === 'docs' ? 'page' : undefined}>Docs</a>
        <a href="#contact" aria-current={active === 'contact' ? 'page' : undefined}>Contact us</a>
        <Appearance />
        <a className="button" href="#workspace">Workspace</a>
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
          <a href="#workspace">Verification workspace</a>
          <a href="#workflow">How it works</a>
          <a href="#docs">User guide</a>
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
