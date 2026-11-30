import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";

const review = process.argv.includes("--review");
const privateAssets = resolve(".private/review-assets");
const webRoot = resolve(review ? process.env.PORTFOLIO_REVIEW_DIR || ".private/review-export" : "out");
const port = Number(process.env.PORTFOLIO_PORT || 4173);
const host = `127.0.0.1:${port}`;
const owner = review ? await import("./owner-editor.mjs") : null;
const handleOwner = owner?.createOwnerEditor(host, webRoot);
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".pdf": "application/pdf",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};

await stat(resolve(webRoot, "index.html"));

createServer(async (request, response) => {
  try {
    const url = new URL(request.url, `http://${host}`);
    const pathname = decodeURIComponent(url.pathname);
    if (await handleOwner?.(request, response, pathname)) return;
    if (request.method !== "GET" && request.method !== "HEAD") {
      response.writeHead(405, { Allow: "GET, HEAD" }).end();
      return;
    }
    if (pathname.split("/").some(segment => segment.startsWith(".") || segment.includes("\\"))) {
      response.writeHead(404).end();
      return;
    }
    const privateMatch = review && /^\/__review\/([a-z0-9-]+\.(?:webp|mp4))$/.exec(pathname);
    const ownerMatch = owner && /^\/__owner-media\/([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.(?:webp|mp4|webm))$/.exec(pathname);
    const root = ownerMatch ? owner.ownerMedia : privateMatch ? privateAssets : webRoot;
    const relativePath = ownerMatch?.[1] ?? privateMatch?.[1] ?? pathname.slice(1);
    let path = resolve(root, relativePath);
    if (path !== root && !path.startsWith(root + sep)) {
      response.writeHead(404).end();
      return;
    }
    const portrait = owner && pathname === "/__review/portrait.webp";
    if (portrait) {
      path = await stat(owner.ownerPortrait).then(() => owner.ownerPortrait, error => {
        if (error.code !== "ENOENT") throw error;
        return resolve(webRoot, "images/karim-saber.webp");
      });
    }

    let file = await stat(path).catch(() => null);
    if (file?.isDirectory()) {
      if (!pathname.endsWith("/")) {
        response.writeHead(308, { Location: pathname + "/" + url.search }).end();
        return;
      }
      path = resolve(path, "index.html");
      file = await stat(path).catch(() => null);
    }
    const status = file?.isFile() ? 200 : 404;
    if (status === 404) {
      path = resolve(webRoot, "404.html");
      file = await stat(path);
    }

    const headers = {
      "Content-Type": types[extname(path)] ?? "application/octet-stream",
      "Content-Length": file.size,
      "X-Content-Type-Options": "nosniff",
      "Accept-Ranges": "bytes",
    };
    if (review) headers["X-Robots-Tag"] = "noindex, nofollow";
    if (portrait || ownerMatch || (review && pathname.endsWith(".mp4"))) headers["Cache-Control"] = "no-store";
    const range = status === 200 && request.headers.range;
    let bounds;
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      const start = match?.[1] ? Number(match[1]) : Math.max(file.size - Number(match?.[2]), 0);
      const end = match?.[1] && match[2] ? Math.min(Number(match[2]), file.size - 1) : file.size - 1;
      if (!match || (!match[1] && !match[2]) || !Number.isSafeInteger(start) || start >= file.size || start > end) {
        response.writeHead(416, { "Content-Range": `bytes */${file.size}` }).end();
        return;
      }
      bounds = { start, end };
      headers["Content-Range"] = `bytes ${start}-${end}/${file.size}`;
      headers["Content-Length"] = end - start + 1;
    }
    response.writeHead(bounds ? 206 : status, headers);
    if (request.method === "HEAD") response.end();
    else {
      const stream = createReadStream(path, bounds);
      response.on("close", () => stream.destroy());
      stream.on("error", () => response.destroy());
      stream.pipe(response);
    }
  } catch {
    if (!response.headersSent) response.writeHead(500);
    response.end();
  }
}).listen(port, "127.0.0.1", () => {
  console.log(`Portfolio ${review ? "owner review" : "release export"} at http://127.0.0.1:${port}/`);
});
