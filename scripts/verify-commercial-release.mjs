#!/usr/bin/env node
// Verify a commercial release tree (default: ./release) contains zero .env
// files, zero raw API keys (OPENROUTER_API_KEY / sk-or-v1-), zero Ed25519
// private JWKs, zero source maps (.map), and zero test/fixture leaks.

import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";
import { pathToFileURL } from "node:url";

const SECRET_FILE = /^(\.env(\..*)?|id_(rsa|dsa|ecdsa|ed25519)|.*\.(pem|key|p12|pfx|keystore|jks|ppk)|sub-signing-key\.json)$/i;
const TEST_FILE = /\.(test|spec|bench)\.[cm]?[jt]sx?$/i;
const FIXTURE_PATH = /(^|[\\/])(fixtures?|__fixtures__|testdata)([\\/]|$)/i;
const TEXT_EXT = new Set([
  "", ".js", ".mjs", ".cjs", ".json", ".txt", ".md", ".yml", ".yaml",
  ".html", ".css", ".map", ".ts", ".tsx", ".sh", ".ps1",
]);
const MAX_SCANNED_BYTES = 8 * 1024 * 1024;

const SECRET_PATTERNS = [
  { pattern: /-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/, detail: "private key block" },
  { pattern: /"kty"\s*:\s*"OKP"[\s\S]{0,200}"d"\s*:\s*"[A-Za-z0-9_-]{20,}"/, detail: "Ed25519 private JWK" },
  { pattern: /\bsk-or-v1-[A-Za-z0-9]{16,}\b/, detail: "OpenRouter API key" },
  { pattern: /\bsk-[A-Za-z0-9]{32,}\b/, detail: "OpenAI-style API key" },
  { pattern: /\bgh[pousr]_[A-Za-z0-9]{30,}\b/, detail: "GitHub token" },
  { pattern: /\bAKIA[0-9A-Z]{16}\b/, detail: "AWS access key id" },
  { pattern: /^(?:OPENROUTER_API_KEY|OMB_OPENROUTER_API_KEY|OPENAI_API_KEY|ANTHROPIC_API_KEY|OMB_ACCESS_PASS_SECRET|OMB_SUBSCRIPTION_TOKEN)=\S+/m, detail: "credential assignment" },
];

export function scanCommercialRelease(root) {
  const issues = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      const shown = relative(root, full) || entry.name;
      if (entry.isDirectory()) {
        if (entry.name === "node_modules") continue;
        walk(full);
        continue;
      }
      if (!entry.isFile()) continue;
      if (SECRET_FILE.test(entry.name)) {
        issues.push({ kind: "secret-file", path: shown, detail: "credential or signing-key file" });
        continue;
      }
      if (TEST_FILE.test(entry.name) || FIXTURE_PATH.test(shown)) {
        issues.push({ kind: "fixture", path: shown, detail: "test or fixture file" });
        continue;
      }
      if (extname(entry.name).toLowerCase() === ".map") {
        issues.push({ kind: "source-map", path: shown, detail: "source map" });
        continue;
      }
      const ext = extname(entry.name).toLowerCase();
      if (!TEXT_EXT.has(ext)) continue;
      const size = statSync(full).size;
      if (size === 0 || size > MAX_SCANNED_BYTES) continue;
      const text = readFileSync(full, "utf8");
      for (const { pattern, detail } of SECRET_PATTERNS) {
        if (pattern.test(text)) {
          issues.push({ kind: "secret-content", path: shown, detail });
        }
      }
    }
  };
  walk(root);
  return issues;
}

function main() {
  const args = process.argv.slice(2);
  let dir = "release";
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === "--dir" && args[i + 1]) {
      dir = args[i + 1];
      i += 1;
    }
  }
  let stat;
  try {
    stat = statSync(dir);
  } catch (err) {
    console.error(`verify:release: cannot access ${dir}: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(2);
  }
  if (!stat.isDirectory()) {
    console.error(`verify:release: ${dir} is not a directory`);
    process.exit(2);
  }
  const issues = scanCommercialRelease(dir);
  if (issues.length === 0) {
    console.log(`verify:release: ${dir} passed security audit (0 secrets, 0 private keys, 0 source maps, 0 test/fixture leaks).`);
    return;
  }
  for (const issue of issues) {
    console.error(`verify:release: [${issue.kind}] ${issue.path} — ${issue.detail}`);
  }
  console.error(`verify:release: ${issues.length} issue(s) found in ${dir}.`);
  process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
