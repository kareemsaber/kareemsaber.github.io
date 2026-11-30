import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { reviewMedia } from "./site";
import type { Project } from "@/content/projects";

const ownerData = process.env.PORTFOLIO_OWNER_DATA_DIR || ".private/owner";

export function getDraftProjects(): (Omit<Project, "number"> & { archived?: boolean })[] {
  if (!reviewMedia) return [];
  const file = resolve(ownerData, "projects.json");
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : [];
}

export const portraitPath = reviewMedia ? "/__review/portrait.webp" : "/images/karim-saber.webp";

export function getReviewedAirportNames(): string[] {
  const file = resolve(".private/review-airports.txt");
  const names = process.env.PORTFOLIO_AIRPORT_NAMES ?? (reviewMedia && existsSync(file) ? readFileSync(file, "utf8") : "");
  return names.split("|").map(name => name.trim()).filter(Boolean);
}
