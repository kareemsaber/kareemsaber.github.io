import assert from "node:assert/strict";
import { readFile, readdir, stat } from "node:fs/promises";
import { extname, join } from "node:path";

const inventory = JSON.parse(await readFile("scripts/public-assets.json", "utf8"));
const approved = [...inventory.releaseCandidates, ...inventory.approvedApplicationAssets].sort();
const sitemap = await readFile("out/sitemap.xml", "utf8");
const routes = [...sitemap.matchAll(/<loc>https:\/\/kareemsaber\.github\.io\/([a-z0-9/-]*)<\/loc>/g)].map(match => match[1]);
assert.ok(routes.length >= 8, "Expected the original eight portfolio routes");
assert.equal(new Set(routes).size, routes.length, "Duplicate routes in sitemap");
async function filesIn(root, current = "") {
  const entries = await readdir(join(root, current), { withFileTypes: true });
  const files = await Promise.all(entries.map(async entry => {
    const path = current ? `${current}/${entry.name}` : entry.name;
    assert.ok(!entry.isSymbolicLink(), `Symbolic link in ${root}: ${path}`);
    return entry.isDirectory() ? filesIn(root, path) : path;
  }));
  return files.flat().sort();
}

assert.deepEqual(await filesIn("public"), approved, "Public asset inventory differs from disk");
for (const path of approved) {
  const [source, output] = await Promise.all([readFile(join("public", path)), readFile(join("out", path))]);
  assert.ok(source.equals(output), `Export asset differs: ${path}`);
}
for (const route of routes) {
  const html = await readFile(join("out", route, "index.html"), "utf8");
  assert.ok(html.includes(`href="https://kareemsaber.github.io/${route}"`), `Canonical URL missing: ${route}`);
  assert.ok(html.includes('property="og:image"'), `Open Graph image missing: ${route}`);
}
const files = await filesIn("out");
const allowedExtensions = new Set([".css", ".html", ".js", ".txt", ".woff", ".woff2", ".xml"]);
const prohibited = /(?:\/__(?:review|owner|owner-media)\/|\.private[\\/]|AD Generation\.mp4|Karim_Saber_Updated_CV\.|AIP-AI-Agent|Karim-saber0|file:\/\/\/(?:[a-z]:[\\/]|(?:Users|home|mnt)\/)|[a-z]:[\\/](?:Portfolio|Users)[\\/]|-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----)/i;
let total = 0;
let largest = 0;
for (const path of files) {
  assert.ok(approved.includes(path) || allowedExtensions.has(extname(path)), `Unexpected export file: ${path}`);
  assert.ok(!/(^|\/)(?:reference|\.private|\.env|node_modules|server)(\/|$)/i.test(path), `Private export path: ${path}`);
  const size = (await stat(join("out", path))).size;
  largest = Math.max(largest, size);
  total += size;
  if ([".html", ".js", ".txt", ".xml", ".css"].includes(extname(path))) {
    const contents = await readFile(join("out", path), "utf8");
    assert.ok(!prohibited.test(contents), `Private reference in ${path}`);
  }
}
assert.ok(largest < 100 * 1024 * 1024, "GitHub repository file limit exceeded");
assert.ok(total < 1_000_000_000, "GitHub Pages site size limit exceeded");
console.log(`Verified ${routes.length} routes, ${approved.length} inventoried assets and ${files.length} export files (${(total / 1e6).toFixed(2)} MB, largest ${(largest / 1e6).toFixed(2)} MB).`);
