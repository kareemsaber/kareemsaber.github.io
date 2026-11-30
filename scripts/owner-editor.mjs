import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir, open, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import sharp from "sharp";
import baseProjects from "../src/content/base-projects.json" with { type: "json" };
import additionalProjects from "../src/content/additional-projects.json" with { type: "json" };

const groups = ["Aviation & Engineering", "Enterprise Software"];
const ownerData = resolve(process.env.PORTFOLIO_OWNER_DATA_DIR || ".private/owner");
export const ownerPortrait = resolve(ownerData, "portrait.webp");
export const ownerMedia = resolve(ownerData, "media");
const attachmentFile = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.(?:webp|mp4|webm)$/;
const projectFile = resolve(ownerData, "projects.json");
let building = false;

class InputError extends Error {}

function send(response, status, payload, type = "application/json; charset=utf-8") {
  response.writeHead(status, {
    "Content-Type": type,
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "noindex, nofollow",
    "Cache-Control": "no-store",
  });
  response.end(typeof payload === "string" ? payload : JSON.stringify(payload));
}

async function readBody(request, limit) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > limit) {
      request.resume();
      throw new InputError("The upload is larger than allowed.");
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function save(file, bytes) {
  await mkdir(ownerData, { recursive: true });
  const temp = resolve(ownerData, randomUUID() + ".tmp");
  try {
    await writeFile(temp, bytes, { flag: "wx" });
    await rename(temp, file);
  } finally {
    await rm(temp, { force: true });
  }
}

async function draftProjects() {
  try {
    return JSON.parse(await readFile(projectFile, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

function caseCollection(drafts) {
  const collection = new Map();
  for (const project of [...baseProjects, ...additionalProjects, ...drafts]) collection.set(project.slug, project);
  return collection;
}

function originalMediaKeys(project) {
  return project ? [
    ...(project.illustration || project.media?.poster ? ["cover"] : []),
    ...(project.media ? ["preview", "demo", ...project.media.frames.map(frame => frame.file)] : []),
  ] : [];
}

async function projectFrom(data, existing) {
  if (!data || typeof data !== "object" || !groups.includes(data.group)) throw new InputError("Choose a valid project category.");

  function field(key, max, required = false) {
    const value = typeof data[key] === "string" ? data[key].trim() : "";
    if ((required && !value) || value.length > max) throw new InputError(`Check the ${key} field (maximum ${max} characters).`);
    return value;
  }

  const name = field("name", 80, true);
  const slug = existing?.slug || name.normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (!slug) throw new InputError("The project name needs at least one letter or number for its URL.");
  const stack = [...new Set(field("technologies", 240).split(",").map(value => value.trim()).filter(Boolean))];
  const lines = key => [...new Set(field(key, 4000).split(/\r?\n/).map(value => value.trim()).filter(Boolean))];
  const architecture = lines("architecture").map(line => {
    const [step, ...rest] = line.split("|");
    const description = rest.join("|").trim();
    if (!step.trim() || !description) throw new InputError("Use Name | Description for each architecture step.");
    return { name: step.trim(), description };
  });
  const attachments = data.attachments ?? [];
  if (!Array.isArray(attachments) || attachments.length > 24) throw new InputError("A project can have up to 24 uploaded files.");
  const seen = new Set();
  for (const attachment of attachments) {
    if (!attachment || typeof attachment.file !== "string" || !attachmentFile.test(attachment.file)
      || typeof attachment.label !== "string" || !attachment.label.trim() || attachment.label.length > 140
      || typeof attachment.description !== "string" || attachment.description.length > 800
      || seen.has(attachment.file)) throw new InputError("Check the titles and descriptions of your uploaded media.");
    if (!await stat(resolve(ownerMedia, attachment.file)).then(info => info.isFile(), () => false)) {
      throw new InputError("An uploaded file is missing. Select it again.");
    }
    seen.add(attachment.file);
  }
  const original = originalMediaKeys(existing);
  return {
    ...existing,
    slug, name, subtitle: field("subtitle", 130, true), group: data.group, summary: field("summary", 800, true),
    industry: field("industry", 80), period: field("period", 70), status: field("status", 80) || existing?.status || "Draft",
    problem: field("problem", 2000), solution: field("solution", 2000), role: field("role", 2000), stack,
    capabilities: lines("capabilities"), architecture, challenge: field("challenge", 2000),
    value: field("value", 2000), limitation: field("limitation", 2000), direction: field("direction", 2000),
    hiddenMedia: original.filter(key => Array.isArray(data.hiddenMedia) && data.hiddenMedia.includes(key)),
    usePhotoCover: data.usePhotoCover === true,
    attachments: attachments.map(({ file, label, description }) => ({
      file, label: label.trim(), description: description.trim(), type: file.endsWith(".webp") ? "image" : "video",
    })),
  };
}

const photoTypes = ["image/jpeg", "image/png", "image/webp"];
async function readPhoto(request, width, height) {
  const image = await readBody(request, 12 * 1024 * 1024);
  try {
    const input = sharp(image, { limitInputPixels: 40_000_000 });
    const { format } = await input.metadata();
    if (!["jpeg", "png", "webp"].includes(format)) throw new Error("Unsupported input");
    return await input.rotate().resize(width, height, { fit: "inside", withoutEnlargement: true }).webp({ quality: 89 }).toBuffer();
  } catch {
    throw new InputError("Choose a readable JPEG, PNG or WebP image under 40 megapixels.");
  }
}

async function saveAttachment(request) {
  const type = request.headers["content-type"];
  await mkdir(ownerMedia, { recursive: true });
  const id = randomUUID();
  if (photoTypes.includes(type)) {
    const file = id + ".webp";
    await save(resolve(ownerMedia, file), await readPhoto(request, 1920, 1920));
    return { file, type: "image" };
  }
  const extension = type === "video/mp4" ? "mp4" : type === "video/webm" ? "webm" : null;
  if (!extension) throw new InputError("Choose a JPEG, PNG, WebP, MP4 or WebM file.");
  const limit = 250 * 1024 * 1024;
  if (Number(request.headers["content-length"]) > limit) throw new InputError("Videos must be 250 MB or smaller.");
  const temp = resolve(ownerMedia, id + ".tmp");
  const file = id + "." + extension;
  let size = 0;
  async function* limited() {
    for await (const chunk of request.iterator({ destroyOnReturn: false })) {
      size += chunk.length;
      if (size > limit) {
        request.resume();
        throw new InputError("Videos must be 250 MB or smaller.");
      }
      yield chunk;
    }
  }
  try {
    await pipeline(Readable.from(limited()), createWriteStream(temp, { flags: "wx" }));
    const handle = await open(temp, "r");
    const header = Buffer.alloc(12);
    try { await handle.read(header, 0, header.length, 0); } finally { await handle.close(); }
    const valid = extension === "mp4"
      ? header.toString("ascii", 4, 8) === "ftyp"
      : header.readUInt32BE(0) === 0x1a45dfa3;
    if (!valid) throw new InputError("The selected file does not match the MP4 or WebM format.");
    await rename(temp, resolve(ownerMedia, file));
    return { file, type: "video" };
  } finally {
    await rm(temp, { force: true });
  }
}

async function rebuild() {
  const result = await new Promise((resolveResult, reject) => {
    const child = spawn(process.execPath, [resolve("node_modules/next/dist/bin/next"), "build"], {
      env: { ...process.env, PORTFOLIO_REVIEW_MEDIA: "1", PORTFOLIO_OWNER_DATA_DIR: ownerData, NEXT_TELEMETRY_DISABLED: "1" },
      stdio: ["ignore", "inherit", "inherit"],
      windowsHide: true,
    });
    child.once("error", reject);
    child.once("exit", resolveResult);
  });
  if (result !== 0) throw new Error("Portfolio review build failed");
}

export function createOwnerEditor(expectedHost, webRoot) {
  return async function handleOwner(request, response, pathname) {
    if (pathname !== "/__owner" && !pathname.startsWith("/__owner/")) return false;
    if (request.headers.host !== expectedHost) {
      send(response, 403, { message: "Open this editor using its loopback address." });
      return true;
    }
    if (request.method === "GET" && (pathname === "/__owner" || pathname === "/__owner/")) {
      send(response, 200, await readFile(new URL("./owner-editor.html", import.meta.url), "utf8"), "text/html; charset=utf-8");
      return true;
    }
    if (request.method === "GET" && pathname === "/__owner/editor.js") {
      send(response, 200, await readFile(new URL("./owner-editor-ui.js", import.meta.url), "utf8"), "text/javascript; charset=utf-8");
      return true;
    }
    if (request.method === "GET" && pathname === "/__owner/projects") {
      const collection = caseCollection(await draftProjects());
      const projects = await Promise.all([...collection.values()].map(async project => {
        const available = !project.archived && await stat(resolve(webRoot, "work", project.slug, "index.html")).then(() => true, () => false);
        return { ...project, originalMedia: originalMediaKeys(project), href: available ? `/work/${project.slug}/` : null };
      }));
      send(response, 200, { projects });
      return true;
    }
    if (request.method !== "POST" || request.headers.origin !== `http://${expectedHost}` || request.headers["x-portfolio-editor"] !== "1") {
      send(response, 403, { message: "This action is only available in the local editor." });
      return true;
    }

    try {
      if (pathname === "/__owner/portrait") {
        if (!photoTypes.includes(request.headers["content-type"] ?? "")) {
          throw new InputError("Choose a JPEG, PNG or WebP image.");
        }
        await save(ownerPortrait, await readPhoto(request, 1100, 1375));
        send(response, 200, { message: "Photo updated for Home and About." });
      } else if (pathname === "/__owner/upload") {
        send(response, 200, await saveAttachment(request));
      } else if (pathname === "/__owner/projects" || pathname === "/__owner/rebuild") {
        if (building) {
          send(response, 409, { message: "A preview rebuild is already running. Try again when it finishes." });
          return true;
        }
        building = true;
        let project;
        let message = "Preview rebuilt.";
        try {
          if (pathname === "/__owner/projects") {
            if (request.headers["content-type"] !== "application/json") throw new InputError("Submit the project from the editor.");
            let body;
            try { body = JSON.parse(await readBody(request, 96 * 1024)); } catch { throw new InputError("The project form is invalid or too large."); }
            if (!body || typeof body !== "object") throw new InputError("The project form is invalid.");
            const edits = await draftProjects();
            const collection = caseCollection(edits);
            const existing = collection.get(body.slug);
            if (body.slug && !existing) throw new InputError("This project no longer exists. Refresh the list.");
            if (body.action === "archive" || body.action === "restore") {
              if (!existing) throw new InputError("Choose a saved project.");
              project = { ...existing, archived: body.action === "archive" };
              message = project.archived ? "Project removed from the preview." : "Project restored.";
            } else {
              project = await projectFrom(body, existing);
              if (!existing && collection.has(project.slug)) throw new InputError("A project already has that URL. Choose a different name.");
              message = existing ? "Project changes saved." : "Draft saved and preview rebuilt.";
            }
            const previous = edits.findIndex(item => item.slug === project.slug);
            if (previous >= 0) edits[previous] = project;
            else edits.push(project);
            await save(projectFile, JSON.stringify(edits, null, 2) + "\n");
          }
          await rebuild();
          send(response, 200, { message, href: project && !project.archived ? `/work/${project.slug}/` : "/work/" });
        } catch (error) {
          if (error instanceof InputError) throw error;
          console.error(error);
          const message = project
            ? "The preview update could not finish. Check the draft list before retrying."
            : "The preview build failed. Check the local server log and retry.";
          send(response, 500, { message });
        } finally {
          building = false;
        }
      } else {
        send(response, 404, { message: "Editor action not found." });
      }
    } catch (error) {
      if (!(error instanceof InputError)) console.error(error);
      send(response, error instanceof InputError ? 400 : 500, { message: error instanceof InputError ? error.message : "The editor could not save your change." });
    }
    return true;
  };
}
