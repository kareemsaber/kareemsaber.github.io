import Image from "next/image";
import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import { CVLink } from "@/components/site-chrome";
import { WorkGallery } from "@/components/work-gallery";
import { Reveal } from "@/components/reveal";
import { profile } from "@/content/profile";
import { pageMetadata } from "@/lib/site";
import { portraitPath } from "@/lib/owner-content";

export const metadata = {
  ...pageMetadata("Software Engineer", "Karim Saber builds engineering software across aviation technology, GIS, applied AI and enterprise systems. Explore five technical case studies.", "/"),
  title: { absolute: "Karim Saber | Software Engineering & Aviation Technology" },
};

function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="shell hero-grid">
        <p className="eyebrow hero-label"><span className="signal" /><span>Karim Saber</span><span className="hero-label-divider" /><span>Software Engineer</span></p>
        <div className="hero-copy">
          <h1 id="hero-title">Software for<br /> complex <em>engineering.</em></h1>
          <p className="hero-description">I build software for aviation and enterprise teams, combining geospatial engineering, applied AI and full-stack development.</p>
          <div className="hero-actions">
            <a className="button button-primary" href="#selected-work">Explore my work <ArrowDown size={19} aria-hidden="true" /></a>
            <CVLink className="button button-secondary" />
          </div>
        </div>
        <div className="hero-portrait">
          <Image src={portraitPath} alt="Portrait of Karim Saber" fill sizes="(max-width: 760px) 110px, 350px" preload />
        </div>
      </div>
      <div className="shell hero-footer">
        <div className="hero-domains"><span>Aviation Technology</span><span>GIS</span><span>Applied AI</span><span>Enterprise Software</span></div>
        <div className="hero-social"><a href={profile.linkedin} rel="me">LinkedIn <ArrowUpRight size={13} aria-hidden="true" /></a><a href={profile.github} rel="me">GitHub <ArrowUpRight size={13} aria-hidden="true" /></a></div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <main id="main">
      <Hero />
      <section className="work-section" id="selected-work" aria-labelledby="work-title">
        <div className="shell">
          <div className="section-heading work-heading">
            <div><p className="eyebrow"><span className="signal" /> Portfolio</p><h2 id="work-title">Projects</h2></div>
            <p>Case studies in aeronautical charting, flight procedure simulation, engineering quality assurance and enterprise software.</p>
          </div>
          <WorkGallery />
        </div>
      </section>
      <section className="home-about">
        <div className="shell home-about-grid">
          <div><p className="eyebrow"><span className="signal" /> About</p><h2>From cartography<br />to <em>software.</em></h2></div>
          <div><p>I started in GIS and aeronautical cartography. Working with spatial data and chart production led me to build the tools behind those workflows. I bring the same approach to VoIP, CRM and ERP systems.</p>
          <a className="text-link" href="/about/">About me and my experience <ArrowRight size={18} aria-hidden="true" /></a></div>
        </div>
      </section>
      <Reveal />
    </main>
  );
}
