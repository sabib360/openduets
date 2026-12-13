// Mints a signed access-pass code. Run it on the operator's machine, never on a
// user's: the same secret may also be the storefront's signing key.
import { randomUUID } from "node:crypto";
import { parseArgs } from "node:util";

import { ACCESS_PASS_KINDS, type AccessPassKind } from "../shared/access-pass.ts";
import { ACCESS_PASS_SECRET_ENV, accessPassSecret, signAccessPassToken } from "../server/access-pass.ts";

const { values } = parseArgs({ options: {
  kind: { type: "string", default: "6h" },
  days: { type: "string", default: "7" },
  hours: { type: "string" },
  subject: { type: "string" },
  now: { type: "string" },
} });

const kind = values.kind as AccessPassKind;
if (!ACCESS_PASS_KINDS.includes(kind)) {
  console.error(`--kind must be one of ${ACCESS_PASS_KINDS.join(", ")}`);
  process.exit(2);
}
const secret = accessPassSecret();
if (!secret) {
  console.error(`${ACCESS_PASS_SECRET_ENV} must be set to at least 32 characters.`);
  process.exit(2);
}
const days = Number(values.days);
if (!Number.isFinite(days) || days <= 0 || days > 365) {
  console.error("--days must be between 1 and 365");
  process.exit(2);
}
const now = values.now ? Number(values.now) : Date.now();
if (!Number.isFinite(now)) {
  console.error("--now must be epoch milliseconds");
  process.exit(2);
}
const hours = values.hours === undefined ? undefined : Number(values.hours);
if (hours !== undefined && (!Number.isFinite(hours) || hours < 1 || hours > 24)) {
  console.error("--hours must be between 1 and 24");
  process.exit(2);
}

console.log(signAccessPassToken({
  v: 1,
  kind,
  iat: now,
  exp: now + days * 24 * 60 * 60_000,
  jti: randomUUID(),
  ...(values.subject ? { sub: values.subject } : {}),
  ...(kind === "30d" && hours !== undefined ? { dailyHours: hours } : {}),
}, secret));
