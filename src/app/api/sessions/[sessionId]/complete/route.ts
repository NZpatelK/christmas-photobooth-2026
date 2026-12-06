import { completeHalf } from "@/services/session-service";
import { respond } from "../../../_respond";

export async function POST(req: Request, ctx: RouteContext<"/api/sessions/[sessionId]/complete">) {
  const { sessionId } = await ctx.params;
  return respond(req, async () => {
    await completeHalf(sessionId, req.headers.get("x-booth-token"));
    return { ok: true };
  });
}
