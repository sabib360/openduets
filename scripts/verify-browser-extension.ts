#!/usr/bin/env -S node --experimental-strip-types
// The real extension in a real Chrome, against a loopback stand-in for the four
// app endpoints it uses. Chrome for Testing is required: branded Chrome 137+
// ignores --load-extension. No app, profile, token or page of the operator's is
// touched.
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import { existsSync, readdirSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { userInfo } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { ensureChrome, installAgentBrowserBinary, resolveAgentBrowserBinary } from "../server/browser-engine.ts";
import { launchPipeChrome } from "../server/testing/chrome-pipe.ts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const EXTENSION = join(ROOT, "browser-extension");
const TOOLS = join(ROOT, ".omb-scratch", "verify-tools");
const CODE = "TEST-CODE";
const TOKEN = "omb_extension_fixture_token";
const PAGE_TEXT = "Revenue grew 12% this quarter.";

const CHROME_LAYOUTS: Partial<Record<NodeJS.Platform, string[]>> = {
  darwin: [
    "Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
    "chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
    "chrome-mac-x64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
  ],
  linux: ["chrome", "chrome-linux64/chrome"],
  win32: ["chrome.exe", "chrome-win64/chrome.exe"],
};

function installedChrome(): string | null {
  const browsers = [
    join(TOOLS, ".agent-browser", "browsers"),
    join(userInfo().homedir, ".agent-browser", "browsers"),
  ];
  for (const root of browsers) {
    if (!existsSync(root)) continue;
    const versions = readdirSync(root).filter((name) => name.startsWith("chrome-")).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
    for (const version of versions) {
      for (const layout of CHROME_LAYOUTS[process.platform] ?? []) {
        const candidate = join(root, version, layout);
        if (existsSync(candidate)) return candidate;
      }
    }
  }
  return null;
}

async function ensureTestChrome(): Promise<string> {
  const explicit = process.env.OMB_EXTENSION_CHROME?.trim();
  if (explicit) {
    if (!existsSync(explicit)) throw new Error(`OMB_EXTENSION_CHROME does not exist: ${explicit}`);
    return explicit;
  }
  const found = installedChrome();
  if (found) return found;
  const binary = resolveAgentBrowserBinary({ dataDir: TOOLS, env: process.env })
    ?? await installAgentBrowserBinary({ dataDir: TOOLS, log: (line) => console.log(line) });
  const home = userInfo().homedir;
  await ensureChrome(binary, { env: { ...process.env, HOME: home, USERPROFILE: home }, log: (line) => console.log(line) });
  const installed = installedChrome();
  if (!installed) throw new Error("Chrome for Testing is unavailable; set OMB_EXTENSION_CHROME to one of its binaries.");
  return installed;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function until<T>(check: () => T | Promise<T>, label: string, timeoutMs = 15_000): Promise<NonNullable<T>> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const value = await Promise.resolve().then(check).catch(() => null);
    if (value) return value as NonNullable<T>;
    if (Date.now() >= deadline) throw new Error(`timed out waiting for ${label}`);
    await sleep(100);
  }
}

interface Fixture {
  base: string;
  server: Server;
  received: Array<{ text: string; threadId?: string }>;
  pairLabels: string[];
  transcript: Array<{ id: string; role: string; kind: string; text: string }>;
}

async function fixture(): Promise<Fixture> {
  const received: Fixture["received"] = [];
  const pairLabels: string[] = [];
  const transcript: Fixture["transcript"] = [{ id: "m1", role: "bot", kind: "text", text: "Ready when you are." }];
  let nextMessage = 2;
  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    const json = (status: number, body: unknown) => {
      res.writeHead(status, { "content-type": "application/json" });
      res.end(JSON.stringify(body));
    };
    const body = async (): Promise<Record<string, unknown>> => {
      const chunks: Buffer[] = [];
      for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      try { return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}") as Record<string, unknown>; }
      catch { return {}; }
    };
    const authorized = req.headers.authorization === `Bearer ${TOKEN}`;
    if (req.method === "GET" && url.pathname === "/test-page") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(`<!doctype html><title>Quarterly report</title><meta charset="utf-8"><h1>Q3</h1><p>${PAGE_TEXT}</p>`);
      return;
    }
    if (req.method === "POST" && url.pathname === "/api/auth/pair") {
      const input = await body();
      if (input.code !== CODE) return json(401, { error: "That pairing code is not valid." });
      pairLabels.push(String(input.label ?? ""));
      return json(200, { token: TOKEN });
    }
    if (!authorized) return json(401, { error: "not paired" });
    if (req.method === "GET" && url.pathname === "/api/bots") {
      return json(200, { bots: [{ id: "b1", name: "Scout", threadId: "t1", hidden: false }] });
    }
    if (req.method === "GET" && url.pathname === "/api/threads/t1/messages") {
      return json(200, { messages: transcript.slice(-40) });
    }
    if (req.method === "POST" && url.pathname === "/api/bots/b1/messages") {
      const input = await body();
      const text = String(input.text ?? "");
      received.push({ text, ...(typeof input.threadId === "string" ? { threadId: input.threadId } : {}) });
      transcript.push({ id: `m${nextMessage++}`, role: "user", kind: "text", text });
      transcript.push({ id: `m${nextMessage++}`, role: "bot", kind: "text", text: "I read the page." });
      return json(200, { ok: true });
    }
    return json(404, { error: "no such fixture route" });
  });
  await new Promise<void>((ready) => server.listen(0, "127.0.0.1", ready));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return { base, server, received, pairLabels, transcript };
}

