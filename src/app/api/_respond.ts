import "server-only";
import { NextResponse } from "next/server";
import { BoothError, FRIENDLY_ERRORS, STATUS_FOR_CODE, toBoothError, type BoothErrorCode } from "@/lib/errors";

/** Codes whose messages may come from the database or storage: never sent to the browser as-is. */
const INTERNAL: BoothErrorCode[] = ["network", "upload_failed", "unknown", "backend_unavailable"];

/**
 * Refuse state-changing requests sent from another website (CSRF). Browsers
 * always send Origin on cross-site POST/PUT/DELETE; same-site requests either
 * match our host or omit it.
 */
function assertSameOrigin(req: Request) {
  if (req.method === "GET" || req.method === "HEAD") return;
  const origin = req.headers.get("origin");
  if (!origin) return;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  let originHost = "";
  try {
    originHost = new URL(origin).host;
  } catch {}
  if (!host || originHost !== host) throw new BoothError("forbidden");
}

/** Wraps a route handler body, turning thrown BoothErrors into JSON responses. */
export async function respond<T>(req: Request, fn: () => Promise<T>, status = 200): Promise<NextResponse> {
  try {
    assertSameOrigin(req);
    const data = await fn();
    return NextResponse.json(data ?? { ok: true }, {
      status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    const e = err instanceof BoothError ? err : toBoothError(err);
    // log the real cause on the server; send only a friendly message
    if (!(err instanceof BoothError) || INTERNAL.includes(e.code)) console.error("[booth api]", e.code, err);
    const message = INTERNAL.includes(e.code) ? FRIENDLY_ERRORS[e.code].body : e.message;
    return NextResponse.json(
      { error: { code: e.code, message } },
      { status: STATUS_FOR_CODE[e.code], headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  if (Number(req.headers.get("content-length") ?? 0) > 32 * 1024) throw new BoothError("invalid");
  try {
    const body = await req.json();
    return body && typeof body === "object" ? body : {};
  } catch {
    throw new BoothError("invalid");
  }
}
