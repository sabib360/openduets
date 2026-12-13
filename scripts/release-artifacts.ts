// Refuse to publish a build tree that carries a secret, a private key, a source
// map or test fixtures. Run it on the unpacked artifact, not on the source
// checkout: this is the last gate before an installer reaches a user.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

export type ReleaseIssueKind = "secret-file" | "source-map" | "fixture" | "secret-content" | "private-key";

export interface ReleaseIssue {
  kind: ReleaseIssueKind;
  path: string;
  detail: string;
}

const SECRET_FILE = /^(\.env(\..*)?|id_(rsa|dsa|ecdsa|ed25519)|.*\.(pem|key|p12|pfx|keystore|jks|ppk))$/i;
const SECRET_CONTENT: Array<{ pattern: RegExp; detail: string }> = [
  { pattern: /-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/, detail: "a private key block" },
  { pattern: /\bsk-or-v1-[A-Za-z0-9]{16,}\b/, detail: "an OpenRouter key" },
  { pattern: /\bsk-[A-Za-z0-9]{32,}\b/, detail: "an OpenAI-style key" },
  { pattern: /\bgh[pousr]_[A-Za-z0-9]{30,}\b/, detail: "a GitHub token" },
  { pattern: /\bAKIA[0-9A-Z]{16}\b/, detail: "an AWS access key id" },
  { pattern: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/, detail: "a Slack token" },
  { pattern: /^(?:OPENROUTER_API_KEY|OPENAI_API_KEY|ANTHROPIC_API_KEY|OMB_ACCESS_PASS_SECRET|OMB_SUBSCRIPTION_TOKEN)=\S+/m, detail: "a credential assignment" },
];
const TEXT_EXT = new Set(["", ".js", ".mjs", ".cjs", ".json", ".txt", ".md", ".yml", ".yaml", ".html", ".css", ".map", ".ts", ".tsx", ".sh", ".ps1"]);
const FIXTURE_PATH = /(^|[\\/])(fixtures?|__fixtures__|testdata)([\\/]|$)/i;
const TEST_FILE = /\.(test|spec|bench)\.[cm]?[jt]sx?$/i;
const MAX_SCANNED_BYTES = 8 * 1024 * 1024;

export interface ScanOptions {
  /** Files larger than this are skipped; an installer payload is not text. */
  maxBytes?: number;
}

export function scanText(text: string, path: string): ReleaseIssue[] {
  return SECRET_CONTENT.flatMap(({ pattern, detail }) => pattern.test(text)
    ? [{ kind: (detail === "a private key block" ? "private-key" : "secret-content") as ReleaseIssueKind, path, detail }]
    : []);
}

export function scanReleaseTree(root: string, options: ScanOptions = {}): ReleaseIssue[] {
  const issues: ReleaseIssue[] = [];
  const maxBytes = options.maxBytes ?? MAX_SCANNED_BYTES;
  const walk = (directory: string): void => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const full = join(directory, entry.name);
      const shown = relative(root, full) || entry.name;
      if (entry.isDirectory()) {
        if (entry.name === "node_modules") continue;
        walk(full);
        continue;
      }
      if (!entry.isFile()) continue;
      if (SECRET_FILE.test(entry.name)) {
        issues.push({ kind: "secret-file", path: shown, detail: "a credential-shaped file name" });
        continue;
      }
      if (TEST_FILE.test(entry.name) || FIXTURE_PATH.test(shown)) {
        issues.push({ kind: "fixture", path: shown, detail: "a test or fixture file" });
        continue;
      }
      if (extname(entry.name).toLowerCase() === ".map") {
        issues.push({ kind: "source-map", path: shown, detail: "a source map" });
        continue;
      }
      const extension = extname(entry.name).toLowerCase();
      if (!TEXT_EXT.has(extension)) continue;
      const size = statSync(full).size;
      if (size > maxBytes || size === 0) continue;
      issues.push(...scanText(readFileSync(full, "utf8"), shown));
    }
  };
  walk(root);
  return issues;
}

function main(): void {
  const { values } = parseArgs({ options: {
    dir: { type: "string", default: "release" },
    maxBytes: { type: "string" },
  } });
  const root = values.dir!;
  let issues: ReleaseIssue[];
  try {
    if (!statSync(root).isDirectory()) throw new Error("not a directory");
    issues = scanReleaseTree(root, values.maxBytes ? { maxBytes: Number(values.maxBytes) } : {});
  } catch (error) {
    console.error(`release-artifacts: cannot scan ${root}: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(2);
  }
  if (issues.length === 0) {
    console.log(`release-artifacts: ${root} is clean (no secrets, private keys, source maps or fixtures).`);
    return;
  }
  for (const issue of issues) console.error(`release-artifacts: ${issue.kind}: ${issue.path} — ${issue.detail}`);
  console.error(`release-artifacts: ${issues.length} problem(s); refusing to publish ${root}.`);
  process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
