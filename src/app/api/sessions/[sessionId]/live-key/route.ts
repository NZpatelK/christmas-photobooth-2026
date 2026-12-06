import { getLiveKey } from "@/services/session-service";
import { respond } from "../../../_respond";

/**
 * The two participants' shared key for end-to-end encrypting live-shoot
 * signalling. POST (not GET) so it's never cached and always needs the token.
 */
export async function POST(req: Request, ctx: RouteContext<"/api/sessions/[sessionId]/live-key">) {
  const { sessionId } = await ctx.params;
  return respond(req, () => getLiveKey(sessionId, req.headers.get("x-booth-token")));
}
