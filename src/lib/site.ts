import type { Metadata } from "next";
import { profile } from "@/content/profile";
import inventory from "../../scripts/public-assets.json";
import type { ProjectAttachment } from "@/content/projects";

export const siteUrl = "https://kareemsaber.github.io";
export const reviewMedia = process.env.PORTFOLIO_REVIEW_MEDIA === "1";
export const mediaBase = reviewMedia ? "/__review" : "/media";
export function showProjectMedia(slug: string) {
  return reviewMedia || (inventory.approvedApplicationAssets as string[]).includes(`media/${slug}-demo.mp4`);
}

export function showProjectPreview(slug: string) {
  return reviewMedia || (inventory.approvedApplicationAssets as string[]).includes(`media/${slug}-preview.mp4`);
}

export function projectAttachments(attachments: ProjectAttachment[] = []) {
  const approved = [...inventory.releaseCandidates, ...inventory.approvedApplicationAssets] as string[];
  return attachments.flatMap(attachment => {
    if (attachment.file.startsWith("/") && approved.includes(attachment.file.slice(1))) return [attachment];
    if (reviewMedia && /^[a-f0-9-]+\.(?:webp|mp4|webm)$/.test(attachment.file)) {
      return [{ ...attachment, file: `/__owner-media/${attachment.file}` }];
    }
    return [];
  });
}

export function pageMetadata(title: string, description: string, path: string, image = "/branding/social.jpg"): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: `${title} | ${profile.name}`,
      description,
      url: path,
      siteName: profile.name,
      type: "website",
      images: [{ url: image, width: 1200, height: 630, alt: `${title} · Karim Saber` }],
    },
    twitter: { card: "summary_large_image", title: `${title} | ${profile.name}`, description, images: [image] },
  };
}
