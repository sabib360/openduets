// Builds the optional `account.json` the packaged app reads for Supabase
// sign-in and website checkout. Values come from the build environment (or a
// local untracked .env.txt); this file never carries a private key.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function readEnvFile(file) {
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    return {};
  }
  const values = {};
  for (const line of text.split(/\r?\n/)) {
    const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/.exec(line);
    if (!match) continue;
    const value = match[2].replace(/^(['"])(.*)\1$/, "$2").trim();
    if (value) values[match[1]] = value;
  }
  return values;
}

const fileEnv = readEnvFile(join(root, ".env.txt"));
const env = { ...fileEnv, ...process.env };

const supabaseUrl = (env.NEXT_PUBLIC_SUPABASE_URL || env.SUPABASE_URL || "").trim();
const supabaseAnonKey = (env.NEXT_PUBLIC_SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_PUBLISHABLE_KEY || "").trim();
const webUrl = (env.OPENDUETS_WEB_URL || "").trim();

/** Nothing that ships may hold a key that bypasses row-level security: account.json is readable by every
 * person who installs the app. Mirrors isPrivilegedSupabaseKey in server/supabase.ts. */
function privilegedKey(key) {
  if (key.startsWith("sb_secret_")) return true;
  const payload = key.split(".")[1];
  if (!payload) return false;
  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")).role === "service_role";
  } catch {
    return false;
  }
}

if (privilegedKey(supabaseAnonKey)) {
  console.error("Refusing to write account.json: the Supabase key is a secret or service_role key. Use the publishable (anon) key.");
  process.exit(1);
}

const target = join(root, "build", "account.json");
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, `${JSON.stringify({ supabaseUrl, supabaseAnonKey, webUrl }, null, 2)}\n`, { mode: 0o600 });
console.log(`account.json written (${supabaseUrl ? "supabase configured" : "guest mode"})`);
