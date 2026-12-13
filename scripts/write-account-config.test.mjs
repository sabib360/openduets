import { spawnSync } from "node:child_process";
import { copyFile, mkdir, mkdtemp, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const script = join(dirname(fileURLToPath(import.meta.url)), "write-account-config.mjs");

// The script derives the repo root from its own location, so a copy under a
// temporary root keeps its output (build/account.json) out of this checkout.
async function fixture() {
  const root = await mkdtemp(join(tmpdir(), "openduet-account-config-"));
  await mkdir(join(root, "scripts"), { recursive: true });
  await copyFile(script, join(root, "scripts", "write-account-config.mjs"));
  return root;
}

function run(root, env) {
  return spawnSync(process.execPath, [join(root, "scripts", "write-account-config.mjs")], {
    env: { SystemRoot: process.env.SystemRoot, PATH: process.env.PATH, ...env },
    encoding: "utf8",
  });
}

const URL = "https://demo.supabase.co";
const SERVICE_ROLE = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoic2VydmljZV9yb2xlIiwicmVmIjoiZGVtbyJ9.sig";

describe("write-account-config", () => {
  it("refuses to ship a secret or service_role key", async () => {
    for (const key of ["sb_secret_0123456789abcdef", SERVICE_ROLE]) {
      const root = await fixture();
      const result = run(root, { SUPABASE_URL: URL, SUPABASE_ANON_KEY: key });

      expect(result.status, key).toBe(1);
      expect(result.stderr).toMatch(/publishable/i);
      expect(existsSync(join(root, "build", "account.json"))).toBe(false);
    }
  });

  it("writes the public key and website origin for a packaged build", async () => {
    const root = await fixture();
    const result = run(root, {
      NEXT_PUBLIC_SUPABASE_URL: URL,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_0123456789abcdef",
      OPENDUETS_WEB_URL: "https://desk.example.com",
    });

    expect(result.status).toBe(0);
    expect(JSON.parse(await readFile(join(root, "build", "account.json"), "utf8"))).toEqual({
      supabaseUrl: URL,
      supabaseAnonKey: "sb_publishable_0123456789abcdef",
      webUrl: "https://desk.example.com",
    });
  });
});
