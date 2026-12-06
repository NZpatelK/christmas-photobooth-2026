import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { isClosed } from "@/lib/season";
import { purgeExpired, wipeEverything } from "@/services/session-service";

/**
 * Deletes expired photoshoots (photos + rows). Call it hourly from a
 * scheduler — vercel.json does this on Vercel — so "deleted 24 hours after
 * completion" holds even when nobody visits the site. Once the booth has
 * closed (midnight, 31 December) it wipes everything instead — every photo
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
  return NextResponse.json({ deleted }, { headers: { "Cache-Control": "no-store" } });
}
