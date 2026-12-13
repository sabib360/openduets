import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { scanReleaseTree, scanText } from "./release-artifacts.ts";

describe("release artifact gate", () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "omb-release-"));
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it("passes a normal packaged tree", () => {
    mkdirSync(join(root, "server"), { recursive: true });
    mkdirSync(join(root, "licenses"), { recursive: true });
    writeFileSync(join(root, "server", "index.js"), "export const ready = true;\n");
    writeFileSync(join(root, "licenses", "NOTICE.txt"), "Third-party licenses\n");
    writeFileSync(join(root, "package.json"), '{"name":"openduet"}\n');
    expect(scanReleaseTree(root)).toEqual([]);
  });

  it("refuses dotenv files, private keys and source maps", () => {
    writeFileSync(join(root, ".env.local"), "OPENROUTER_API_KEY=sk-or-v1-abcdefghijklmnop\n");
    writeFileSync(join(root, "deploy.pem"), "not even a key yet\n");
    writeFileSync(join(root, "server.js.map"), "{}");
    const kinds = scanReleaseTree(root).map((issue) => issue.kind);
    expect(kinds).toContain("secret-file");
    expect(kinds).toContain("source-map");
  });

  it("refuses secrets embedded in shipped JavaScript", () => {
    writeFileSync(join(root, "server.js"), "const key = 'sk-or-v1-abcdefghijklmnopqrstuvwx';\n");
    expect(scanReleaseTree(root)).toEqual([{ kind: "secret-content", path: "server.js", detail: "an OpenRouter key" }]);
  });

  it("refuses fixtures and test files", () => {
    mkdirSync(join(root, "server", "fixtures"), { recursive: true });
    writeFileSync(join(root, "server", "fixtures", "chat.json"), "{}");
    writeFileSync(join(root, "server", "turn.test.js"), "test('x', () => {});\n");
    expect(scanReleaseTree(root).map((issue) => issue.kind)).toEqual(["fixture", "fixture"]);
  });

  it("scans text with the same patterns", () => {
    expect(scanText("-----BEGIN OPENSSH PRIVATE KEY-----\nabc", "k.txt").map((issue) => issue.kind)).toEqual(["private-key"]);
    expect(scanText("OMB_ACCESS_PASS_SECRET=01234567890123456789012345678901", "c.txt")).toHaveLength(1);
    expect(scanText("safe text", "s.txt")).toEqual([]);
  });
});
