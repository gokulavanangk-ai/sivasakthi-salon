import "server-only";
import { randomBytes, timingSafeEqual, createHash } from "node:crypto";
import { cookies } from "next/headers";
import { database } from "./db";
import { ApiError } from "./api-error";
const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export async function isAdmin() {
  const token = (await cookies()).get("salon_admin")?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return false;
  const result = await database().query(
    "SELECT 1 FROM salon_sessions WHERE token_hash = $1 AND expires_at > now()",
    [hash(token)],
  );
  return result.rowCount === 1;
}
export function sameOrigin(request: Request) {
  return (
    request.headers.get("origin") ===
    (process.env.APP_ORIGIN || new URL(request.url).origin)
  );
}
export async function requireAdmin(request: Request) {
  if (!sameOrigin(request))
    throw new ApiError(403, "This request is not allowed from another site.");
  if (!(await isAdmin()))
    throw new ApiError(401, "Please sign in again before changing images.");
}
export async function login(email: string, password: string) {
  if (!process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD.length < 16)
    throw new Error("SETUP_REQUIRED");
  const db = database();
  const limit = await db.query(
    `INSERT INTO salon_rate_limits (key, attempts, expires_at) VALUES ('admin-login', 1, now() + interval '15 minutes') ON CONFLICT (key) DO UPDATE SET attempts = CASE WHEN salon_rate_limits.expires_at < now() THEN 1 ELSE salon_rate_limits.attempts + 1 END, expires_at = CASE WHEN salon_rate_limits.expires_at < now() THEN now() + interval '15 minutes' ELSE salon_rate_limits.expires_at END RETURNING attempts`,
  );
  if (limit.rows[0].attempts > 20)
    throw new ApiError(
      429,
      "Too many sign-in attempts. Please wait 15 minutes.",
    );
  const expected = Buffer.from(process.env.ADMIN_PASSWORD);
  const received = Buffer.from(password);
  if (
    email.trim().toLowerCase() !== "sivasakthisalon@gmail.com" ||
    received.length !== expected.length ||
    !timingSafeEqual(received, expected)
  )
    return false;
  const token = randomBytes(32).toString("hex");
  await db.query("DELETE FROM salon_sessions WHERE expires_at < now()");
  await db.query(
    "INSERT INTO salon_sessions (token_hash, expires_at) VALUES ($1, now() + interval '8 hours')",
    [hash(token)],
  );
  (await cookies()).set("salon_admin", token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 28800,
  });
  return true;
}
export async function logout() {
  const jar = await cookies();
  const token = jar.get("salon_admin")?.value;
  if (token)
    await database().query("DELETE FROM salon_sessions WHERE token_hash = $1", [
      hash(token),
    ]);
  jar.delete("salon_admin");
}
