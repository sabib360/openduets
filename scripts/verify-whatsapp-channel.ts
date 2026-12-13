#!/usr/bin/env -S node --experimental-strip-types
// The real server, WhatsApp route, channel service and conversation, with a
// loopback stand-in for Graph. Signs webhook payloads exactly as Meta does.
// Nothing here reaches Meta, an operator's app, or an operator's data.
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";

import { launchVerificationServer, runControlOmb } from "./control-omb.ts";
import { fixtureApi } from "./testing/preview-fixture.ts";

const APP_SECRET = "0123456789abcdef0123456789abcdef";
const VERIFY_TOKEN = "verify-me-123";
const PHONE_NUMBER_ID = "1234567890";
const ACCESS_TOKEN = "A".repeat(30);
const DISPLAY_NUMBER = "15550001111";
const NUMBER = "15550002222";

interface GraphCall {
  path: string;
  body: { to?: string; type?: string; text?: { body?: string } };
}

async function graphStub(): Promise<{ server: Server; base: string; calls: GraphCall[] }> {
  const calls: GraphCall[] = [];
  const server = createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    if (req.headers.authorization !== `Bearer ${ACCESS_TOKEN}`) {
      res.writeHead(401, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: "bad token" }));
      return;
    }
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    if (!url.pathname.startsWith(`/${PHONE_NUMBER_ID}/messages`)) {
      res.writeHead(404, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: "no such Graph path" }));
      return;
    }
    try { calls.push({ path: url.pathname, body: JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}") }); }
    catch { calls.push({ path: url.pathname, body: {} }); }
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ messages: [{ id: `wamid.out.${calls.length}` }] }));
  });
  await new Promise<void>((ready) => server.listen(0, "127.0.0.1", ready));
  return { server, base: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, calls };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function until<T>(check: () => T | Promise<T>, label: string, timeoutMs = 30_000): Promise<NonNullable<T>> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const value = await Promise.resolve().then(check).catch(() => null);
    if (value) return value as NonNullable<T>;
    if (Date.now() >= deadline) throw new Error(`timed out waiting for ${label}`);
    await sleep(200);
  }
}

function metaPayload(input: { id: string; from: string; body?: string; phoneNumberId?: string }): string {
  return JSON.stringify({
    object: "whatsapp_business_account",
    entry: [{
      changes: [{
        value: {
          metadata: { phone_number_id: input.phoneNumberId ?? PHONE_NUMBER_ID },
          messages: [{
            id: input.id,
            from: input.from,
            type: input.body === undefined ? "image" : "text",
            ...(input.body === undefined ? {} : { text: { body: input.body } }),
          }],
        },
      }],
    }],
  });
}

