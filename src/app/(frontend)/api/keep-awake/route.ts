import { timingSafeEqual } from "node:crypto";
import { Client } from "pg";

import { databasePoolOptions } from "@/lib/database/pool";

/**
 * Optional daily query so a Supabase free-plan project is not paused for
 * inactivity, which takes the CMS down until someone restores it by hand.
 *
 * Off by default. It runs only when CRON_SECRET is set in Vercel, which is also
 * what makes Vercel send that secret with the scheduled request in vercel.json.
 * Without it every request is answered 404. Not needed on a paid Supabase plan,
 * which does not pause.
 */
export const dynamic = "force-dynamic";

function secretMatches(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

const notFound = () => new Response("Not Found", { status: 404, headers: { "Cache-Control": "no-store" } });

export async function GET(request: Request) {
  const expected = process.env.CRON_SECRET;
  const connectionString = process.env.DATABASE_URL;
  if (!expected || !connectionString) return notFound();

  const provided = request.headers.get("authorization") ?? "";
  if (!secretMatches(provided, `Bearer ${expected}`)) return notFound();

  const client = new Client({ ...databasePoolOptions(connectionString), connectionTimeoutMillis: 8000 });
  try {
    await client.connect();
    await client.query("select 1");
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error ? String(error.code) : "unknown";
    console.error("keep-awake query failed", { code });
    return Response.json({ ok: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  } finally {
    await client.end().catch(() => {});
  }
}
