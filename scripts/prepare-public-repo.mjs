#!/usr/bin/env node
// Generates a clean minimal public GitHub showcase directory (default: dist-public-repo/)
// containing README.md, pricing overview, and non-sensitive placeholder files —
// never copying private server, billing, or agent source code.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const PUBLIC_README = `# OpenDuets

A local-first desktop AI team workspace with hybrid **Local / BYOK** execution and optional **Managed Cloud** passes.

## Highlights
- **Local / BYOK Free Forever:** Run Ollama, \`llama.cpp\`, LM Studio, or your own API keys at $0 subscription cost.
- **Managed Cloud Passes:** Instant access to DeepSeek V4.1 Flash, GLM-5.2, and Kimi K3 with real-time token/TPS metering and fair-use protection.
- **Offline Ed25519 Activation:** Tamper-proof signed activation keys with single-device binding and controlled transfer.

## Subscription Plans

| Plan | Window | Price (USD / BDT) | Fair-Use Cloud Budget |
|---|---|---|---|
| **6-Hour Day Pass** | 6 Hours / Day | **$0.99** (~৳120) | $0.30 |
| **24-Hour Continuous** | 24 Hours | **$2.49** (~৳300) | $0.75 |
| **30-Day Lite** | 30 Days (6h/day) | **$14.99** (~৳1,800) | $4.50 |
| **30-Day Pro** | 30 Days (24h/day) | **$34.99** (~৳4,200) | $11.00 |
| **Local / BYOK Mode** | Unlimited | **$0** (Free) | Unlimited local |

## Downloads
- **Windows / macOS / Linux:** Visit the [Releases](https://github.com/sabib360/openduets/releases) page for signed desktop installers.
`;

export function preparePublicRepo(outDir = "dist-public-repo") {
  mkdirSync(join(outDir, "docs"), { recursive: true });
  writeFileSync(join(outDir, "README.md"), PUBLIC_README, "utf8");
  writeFileSync(
    join(outDir, ".gitignore"),
    "node_modules/\n.env\n.env.*\n*.key\n*.pem\nrelease/\n",
    "utf8",
  );
  writeFileSync(
    join(outDir, "docs", "PRICING.md"),
    "# OpenDuets Pricing\n\nSee README.md for current USD & BDT plans and Local / BYOK free mode.\n",
    "utf8",
  );
  writeFileSync(
    join(outDir, "package.json"),
    JSON.stringify(
      {
        name: "openduet-public-showcase",
        private: true,
        description: "Public showcase & release distribution repository for OpenDuets.",
        homepage: "https://github.com/sabib360/openduets",
      },
      null,
      2,
    ) + "\n",
    "utf8",
  );
  return outDir;
}

function main() {
  const args = process.argv.slice(2);
  let outDir = "dist-public-repo";
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === "--out" && args[i + 1]) {
      outDir = args[i + 1];
      i += 1;
    }
  }
  const target = preparePublicRepo(outDir);
  console.log(`prepare-public-repo: wrote minimal public showcase to ${target}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
