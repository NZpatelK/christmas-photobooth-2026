import { deleteSession, getSessionState } from "@/services/session-service";
import { respond } from "../../_respond";

export async function GET(req: Request, ctx: RouteContext<"/api/sessions/[sessionId]">) {
  const { sessionId } = await ctx.params;
  return respond(req, () => getSessionState(sessionId));
}

/** Either participant can delete the whole photoshoot: rows and every photo file. */
export async function DELETE(req: Request, ctx: RouteContext<"/api/sessions/[sessionId]">) {
  const { sessionId } = await ctx.params;
  return respond(req, async () => {
    await deleteSession(sessionId, req.headers.get("x-booth-token"));
    return { ok: true };
  });
}
