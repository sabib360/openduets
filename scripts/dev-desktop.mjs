import { spawn, execFileSync } from "node:child_process";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.join(__dirname, "..");

function isPortOpen(port) {
  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${port}/`, () => {
      resolve(true);
    });
    req.on("error", () => {
      resolve(false);
    });
    req.setTimeout(500, () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function waitForPort(port, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await isPortOpen(port)) return true;
    await new Promise((r) => setTimeout(r, 200));
  }
  return false;
}

const isWindows = process.platform === "win32";
const npmCmd = isWindows ? "pnpm.cmd" : "pnpm";
const children = [];

function cleanup() {
  for (const child of children) {
    try {
      if (isWindows && child.pid) {
        execFileSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
      } else {
        child.kill("SIGTERM");
      }
    } catch {}
  }
  children.length = 0;
}

process.on("SIGINT", () => { cleanup(); process.exit(0); });
process.on("SIGTERM", () => { cleanup(); process.exit(0); });
process.on("exit", () => { cleanup(); });

try {
  execFileSync(process.execPath, [path.join(rootDir, "scripts", "prepare-cloudflared.mjs"), "--current"], {
    cwd: rootDir,
    stdio: "inherit",
  });
} catch (e) {
  console.warn("prepare-cloudflared warning:", e?.message ?? e);
}

const vitePort = Number(process.env.OMB_UI_PORT) || 5199;
const serverPort = Number(process.env.OMB_PORT) || 8799;

const viteRunning = await isPortOpen(vitePort);
if (!viteRunning) {
  console.log(`[dev:desktop] Starting Vite dev server on port ${vitePort}...`);
  const viteProc = spawn(npmCmd, ["dev"], {
    cwd: rootDir,
    stdio: "inherit",
    env: { ...process.env, OMB_UI_PORT: String(vitePort) },
    shell: isWindows,
  });
  children.push(viteProc);
  await waitForPort(vitePort);
} else {
  console.log(`[dev:desktop] Vite dev server already running on port ${vitePort}.`);
}

const serverRunning = await isPortOpen(serverPort);
if (!serverRunning) {
  console.log(`[dev:desktop] Starting OpenDuets backend server on port ${serverPort}...`);
  const serverProc = spawn(npmCmd, ["dev:server"], {
    cwd: rootDir,
    stdio: "inherit",
    env: { ...process.env, OMB_PORT: String(serverPort) },
    shell: isWindows,
  });
  children.push(serverProc);
  await waitForPort(serverPort);
} else {
  console.log(`[dev:desktop] Backend server already running on port ${serverPort}.`);
}

console.log("[dev:desktop] Launching Electron with live HMR & service watch...");
const electronExecutable = (await import("electron")).default;
const electronProc = spawn(electronExecutable, ["."], {
  cwd: rootDir,
  stdio: "inherit",
  env: {
    ...process.env,
    ELECTRON_START_URL: `http://127.0.0.1:${vitePort}`,
    OMB_DEV_WATCH: "1",
  },
});
children.push(electronProc);

electronProc.on("exit", (code) => {
  cleanup();
  process.exit(code ?? 0);
});

