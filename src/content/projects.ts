import baseProjects from "./base-projects.json";
import additionalProjects from "./additional-projects.json";
import { getDraftProjects } from "@/lib/owner-content";

export type ImageFrame = {
  file: string;
  label: string;
  detail: string;
};

export type ProjectAttachment = {
  file: string;
  type: "image" | "video";
  label: string;
  description?: string;
};

export type Project = {
  slug: string;
  number: string;
  name: string;
  subtitle: string;
  industry: string;
  group: "Aviation & Engineering" | "Enterprise Software";
  period: string;
  status: string;
  summary: string;
  problem?: string;
  solution?: string;
  role?: string;
  capabilities?: string[];
  architecture?: { name: string; description: string }[];
  stack: string[];
  challenge?: string;
  value?: string;
  limitation?: string;
  direction?: string;
  illustration?: string;
  socialImage?: string;
  attachments?: ProjectAttachment[];
  usePhotoCover?: boolean;
  hiddenMedia?: string[];
  media?: {
    poster: string;
    previewDuration: string;
    previewTranscript: string;
    label: string;
    duration: string;
    transcript: string;
    credit?: string;
    frames: ImageFrame[];
  };
};

type ProjectEntry = Omit<Project, "number"> & { archived?: boolean };
const entries = new Map<string, ProjectEntry>();
for (const project of [...baseProjects, ...additionalProjects] as ProjectEntry[]) entries.set(project.slug, project);
for (const project of getDraftProjects()) entries.set(project.slug, project);
export const projects: Project[] = [...entries.values()].filter(project => !project.archived)
  .map((project, index) => ({ ...project, number: String(index + 1).padStart(2, "0") }));

export const groups = ["Aviation & Engineering", "Enterprise Software"] as const;
export const projectPath = (slug: string) => `/work/${slug}/`;
