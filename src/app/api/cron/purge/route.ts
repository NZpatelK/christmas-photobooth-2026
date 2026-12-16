import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { isClosed } from "@/lib/season";
import { purgeExpired, removeOrphanFiles, wipeEverything } from "@/services/session-service";

/**
 * Deletes expired photoshoots (photos + rows) and any photo files left behind
 * by the hourly row clean-up inside Supabase (migration 004). vercel.json runs
 * it once a day, which the Vercel Hobby plan allows. Once the booth has
 * closed (midnight, 17 December) it wipes everything instead — every photo
 * file and every row. vercel.json also schedules it for that exact minute.
 *
 * Requires `Authorization: Bearer <CRON_SECRET>`; disabled if unset.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const given = req.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const ok =
    Boolean(secret) &&
    given.length === expected.length &&
    timingSafeEqual(Buffer.from(given), Buffer.from(expected));
  if (!ok) return NextResponse.json({ error: { code: "unauthorized" } }, { status: 401 });

  if (isClosed()) {
    const wiped = await wipeEverything();
    return NextResponse.json({ closed: true, wiped }, { headers: { "Cache-Control": "no-store" } });
  }

  let deleted = 0;
  for (let round = 0; round < 20; round++) {
    const n = await purgeExpired(50);
    deleted += n;
    if (n < 50) break;
  }
  const orphanFiles = await removeOrphanFiles();
  return NextResponse.json({ deleted, orphanFiles }, { headers: { "Cache-Control": "no-store" } });
}