const evidence: Record<string, unknown> = {};
const graph = await graphStub();
const fixture = await launchVerificationServer({ ...process.env, OMB_WHATSAPP_API: graph.base });
const api = fixtureApi(fixture.info.url, { headers: { origin: fixture.info.url } });
evidence.logPath = fixture.info.logPath;
let sendWebhook: (raw: string, signature?: string) => Promise<{ status: number; body: unknown }>;
try {
  const deliver = (input: { id: string; from: string; body?: string; phoneNumberId?: string }) => {
    const raw = metaPayload(input);
    return sendWebhook(raw, `sha256=${createHmac("sha256", APP_SECRET).update(raw).digest("hex")}`);
  };
  sendWebhook = async (raw, signature) => {
    const response = await fetch(`${fixture.info.url}/api/whatsapp/webhook`, {
      method: "POST",
      headers: { "content-type": "application/json", ...(signature ? { "x-hub-signature-256": signature } : {}) },
      body: raw,
    });
    return { status: response.status, body: await response.json().catch(() => null) };
  };

  const { bots } = await api("GET", "/api/bots?messages=0");
  assert.equal(bots.length, 1, "the fixture seeds exactly one bot");
  const bot = bots[0] as { id: string; name: string; threadId: string };
  evidence.bot = { id: bot.id, name: bot.name, threadId: bot.threadId };
  const settled = await runControlOmb(["wait", "--bot", bot.id, "--task", bot.threadId, "--timeout", "30", "--url", fixture.info.url]) as { status?: string };
  assert.equal(settled.status, "settled");

  await api("POST", "/api/whatsapp/connection", {
    phoneNumberId: PHONE_NUMBER_ID,
    accessToken: ACCESS_TOKEN,
    appSecret: APP_SECRET,
    verifyToken: VERIFY_TOKEN,
    displayNumber: DISPLAY_NUMBER,
  });
  const status = await api("GET", "/api/whatsapp");
  assert.equal(status.configured, true);
  assert.equal(status.pairs.length, 0);
  const statusText = JSON.stringify(status);
  assert.ok(!statusText.includes(ACCESS_TOKEN));
  assert.ok(!statusText.includes(APP_SECRET));

  const goodHandshake = await fetch(`${fixture.info.url}/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=${VERIFY_TOKEN}&hub.challenge=4242`);
  assert.equal(goodHandshake.status, 200);
  assert.equal(await goodHandshake.text(), "4242");
  const badHandshake = await fetch(`${fixture.info.url}/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=4242`);
  assert.equal(badHandshake.status, 403);

  const unsigned = await sendWebhook("{}");
  assert.equal(unsigned.status, 401);
  const wrongSignature = await sendWebhook("{}", `sha256=${"0".repeat(64)}`);
  assert.equal(wrongSignature.status, 401);
  evidence.signatureRefused = true;

  const pairing = await api("POST", "/api/whatsapp/pairings", { botId: bot.id, threadId: bot.threadId });
  assert.match(pairing.code, /^[A-Z2-9]{8}$/);
  assert.equal(pairing.link, `https://wa.me/${DISPLAY_NUMBER}?text=${encodeURIComponent(pairing.code)}`);

  const paired = await deliver({ id: "wamid.pair", from: NUMBER, body: pairing.code });
  assert.deepEqual(paired.body, { ok: true, handled: 1 });
  const pairedReply = await until(() => graph.calls.find((call) => call.body.text?.body?.includes(`Paired with ${bot.name}`)), "the pairing reply");
  assert.equal(pairedReply.body.to, NUMBER);
  evidence.paired = true;

  const question = "What is the fixture status?";
  const asked = await deliver({ id: "wamid.question", from: NUMBER, body: question });
  assert.deepEqual(asked.body, { ok: true, handled: 1 });
  const forwarded = await until(async () => {
    const thread = await api("GET", `/api/threads/${bot.threadId}/messages?limit=100`);
    return (thread.messages as Array<{ role: string; kind: string; text?: string }>)
      .find((message) => message.role === "user" && message.kind === "text" && message.text === question);
  }, "the webhook text in the bot conversation");
  evidence.forwarded = forwarded.text;
  const finished = await runControlOmb(["wait", "--bot", bot.id, "--task", bot.threadId, "--timeout", "30", "--url", fixture.info.url]) as { status?: string };
  assert.equal(finished.status, "settled");
  const botReply = await until(() => graph.calls.find((call) => call.body.text?.body?.includes("hello from fake claude")), "the bot's reply through Graph");
  assert.equal(botReply.body.to, NUMBER);
  evidence.replied = botReply.body.text?.body;

  const replay = await deliver({ id: "wamid.question", from: NUMBER, body: question });
  assert.deepEqual(replay.body, { ok: true, handled: 0 }, "a repeated message id is handled once");
  await sleep(500);
  const userMessages = (await api("GET", `/api/threads/${bot.threadId}/messages?limit=100`)).messages
    .filter((message: { role: string; text?: string }) => message.role === "user" && message.text === question);
  assert.equal(userMessages.length, 1);
  evidence.replayed = true;

  const otherBusiness = await deliver({ id: "wamid.other", from: NUMBER, body: "ignored", phoneNumberId: "9999999999" });
  assert.deepEqual(otherBusiness.body, { ok: true, handled: 0 });

  const stop = await deliver({ id: "wamid.stop", from: NUMBER, body: "STOP" });
  assert.deepEqual(stop.body, { ok: true, handled: 1 });
  await until(() => graph.calls.find((call) => call.body.text?.body?.includes("no longer paired")), "the STOP reply");
  assert.equal((await api("GET", "/api/whatsapp")).pairs.length, 0);
  evidence.stopped = true;
  evidence.ok = true;
  console.log(JSON.stringify(evidence, null, 2));
} finally {
  writeFileSync(`${fixture.info.logPath}.whatsapp.json`, JSON.stringify({ ...evidence, graph: graph.calls }, null, 2));
  await fixture.close().catch(() => {});
  await new Promise<void>((closed) => graph.server.close(() => closed()));
}
