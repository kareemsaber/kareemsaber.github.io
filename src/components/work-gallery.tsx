import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { groups, projectPath, projects, type Project } from "@/content/projects";
import { mediaBase, projectAttachments, showProjectMedia } from "@/lib/site";

export function ProjectCover({ project, priority = false, recorded = true }: { project: Project; priority?: boolean; recorded?: boolean }) {
  const uploadedCover = project.usePhotoCover && projectAttachments(project.attachments).find(item => item.type === "image");
  const originalCover = !project.hiddenMedia?.includes("cover");
  const isRecording = Boolean(originalCover && !uploadedCover && recorded && project.media && showProjectMedia(project.slug));
  const illustration = originalCover ? project.illustration : undefined;
  const src = uploadedCover ? uploadedCover.file : isRecording ? `${mediaBase}/${project.media?.poster}` : illustration;
  return (
    <div className={`project-cover cover-${project.slug} ${isRecording ? "recorded-cover" : ""}`}>
      {src ? <Image src={src} alt={uploadedCover ? uploadedCover.label : isRecording ? `${project.name} application footage` : ""} fill sizes="(max-width: 760px) 100vw, (max-width: 1050px) 65vw, 800px" preload={priority} /> : <div className="generic-cover" aria-hidden="true" />}
    </div>
  );
}

function ProjectMeta({ project }: { project: Project }) {
  return <p className="project-meta">{Object.entries({ industry: project.industry, period: project.period, status: project.status }).filter(([, value]) => value).map(([key, value]) => <span key={key}>{value}</span>)}</p>;
}

function ProjectIndex({ project }: { project: Project }) {
  return <p className="project-index eyebrow"><span>{project.number}</span><span>{project.group}</span></p>;
}

function FeaturedProject({ project }: { project: Project }) {
  return (
    <article className={`feature feature-${project.slug}`}>
      <div className="feature-visual">
        <a href={projectPath(project.slug)} aria-label={`Read the ${project.name} case study`}><ProjectCover project={project} recorded={false} /></a>
      </div>
      <div className="feature-info">
        <ProjectIndex project={project} />
        <h3><a href={projectPath(project.slug)}>{project.name}</a></h3>
        <p className="feature-subtitle">{project.subtitle}</p>
        <p className="project-description">{project.summary}</p>
        <ProjectMeta project={project} />
        <p className="feature-stack">{project.stack.slice(0, 4).join(" · ")}</p>
        <a className="text-link" href={projectPath(project.slug)}>View case study <ArrowUpRight size={18} aria-hidden="true" /></a>
      </div>
    </article>
  );
}

function ProjectRow({ project }: { project: Project }) {
  return (
    <article className="project-row">
      <a className="row-link" href={projectPath(project.slug)}>
        <span className="row-index">{project.number}</span>
        <ProjectCover project={project} recorded={false} />
        <div className="row-title"><h3>{project.name}</h3><p>{project.subtitle}</p></div>
        <div className="row-meta"><ProjectMeta project={project} />{project.stack.length > 0 && <p className="feature-stack">{project.stack.slice(0, 3).join(" · ")}</p>}</div>
        <span className="row-arrow"><ArrowUpRight size={24} aria-hidden="true" /></span>
      </a>
    </article>
  );
}

export function WorkGallery() {
  if (!projects.length) return <p>No projects to show.</p>;
  return (
    <>
      {projects.filter(project => project.media).map(project => <FeaturedProject key={project.slug} project={project}/>)}
      <div className="other-projects">
        {groups.map(group => (
          <div className="project-group" key={group}>
            <p className="group-divider eyebrow">{group}</p>
            {projects.filter(project => project.group === group && !project.media).map(project => <ProjectRow key={project.slug} project={project}/>)}
          </div>
        ))}
      </div>
    </>
  );
}
