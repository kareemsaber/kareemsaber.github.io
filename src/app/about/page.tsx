import Image from "next/image";
import { CVLink } from "@/components/site-chrome";
import { Reveal } from "@/components/reveal";
import { experience, expertise, profile } from "@/content/profile";
import { pageMetadata } from "@/lib/site";
import { getReviewedAirportNames, portraitPath } from "@/lib/owner-content";

export const metadata = pageMetadata("About & Experience", "Karim Saber’s professional experience in aeronautical cartography, geospatial development and full-stack enterprise software.", "/about/");

const namedAirports = getReviewedAirportNames();

export default function AboutPage() {
  return (
    <main id="main">
      <section className="about-hero">
        <div className="shell about-hero-grid">
          <div>
            <p className="eyebrow"><span className="signal" /> About Karim Saber</p>
            <h1>From maps<br />to <em>systems.</em></h1>
            <p className="about-intro">I studied Computer Science, then worked in GIS and aeronautical cartography. That work shaped how I build software for complex engineering workflows, from coordinate processing and CAD automation to applied AI and full-stack applications.</p>
            <p className="about-specialties">{profile.headline}</p>
            <CVLink className="button button-primary" />
          </div>
          <div className="about-photo"><Image src={portraitPath} alt="Portrait of Karim Saber" fill sizes="(max-width: 760px) 85vw, 420px" preload /></div>
        </div>
      </section>
      <section className="about-section shell" id="experience">
        <div className="section-heading"><p className="eyebrow"><span className="signal" /> Career</p><h2>Professional <em>experience.</em></h2></div>
        <div className="timeline">
          {experience.map(job => (
            <article className="timeline-row" key={job.organization}>
              <div><p className="eyebrow">{job.dates}</p><h3>{job.organization}</h3></div>
              <div>{job.roles.map(role => (
                <div className="timeline-role" key={role.title}><h4>{role.title}</h4><p className="role-dates">{role.dates}</p><p>{role.detail}</p></div>
              ))}</div>
            </article>
          ))}
        </div>
      </section>
      <section className="aviation-section">
        <div className="shell aviation-grid">
          <div className="section-heading"><p className="eyebrow"><span className="signal" /> International aviation</p><h2>Airport projects in <em>Saudi Arabia.</em></h2><p>I contributed to aeronautical charting and spatial data work for international airport projects through UATS.</p></div>
          {namedAirports.length ? (
            <ul>{namedAirports.map(airport => <li key={airport}>{airport}</li>)}</ul>
          ) : <p>My work includes spatial data processing, aviation chart production, engineering validation and bilingual technical training.</p>}
        </div>
      </section>
      <section className="about-section shell">
        <div className="section-heading"><p className="eyebrow"><span className="signal" /> Technical practice</p><h2>Technical <em>expertise.</em></h2></div>
        <dl className="expertise-grid">{expertise.map(skill => <div key={skill.heading}><dt>{skill.heading}</dt><dd>{skill.tools}</dd></div>)}</dl>
      </section>
      <section className="about-section education-section">
        <div className="shell education-grid">
          <div className="section-heading"><p className="eyebrow"><span className="signal" /> Education & recognition</p><h2>Computer <em>science.</em></h2></div>
          <div>
            <h3>Zagazig University</h3>
            <p>Bachelor’s Degree in Computer Science · Sep 2018 – Jul 2022</p>
            <ul>
              <li>Graduation project: Intelligent Gait Recognition in IoT. First place for graduation project excellence with honor.</li>
              <li>Received ITAC funding and reached the Dell Technologies competition semifinals.</li>
              <li>Fifth place at the 2022 Computing and Artificial Intelligence Forum.</li>
            </ul>
            <p>Training includes ALX AI Career Essentials, Python, GIS, AutoCAD and aeronautical cartography. Arabic is my native language, and I’m fluent in English.</p>
          </div>
        </div>
      </section>
      <Reveal />
    </main>
  );
}
