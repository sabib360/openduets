// Voice voice-features e2e: the Wispr-Flow voice settings (dictionary, snippets, per-app
// formatting, dictation language) against the disposable verification fixture. It proves the
// config echo, the patch validation, the HTTP transcribe text path and a real WebSocket
// dictation session. No transcription key is on file, so formatting styles degrade the same
// way they do for a person without keys: a style is honoured only as far as no model is needed.
// Whether a bundled whisper.cpp engine is staged changes `transcribeAvailable` and how long a
// phrase takes, so the assertions below hold with and without it.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import WebSocket from "ws";
import { launchVerificationServer, type VerificationServer } from "../control-omb.ts";

describe("the Wispr-Flow voice features in the isolated fixture", () => {
  let fixture: VerificationServer;
  const childHeaders = { "content-type": "application/json", origin: "" };

  beforeAll(async () => {
    fixture = await launchVerificationServer();
    childHeaders.origin = fixture.info.url;
  }, 40_000);

  afterAll(async () => {
    await fixture?.close();
  });

  const put = async (patch: unknown) => {
    const response = await fetch(`${fixture.info.url}/api/config`, {
      method: "PUT",
      headers: childHeaders,
      body: JSON.stringify(patch),
    });
    return response;
  };

  it("echos default voice settings and passes them back through the config patch", async () => {
    const config = await fetch(`${fixture.info.url}/api/config`, { headers: childHeaders }).then((r) => r.json()) as {
      stt?: { language: string; dictionary: string[]; snippets: unknown[]; appStyles: unknown[]; defaultStyle: string; transcribeAvailable: boolean; formatAvailable: boolean };
    };
    expect(config.stt).toMatchObject({
      language: "auto",
      dictionary: [],
      snippets: [],
      appStyles: [],
      defaultStyle: "default",
      formatAvailable: false,
    });
    expect(typeof config.stt?.transcribeAvailable).toBe("boolean");

    const saved = await put({
      stt: {
        language: "de",
        dictionary: ["Azerbaijani", "OpenDuets"],
        snippets: [{ shortcut: "email", text: "jane@example.com" }],
        appStyles: [{ match: "chrome", style: "casual" }],
        defaultStyle: "formal",
      },
    });
    expect(saved.status).toBe(200);
    const echoed = await fetch(`${fixture.info.url}/api/config`, { headers: childHeaders }).then((r) => r.json()) as {
      stt?: { language: string; dictionary: string[]; snippets: Array<{ shortcut: string; text: string }>; appStyles: Array<{ match: string; style: string }>; defaultStyle: string };
    };
    expect(echoed.stt).toMatchObject({
      language: "de",
      dictionary: ["Azerbaijani", "OpenDuets"],
      snippets: [{ shortcut: "email", text: "jane@example.com" }],
      appStyles: [{ match: "chrome", style: "casual" }],
      defaultStyle: "formal",
    });
  });

  it("refuses an out-of-shape voice patch", async () => {
    const tooMany = await put({
      stt: { dictionary: Array.from({ length: 501 }, (_, i) => `word${i}`) },
    });
    expect(tooMany.status).toBe(400);
    const badStyle = await put({ stt: { defaultStyle: "yelling" } });
    expect(badStyle.status).toBe(400);
  });

  it("expands saved snippets on the dictation text path", async () => {
    const response = await fetch(`${fixture.info.url}/api/stt/transcribe`, {
      method: "POST",
      headers: childHeaders,
      body: JSON.stringify({ text: "um send my email now", app: "Terminal|Notes" }),
    });
    const data = await response.json() as { text: string; rawText: string };
    expect(data.rawText).toBe("um send my email now");
    expect(data.text).toBe("Send my jane@example.com now.");
  });

  it("dictates over the real WebSocket with a language and app flagged mid-session", async () => {
    // A keyless fixture without a staged engine returns an empty final; with one, silence
    // still needs a moment to decode. Either way the session proves the whole pipe (hello
    // language, mid-session app frame, phrase flush) end to end. Snippet expansion on finals
    // is covered by the route unit test with a stubbed transcriber, and by the text path above.
    const ws = new WebSocket(`${fixture.info.url.replace("http", "ws")}/api/stt/stream`);
    await new Promise<void>((resolve, reject) => {
      ws.once("open", () => resolve());
      ws.once("error", reject);
    });
    const frames: Array<{ t: string; text?: string }> = [];
    const readyFrames = new Promise<void>((resolve) => {
      ws.once("message", () => resolve());
    });
    ws.on("message", (data) => frames.push(JSON.parse(String(data)) as { t: string; text?: string }));
    ws.send(JSON.stringify({ t: "hello", sampleRate: 16_000, channels: 1, format: "pcm16", language: "de-DE" }));
    await readyFrames;
    ws.send(JSON.stringify({ t: "app", app: "chrome|New Message - Gmail" }));
    ws.send(Buffer.alloc(16_000 * 2));
    ws.send(JSON.stringify({ t: "flush" }));
    for (let waited = 0; waited < 20_000 && !frames.some((frame) => frame.t === "final"); waited += 100) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    ws.close();
    expect(frames.some((frame) => frame.t === "final")).toBe(true);
    expect(frames.every((frame) => frame.t !== "error")).toBe(true);
  });
});
