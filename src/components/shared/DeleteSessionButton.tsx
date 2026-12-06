"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { toBoothError, type BoothError } from "@/lib/errors";
import { getBoothClient } from "@/services/booth-client";
import type { Identity } from "@/types/booth";
import { InlineError } from "./Notices";

/**
 * Lets either participant permanently delete the photoshoot — every photo
 * file and database row — with a two-step confirmation.
 */
export function DeleteSessionButton({ identity, className = "" }: { identity: Identity; className?: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<BoothError | null>(null);

  const remove = async () => {
    setBusy(true);
    setError(null);
    try {
      const client = getBoothClient();
      await client.deleteSession(identity);
      client.notify(identity.sessionId);
      try {
        for (const role of ["host", "guest"]) localStorage.removeItem(`xmas-booth:identity:${identity.sessionId}:${role}`);
      } catch {}
      router.push("/");
    } catch (e) {
      setError(toBoothError(e));
      setBusy(false);
    }
  };

  return (
    <div className={`text-center text-sm ${className}`}>
      {confirming ? (
        <div className="mx-auto max-w-md rounded-2xl border border-cranberry-500/30 bg-cranberry-500/5 p-4">
          <p className="font-medium text-cranberry-700">Delete this photoshoot for both of you?</p>
          <p className="mt-1 text-ink-soft">
            All eight photos and the strip design are erased from our servers right away. This can&rsquo;t be undone —
            download your strip first if you want to keep it.
          </p>
          <div className="mt-3 flex justify-center gap-2">
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="h-9 rounded-full border border-pine-800/20 bg-white px-4 text-pine-900"
            >
              Keep it
            </button>
            <button
              type="button"
              onClick={remove}
              disabled={busy}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-cranberry-600 px-4 text-ivory disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              Delete forever
            </button>
          </div>
          <div className="mt-2">
            <InlineError error={error} />
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="inline-flex items-center gap-1.5 text-ink-soft underline-offset-4 hover:text-cranberry-600 hover:underline"
        >
          <Trash2 className="h-4 w-4" /> Delete our photos from the server
        </button>
      )}
    </div>
  );
}
