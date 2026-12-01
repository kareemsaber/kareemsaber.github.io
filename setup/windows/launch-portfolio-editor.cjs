/* eslint-disable @typescript-eslint/no-require-imports -- Windows shortcut runs this CommonJS entry point. */
const { spawn } = require("node:child_process");
const { closeSync, existsSync, openSync, readFileSync, renameSync, writeFileSync } = require("node:fs");
const { createServer } = require("node:net");
const { join, resolve } = require("node:path");
const { setTimeout: delay } = require("node:timers/promises");

const workspace = resolve(__dirname, "..");
const logPath = join(__dirname, "portfolio-launcher.log");
const urlPath = join(__dirname, "portfolio-editor-url.txt");
const statePath = join(__dirname, "portfolio-editor-process.json");
const customPort = process.env.PORTFOLIO_SHORTCUT_TEST_PORT;
const ports = customPort ? [Number(customPort)] : [4173, 4175, 4176, 4177, 4178];

function editorUrl(port) {
  return `http://127.0.0.1:${port}/__owner/`;
}

async function editorResponds(port) {
  try {
    const response = await fetch(editorUrl(port), { signal: AbortSignal.timeout(2000), redirect: "error" });
    return response.ok
      && response.headers.get("x-robots-tag") === "noindex, nofollow"
      && (await response.text()).includes("<h1>Edit portfolio</h1>");
  } catch {
    return false;
  }
}

async function portAvailable(port) {
  return new Promise(resolveAvailable => {
    const listener = createServer();
    listener.once("error", () => resolveAvailable(false));
    listener.listen(port, "127.0.0.1", () => listener.close(error => resolveAvailable(!error)));
  });
}

async function buildIfMissing(environment, log) {
  if (existsSync(join(__dirname, "review-export", "index.html"))) return;
  const next = join(workspace, "node_modules", "next", "dist", "bin", "next");
  if (!existsSync(next)) throw new Error("Portfolio dependencies are missing. Run Setup.cmd in a new destination or repair this checkout.");
  await new Promise((resolveBuild, reject) => {
    const build = spawn(process.execPath, [next, "build"], {
      cwd: workspace, env: { ...environment, PORTFOLIO_REVIEW_MEDIA: "1", NEXT_TELEMETRY_DISABLED: "1" },
      stdio: ["ignore", log, log], windowsHide: true,
    });
    build.once("error", reject);
    build.once("exit", code => code === 0 ? resolveBuild() : reject(new Error(`The review build exited with code ${code}.`)));
  });
}

async function startEditor(port, environment, log) {
  const server = spawn(process.execPath, ["scripts/preview.mjs", "--review"], {
    cwd: workspace, env: { ...environment, PORTFOLIO_PORT: String(port) },
    stdio: ["ignore", log, log], detached: true, windowsHide: true,
  });
  let startupError;
  server.once("error", error => { startupError = error; });
  server.unref();
  for (let attempt = 0; attempt < 40; attempt++) {
    if (startupError) throw startupError;
    if (await editorResponds(port)) return server.pid;
    if (server.exitCode !== null) throw new Error(`The preview server exited with code ${server.exitCode}.`);
    await delay(250);
  }
  throw new Error("The editor did not respond after startup.");
}

async function main() {
  if (ports.some(port => !Number.isInteger(port) || port < 1024 || port > 65535)) throw new Error("Invalid editor port.");
  if (existsSync(statePath)) {
    try {
      const { port, pid } = JSON.parse(readFileSync(statePath, "utf8"));
      if (ports.includes(port) && Number.isInteger(pid) && pid > 0) {
        process.kill(pid, 0);
        if (await editorResponds(port)) {
          writeFileSync(urlPath, editorUrl(port));
          return;
        }
      }
    } catch {
      // The previously launched editor is no longer available.
    }
  }

  const environment = { ...process.env };
  delete environment.PORTFOLIO_REVIEW_DIR;
  const log = openSync(logPath, "a");
  try {
    writeFileSync(log, `\n[${new Date().toISOString()}] Starting the portfolio editor.\n`);
    await buildIfMissing(environment, log);
    for (const port of ports) {
      if (await portAvailable(port)) {
        const pid = await startEditor(port, environment, log);
        const temporary = statePath + "." + process.pid + ".tmp";
        writeFileSync(temporary, JSON.stringify({ port, pid }), { flag: "wx" });
        renameSync(temporary, statePath);
        writeFileSync(urlPath, editorUrl(port));
        return;
      }
    }
    throw new Error("All local preview ports are in use.");
  } finally {
    closeSync(log);
  }
}

main().catch(error => {
  writeFileSync(logPath, `\n[${new Date().toISOString()}] ${error.message}\n`, { flag: "a" });
  console.error(error.message);
  process.exitCode = 1;
});