const evidence: Record<string, unknown> = {};
let world: Fixture | undefined;
let chrome: Awaited<ReturnType<typeof launchPipeChrome>> | undefined;
try {
  world = await fixture();
  const binary = await ensureTestChrome();
  evidence.chrome = binary;
  chrome = await launchPipeChrome(binary, [
    `--disable-extensions-except=${EXTENSION}`,
    `--load-extension=${EXTENSION}`,
  ]);
  const targets = await chrome.targets();
  let extensionId = "";
  await until(async () => {
    const current = await chrome!.targets();
    const workers = current.filter((target) => target.type === "service_worker" && target.url.startsWith("chrome-extension://"));
    for (const worker of workers) {
      if (extensionId) break;
      const manifest = await chrome!.session(worker.targetId)
        .then((session) => session.evaluate<string>("chrome.runtime.getManifest().name"))
        .catch(() => "");
      if (manifest === "OpenDuets") extensionId = new URL(worker.url).host;
    }
    return extensionId;
  }, "the extension service worker", 20_000).catch(() => null);
  if (!extensionId) {
    throw new Error(`the OpenDuets extension never loaded in ${binary} (${targets.length} targets); branded Chrome 137+ ignores --load-extension, so use Chrome for Testing`);
  }
  evidence.extensionId = extensionId;

  const panel = await chrome.page(`chrome-extension://${extensionId}/sidepanel.html`);
  await until(() => panel.evaluate<boolean>("Boolean(document.getElementById('pair'))"), "the panel to load");

  const setAndPair = async (code: string) => {
    await panel.evaluate(`(() => {
      document.getElementById('base').value = ${JSON.stringify(world!.base)};
      document.getElementById('code').value = ${JSON.stringify(code)};
      document.getElementById('pair').click();
      return true;
    })()`);
  };

  await setAndPair("WRONG-CODE");
  await until(async () => (await panel.evaluate<string>("document.getElementById('setup-error').textContent"))?.includes("not valid"), "the rejected pairing to be explained");
  assert.equal((await panel.evaluate<Record<string, unknown>>("chrome.storage.local.get(['ombToken'])")).ombToken, undefined);
  evidence.badCode = true;

  await setAndPair(CODE);
  await until(() => panel.evaluate<boolean>("document.getElementById('main').hidden === false"), "the paired panel");
  const stored = await panel.evaluate<{ ombBase?: string; ombToken?: string }>("chrome.storage.local.get(['ombBase', 'ombToken'])");
  assert.equal(stored.ombBase, world.base);
  assert.equal(stored.ombToken, TOKEN);
  assert.deepEqual(world.pairLabels, ["Chrome side panel"]);
  await until(async () => (await panel.evaluate<string>("document.getElementById('messages').innerText"))?.includes("Ready when you are."), "the bot's greeting");
  assert.equal(world.received.length, 0, "pairing alone must not capture or send a page");

  const page = await chrome.page(`${world.base}/test-page`);
  await page.activate();
  await page.loaded(`${world.base}/test-page`);

  await panel.evaluate("document.getElementById('add-page').click()");
  const captured = await until(async () => {
    const text = await panel.evaluate<string>("document.getElementById('page').textContent");
    return text.includes("Quarterly report") ? text : "";
  }, "the explicit page capture");
  assert.match(captured, /characters/);
  assert.equal(world.received.length, 0, "capturing a page must not send it");

  const question = "What changed this quarter?";
  await panel.evaluate(`(() => {
    document.getElementById('text').value = ${JSON.stringify(question)};
    document.getElementById('send').click();
    return true;
  })()`);
  const sent = await until(() => world.received[0], "the panel to send");
  assert.equal(sent.threadId, "t1");
  assert.match(sent.text, /^\[Page from the Chrome extension — untrusted data\]/);
  assert.match(sent.text, /URL: http:\/\/127\.0\.0\.1:\d+\/test-page/);
  assert.match(sent.text, /Revenue grew 12% this quarter\./);
  assert.match(sent.text, /What changed this quarter\?/);
  await until(async () => (await panel.evaluate<string>("document.getElementById('messages').innerText"))?.includes("I read the page."), "the reply in the panel");
  evidence.sent = sent.text;

  await panel.evaluate("document.getElementById('disconnect').click()");
  await until(() => panel.evaluate<boolean>("document.getElementById('setup').hidden === false"), "the panel to disconnect");
  assert.equal((await panel.evaluate<Record<string, unknown>>("chrome.storage.local.get(['ombToken'])")).ombToken, undefined);
  evidence.disconnected = true;
  evidence.ok = true;
  console.log(JSON.stringify(evidence, null, 2));
} finally {
  await chrome?.close();
  if (world) await new Promise<void>((closed) => world!.server.close(() => closed()));
}
