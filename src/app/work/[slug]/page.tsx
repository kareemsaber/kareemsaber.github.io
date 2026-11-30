import type { Metadata } from "next";
import { ArrowDown, ArrowLeft, ArrowUpRight, ChevronDown } from "lucide-react";
import { notFound } from "next/navigation";
import { MediaDialog } from "@/components/media-dialog";
import { ProjectCover } from "@/components/work-gallery";
import { Reveal } from "@/components/reveal";
import { projectPath, projects } from "@/content/projects";
import { mediaBase, pageMetadata, projectAttachments, showProjectMedia, showProjectPreview } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return projects.length ? projects.map(({ slug }) => ({ slug })) : [{ slug: "project-unavailable" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = projects.find(item => item.slug === slug);
  if (!project) return {};
  return pageMetadata(project.name, project.summary, projectPath(slug), project.socialImage);
}

export default async function CaseStudyPage({ params }: Props) {
  const { slug } = await params;
  const index = projects.findIndex(item => item.slug === slug);
  if (index < 0) notFound();
  const project = projects[index];
  const next = projects[(index + 1) % projects.length];
  const media = project.media;
  const originalMedia = media && showProjectMedia(slug);
  const demo = originalMedia && !project.hiddenMedia?.includes("demo");
  const preview = media && showProjectPreview(slug) && !project.hiddenMedia?.includes("preview");
  const attachments = projectAttachments(project.attachments);
  const videos = attachments.filter(item => item.type === "video");
  const gallery = attachments.filter(item => item.type === "image").map(item => ({ file: item.file, label: item.label, detail: item.description || "" }));
  if (media && originalMedia) gallery.unshift(...media.frames.filter(frame => !project.hiddenMedia?.includes(frame.file))
    .map(frame => ({ ...frame, file: `${mediaBase}/${frame.file}` })));
  const mediaSection = demo || videos.length > 0 || gallery.length > 0;
  const uploadedCover = project.usePhotoCover && attachments.some(item => item.type === "image");
  const originalCover = !project.hiddenMedia?.includes("cover");
  const solution = project.solution || project.role || project.capabilities?.length;
  const technology = project.architecture?.length || project.stack.length || project.challenge;
  const outlook = project.value || project.limitation || project.direction;
  const proposed = slug === "pdcs";

  return (
    <main id="main" className={`case-page case-${slug}`}>
      <section className="case-hero">
        <div className="shell">
          <a href="/work/" className="back-link"><ArrowLeft size={16} aria-hidden="true" /> All projects</a>
          <div className="case-hero-grid">
            <div>
              <p className="eyebrow"><span className="signal" /> {project.number} / {project.group}</p>
              <h1>{project.name}</h1>
              <p className="case-subtitle">{project.subtitle}</p>
              <p className="case-summary">{project.summary}</p>
              {(preview || demo) && media && <div className="case-hero-actions">
                {preview && <MediaDialog kind="video" variant="preview" title={`${project.name} preview`} source={`${mediaBase}/${slug}-preview.mp4`} poster={`${mediaBase}/${media.poster}`} duration={media.previewDuration} transcript={media.previewTranscript} credit={media.credit} />}
                {demo && <a className="case-jump" href="#demonstration">Full demonstration <ArrowDown size={16} aria-hidden="true" /></a>}
              </div>}
            </div>
            <dl className="case-meta">
              {project.industry && <div><dt>Industry</dt><dd>{project.industry}</dd></div>}
              {project.period && <div><dt>Project period</dt><dd>{project.period}</dd></div>}
              <div><dt>Status</dt><dd>{project.status}</dd></div>
            </dl>
          </div>
          <ProjectCover project={project} priority />
          {!uploadedCover && originalCover && (originalMedia || project.illustration) && <p className="cover-caption">{originalMedia && media ? `Application footage · ${media.label}` : proposed ? "Conceptual validation workflow" : "Conceptual project illustration"}</p>}
        </div>
      </section>
      {(project.problem || solution || technology || mediaSection || outlook) && <nav className="case-navigation" aria-label="Case study sections">
        <div className="shell">
          {project.problem && <a href="#problem">Problem</a>}
          {solution ? <a href="#solution">Solution</a> : null}
          {technology ? <a href="#technology">Technology</a> : null}
          {mediaSection && <a href="#demonstration">{demo ? "Demonstration" : "Project media"}</a>}
          {outlook && <a href="#outlook">Outlook</a>}
        </div>
      </nav>}
      <div className="shell case-content">
        {project.problem && <section className="case-block" id="problem">
          <p className="eyebrow"><span className="signal" /> Problem</p>
          <div><h2>{project.group === "Enterprise Software" ? "The business problem" : "The engineering problem"}</h2><p>{project.problem}</p></div>
        </section>}
        {solution ? <section className="case-block" id="solution">
          <p className="eyebrow"><span className="signal" /> Solution</p>
          <div>
            <h2>{proposed ? "The proposed solution" : "The developed solution"}</h2><p>{project.solution}</p>
            {project.role && <><h3>My contribution</h3><p>{project.role}</p></>}
            {project.capabilities?.length ? <><h3>{proposed ? "Planned capabilities" : "Implemented capabilities"}</h3>
            <ul className="case-list">{project.capabilities.map(item => <li key={item}>{item}</li>)}</ul></> : null}
          </div>
        </section> : null}
        {technology ? <section className="case-block" id="technology">
          <p className="eyebrow"><span className="signal" /> Technology</p>
          <div>
            <h2>{project.architecture?.length ? (proposed ? "Proposed architecture" : "Software architecture") : "Technology"}</h2>
            {project.architecture?.length ? <ol className="architecture">{project.architecture.map(step => <li key={step.name}><h3>{step.name}</h3><p>{step.description}</p></li>)}</ol> : null}
            {project.stack.length > 0 && <><h3>{proposed ? "Technical approach" : "Technology stack"}</h3>
            <ul className="tech-list">{project.stack.map(tech => <li key={tech}>{tech}</li>)}</ul></>}
            {project.challenge && <details className="technical-details"><summary>Technical challenge <ChevronDown size={19} aria-hidden="true" /></summary><p>{project.challenge}</p></details>}
          </div>
        </section> : null}
        {mediaSection ? (
          <section className="demo-section" id="demonstration">
            <p className="eyebrow"><span className="signal" /> Project media</p><h2>{demo && media ? media.label : "Photos and videos"}</h2>
            {demo && media && <>
            <MediaDialog kind="video" variant="demo" title={`${project.name} demonstration`} source={`${mediaBase}/${slug}-demo.mp4`} poster={`${mediaBase}/${media.poster}`} duration={media.duration} transcript={media.transcript} credit={media.credit} />
            <p className="media-note">{media.transcript}{media.credit ? ` ${media.credit}` : ""}</p>
            </>}
            {videos.length > 0 && <div className="case-hero-actions">
              {videos.map(video => <MediaDialog key={video.file} kind="video" variant="attachment" title={video.label} source={video.file} transcript={video.description} />)}
            </div>}
            {gallery.length > 0 && <div className="frame-grid">
              {gallery.map(frame => <MediaDialog key={frame.file} kind="image" title={frame.label} source={frame.file} detail={frame.detail} />)}
            </div>}
          </section>
        ) : null}
        {outlook && <section className="case-block" id="outlook">
          <p className="eyebrow"><span className="signal" /> Outlook</p>
          <div>
            <h2>{project.value ? (project.group === "Enterprise Software" ? "Business value" : "Engineering value") : "Outlook"}</h2>
            {project.value && <p>{project.value}</p>}
            {project.limitation && <><h3>Current limitations</h3><p>{project.limitation}</p></>}
            {project.direction && <><h3>Future direction</h3><p>{project.direction}</p></>}
          </div>
        </section>}
        {next.slug !== slug && <a className="next-project" href={projectPath(next.slug)}><span><span className="eyebrow">Next case study</span><strong>{next.name}</strong></span><ArrowUpRight size={33} aria-hidden="true" /></a>}
      </div>
      <Reveal />
    </main>
  );
}
