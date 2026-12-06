import { joinSession } from "@/services/session-service";
import { readJson, respond } from "../../../_respond";

export async function POST(req: Request, ctx: RouteContext<"/api/sessions/[sessionId]/join">) {
  const { sessionId } = await ctx.params;
  return respond(req, async () => {
    const body = await readJson(req);
    return joinSession(sessionId, body.name);
  }, 201);
}
