import { BoothError } from "@/lib/errors";
import { uploadPhoto } from "@/services/session-service";
import { respond } from "../../../_respond";

export async function POST(req: Request, ctx: RouteContext<"/api/sessions/[sessionId]/photos">) {
  const { sessionId } = await ctx.params;
  return respond(req, async () => {
    // refuse oversized bodies before reading them (5 MB photo + form overhead)
    if (Number(req.headers.get("content-length") ?? 0) > 5.5 * 1024 * 1024) {
      throw new BoothError("invalid", "Photos must be under 5 MB.");
    }
    const form = await req.formData().catch(() => {
      throw new BoothError("invalid");
    });
    const file = form.get("photo");
    if (!(file instanceof File)) throw new BoothError("invalid");
    await uploadPhoto(sessionId, req.headers.get("x-booth-token"), Number(form.get("slot")), file);
    return { ok: true };
  });
}
