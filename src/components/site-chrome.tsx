import { ArrowDown, ArrowUpRight } from "lucide-react";
import { profile } from "@/content/profile";
import { reviewMedia } from "@/lib/site";
import { ThemeToggle } from "./theme-toggle";

function Mark() {
  return (
    <svg width="29" height="29" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M4 5v22M4 17l10-12M6 15l9 12M19 8l4-3h6M19 8v5l10 6v5l-4 3h-6" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round"/>
    </svg>
  );
}

export function Header() {
  return (
    <header className="site-header">
      <a className="skip-link" href="#main">Skip to content</a>
      <div className="shell header-inner">
        <a className="wordmark" href="/" aria-label="Karim Saber, home">
          <span className="brand-symbol"><Mark /></span>
          <span>Karim <b>Saber</b></span>
        </a>
        <nav aria-label="Main navigation">
          <a href="/work/">Projects</a>
          <a href="/about/">About</a>
          <a href="/about/#experience" className="nav-experience">Experience</a>
        </nav>
        <div className="header-actions">
          <ThemeToggle />
          <a className="header-contact" href="/#contact">Contact <ArrowUpRight size={15} aria-hidden="true" /></a>
        </div>
      </div>
    </header>
  );
}

export function CVLink({ className = "text-link", label = "Download CV" }: { className?: string; label?: string }) {
  return <a className={className} href={profile.cv} download>{label} <ArrowDown size={17} aria-hidden="true" /></a>;
}

export function Footer() {
  return (
    <footer id="contact" className="site-footer">
      <div className="shell">
        <div className="contact-main">
          <div>
            <p className="eyebrow"><span className="signal" /> Contact</p>
            <h2>Let’s connect.</h2>
            <p>For opportunities in software engineering, aviation technology and geospatial systems.</p>
          </div>
          <div className="contact-links">
            <a href={profile.linkedin} rel="me">LinkedIn <ArrowUpRight size={20} aria-hidden="true" /></a>
            <a href={profile.github} rel="me">GitHub <ArrowUpRight size={20} aria-hidden="true" /></a>
            <CVLink />
          </div>
        </div>
        <div className="footer-bottom">
          <a className="wordmark" href="/"><span className="brand-symbol"><Mark /></span> Karim Saber</a>
          <p>Software Engineer · Egypt</p>
          {reviewMedia && <a className="owner-link" href="/__owner/">Edit portfolio</a>}
        </div>
      </div>
    </footer>
  );
}
