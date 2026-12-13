import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { preparePublicRepo } from "./prepare-public-repo.mjs";
import { scanCommercialRelease } from "./verify-commercial-release.mjs";

const dirs = [];

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe("Commercial release audit & public repo scaffolding", () => {
  it("flags .env, OpenRouter API keys, Ed25519 private JWKs, source maps, and test fixtures", () => {
    const dir = mkdtempSync(join(tmpdir(), "omb-rel-dirty-"));
    dirs.push(dir);
    writeFileSync(join(dir, ".env"), "OPENROUTER_API_KEY=sk-or-v1-secret\n");
    writeFileSync(join(dir, "bundle.js"), 'const k = "sk-or-v1-1234567890abcdef123456";');
    writeFileSync(join(dir, "bundle.js.map"), "{}");
    writeFileSync(join(dir, "sample.test.ts"), "expect(1).toBe(1);");
    writeFileSync(
      join(dir, "key.json"),
      JSON.stringify({ kty: "OKP", crv: "Ed25519", x: "abc", d: "1234567890123456789012345" }),
    );

    const issues = scanCommercialRelease(dir);
    expect(issues.length).toBeGreaterThanOrEqual(5);
  });

  it("passes cleanly on a sanitized public showcase tree", () => {
    const dir = mkdtempSync(join(tmpdir(), "omb-rel-clean-"));
    dirs.push(dir);
    mkdirSync(dir, { recursive: true });
    preparePublicRepo(dir);
    const issues = scanCommercialRelease(dir);
    expect(issues).toEqual([]);
  });
});
