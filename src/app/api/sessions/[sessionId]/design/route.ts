import { saveDesign } from "@/services/session-service";
import { readJson, respond } from "../../../_respond";

export async function PUT(req: Request, ctx: RouteContext<"/api/sessions/[sessionId]/design">) {
  const { sessionId } = await ctx.params;
  return respond(req, async () => {
    const body = await readJson(req);
    await saveDesign(sessionId, req.headers.get("x-booth-token"), body.design);
    return { ok: true };
  });
}
