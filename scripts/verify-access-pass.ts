// Proves the access-pass gate end to end on a disposable fixture: no pass, a
// signed pass, a restart, an ended pass, and a backwards clock. The user's app,
// data directory and port are never touched.
import { spawn, type ChildProcess } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { verificationServerArgs, verificationServerEnvironment } from "./control-omb.ts";
import { signAccessPassToken } from "../server/access-pass.ts";
import { freePortBlock } from "../server/testing/ports.ts";

const ROOT = join(import.meta.dirname, "..");
const SECRET = randomBytes(48).toString("base64url");

interface Fixture { child: ChildProcess; url: string; logs: string[] }

async function start(dataDir: string, port: number): Promise<Fixture> {
  mkdirSync(join(dataDir, "tmp"), { recursive: true });
  const env = verificationServerEnvironment(process.env, dataDir, port);
  env.OMB_ACCESS_PASS_ENFORCE = "1";
  env.OMB_ACCESS_PASS_SECRET = SECRET;
  env.OMB_ACCESS_PASS_TIMEZONE = "UTC";
  const logs: string[] = [];
  const child = spawn(process.execPath, verificationServerArgs(env), { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
  child.stdout?.on("data", (chunk) => logs.push(String(chunk)));
  child.stderr?.on("data", (chunk) => logs.push(String(chunk)));
  const url = `http://127.0.0.1:${port}`;
  const deadline = Date.now() + 30_000;
  for (;;) {
    if (child.exitCode !== null) throw new Error(`fixture exited early:\n${logs.join("")}`);
    try {
      const response = await fetch(`${url}/api/health`, { signal: AbortSignal.timeout(1_000) });
      const body = response.ok ? await response.json() as { app?: string } : null;
      if (body?.app === "openduet") return { child, url, logs };
    } catch {
    }
    if (Date.now() > deadline) throw new Error(`fixture never became ready:\n${logs.join("")}`);
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
}

async function stop(fixture: Fixture): Promise<void> {
  if (fixture.child.exitCode !== null) return;
  fixture.child.kill();
  const deadline = Date.now() + 10_000;
  while (fixture.child.exitCode === null && Date.now() < deadline) await new Promise((resolve) => setTimeout(resolve, 100));
  if (fixture.child.exitCode === null) fixture.child.kill("SIGKILL");
}

async function call(url: string, path: string, init?: RequestInit): Promise<{ status: number; body: Record<string, unknown> }> {
  const response = await fetch(`${url}${path}`, { ...init, headers: { "content-type": "application/json", origin: url, ...init?.headers } });
  const text = await response.text();
  let body: unknown = {};
  try { body = JSON.parse(text); } catch { }
  return { status: response.status, body: body as Record<string, unknown> };
}

const dataDir = mkdtempSync(join(tmpdir(), "omb-pass-verify-"));
const port = await freePortBlock([0, 1]);
writeFileSync(join(dataDir, "config.json"), JSON.stringify({
  instances: { claude: { driver: "claudeAgent", displayName: "Verification fixture", config: { cli: join(ROOT, "server", "testing", "fake-claude-cli.ts") } } },
}, null, 2));

const results: Array<{ name: string; ok: boolean; detail: string }> = [];
let fixture: Fixture | undefined;
const check = (name: string, ok: boolean, detail: string) => {
  results.push({ name, ok, detail });
  process.stdout.write(`${ok ? "PASS" : "FAIL"}  ${name}  ${detail}\n`);
};

try {
  fixture = await start(dataDir, port);
  const bots = await call(fixture.url, "/api/bots");
  const botId = (bots.body.bots as Array<{ id: string }> | undefined)?.[0]?.id;
  check("fixture seeded a bot", Boolean(botId), `bot=${botId}`);

  const before = await call(fixture.url, "/api/access-pass");
  check("no pass means enforced and none", before.body.state === "none" && before.body.enforced === true, JSON.stringify(before.body));

  const blocked = await call(fixture.url, `/api/bots/${botId}/read`, { method: "POST", body: "{}" });
  check("no pass refuses a POST with 402 PASS_REQUIRED", blocked.status === 402 && blocked.body.code === "PASS_REQUIRED", `status=${blocked.status} code=${String(blocked.body.code)}`);

  const readable = await call(fixture.url, "/api/config");
  const readStatus = (readable.body.accessPass as { state?: string } | undefined)?.state;
  check("no pass still answers config status", readable.status === 200 && readStatus === "none", `status=${readable.status} state=${readStatus}`);

  const now = Date.now();
  const token = signAccessPassToken({ v: 1, kind: "6h", iat: now, exp: now + 86_400_000, jti: randomBytes(12).toString("hex") }, SECRET);
  const activated = await call(fixture.url, "/api/access-pass/activate", { method: "POST", body: JSON.stringify({ token }) });
  check("a signed code activates a 6h pass", activated.status === 200 && activated.body.state === "active" && activated.body.kind === "6h", `status=${activated.status} state=${String(activated.body.state)}`);

  const replay = await call(fixture.url, "/api/access-pass/activate", { method: "POST", body: JSON.stringify({ token }) });
  check("the same code cannot be replayed", replay.status === 409 && replay.body.code === "PASS_TOKEN_USED", `status=${replay.status} code=${String(replay.body.code)}`);

  const allowed = await call(fixture.url, `/api/bots/${botId}/read`, { method: "POST", body: "{}" });
  check("with a pass the same POST is not refused", allowed.status !== 402, `status=${allowed.status}`);

  const withPass = await call(fixture.url, "/api/config");
  const passStatus = withPass.body.accessPass as { kind?: string; remainingMs?: number } | undefined;
  check("config status exposes kind and remaining time", passStatus?.kind === "6h" && (passStatus.remainingMs ?? 0) > 0, JSON.stringify(passStatus));

  await stop(fixture);
  fixture = await start(dataDir, port);
  const restarted = await call(fixture.url, "/api/access-pass");
  check("the pass survives a restart", restarted.body.state === "active" && restarted.body.kind === "6h", JSON.stringify(restarted.body));

  await stop(fixture);
  const file = join(dataDir, "access-pass.json");
  const stored = JSON.parse(readFileSync(file, "utf8"));
  stored.pass.endsAt = Date.now() - 1_000;
  stored.lastSeenAt = Date.now() - 1_000;
  writeFileSync(file, JSON.stringify(stored));
  fixture = await start(dataDir, port);
  const expired = await call(fixture.url, "/api/access-pass");
  check("an ended pass reports PASS_EXPIRED", expired.body.state === "expired" && expired.body.code === "PASS_EXPIRED", JSON.stringify(expired.body));
  const afterBots = await call(fixture.url, "/api/bots");
  const afterBotId = (afterBots.body.bots as Array<{ id: string }> | undefined)?.[0]?.id;
  const refused = await call(fixture.url, `/api/bots/${afterBotId}/read`, { method: "POST", body: "{}" });
  check("an ended pass refuses work with 402", refused.status === 402 && refused.body.code === "PASS_EXPIRED", `status=${refused.status} code=${String(refused.body.code)}`);
  const stillReadable = await call(fixture.url, "/api/config");
  check("an ended pass still answers config", stillReadable.status === 200, `status=${stillReadable.status}`);

  await stop(fixture);
  const tampered = JSON.parse(readFileSync(file, "utf8"));
  tampered.pass.endsAt = Date.now() + 6 * 60 * 60_000;
  tampered.lastSeenAt = Date.now() + 60 * 60_000;
  writeFileSync(file, JSON.stringify(tampered));
  fixture = await start(dataDir, port);
  const locked = await call(fixture.url, "/api/access-pass");
  check("a backwards clock is CLOCK_TAMPERED", locked.body.state === "clock_tampered" && locked.body.code === "CLOCK_TAMPERED", JSON.stringify(locked.body));
} finally {
  if (fixture) await stop(fixture);
  rmSync(dataDir, { recursive: true, force: true });
}

const failed = results.filter((result) => !result.ok);
process.stdout.write(`\n${results.length - failed.length}/${results.length} checks passed\n`);
if (failed.length) process.exitCode = 1;
