import { NextResponse } from "next/server";
import { BoothError, STATUS_FOR_CODE, toBoothError } from "@/lib/errors";
import { readPhoto } from "@/services/session-service";

/**
 * Streams one photo from the private bucket. `private` keeps it out of shared
 * caches and CDNs, so once a photoshoot is deleted its photos stop loading
 * everywhere at once.
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/sessions/[sessionId]/photos/[role]/[slot]">) {
  const { sessionId, role, slot } = await ctx.params;
  try {
    const { body, type } = await readPhoto(sessionId, role, slot);
    return new NextResponse(body, {
      headers: {
        "Content-Type": type,
        "Cache-Control": "private, max-age=21600",
        "Content-Disposition": "inline",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    const e = err instanceof BoothError ? err : toBoothError(err);
    return new NextResponse(null, { status: STATUS_FOR_CODE[e.code], headers: { "Cache-Control": "no-store" } });
  }
}
