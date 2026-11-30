import type { MetadataRoute } from "next";
import { projectPath, projects } from "@/content/projects";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/work/", "/about/", ...projects.map(project => projectPath(project.slug))].map(path => ({
    url: new URL(path, siteUrl).href,
  }));
}
