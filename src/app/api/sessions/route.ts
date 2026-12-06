import type { CreateSessionInput } from "@/types/booth";
import { createSession } from "@/services/session-service";
import { readJson, respond } from "../_respond";

export async function POST(req: Request) {
  return respond(req, async () => {
    const body = await readJson(req);
    return createSession({
      hostName: body.hostName as string,
      title: body.title as string | undefined,
      hostNote: body.hostNote as string | undefined,
      mode: body.mode === "live" || body.mode === "together" ? body.mode : "turns",
      posePack: body.posePack as CreateSessionInput["posePack"],
    });
  }, 201);
}
