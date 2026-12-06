"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BoothError, toBoothError } from "@/lib/errors";
import { getBoothClient } from "@/services/booth-client";
import type { ParticipantView, SessionState } from "@/types/booth";

const POLL_MS = 8000; // safety net if a realtime ping is missed

/** Keep the previous signed URL when a photo hasn't changed, so images don't flicker. */
function mergeUrls(prev: ParticipantView | null, next: ParticipantView | null): ParticipantView | null {
  if (!prev || !next) return next;
  return {
    ...next,
    photos: next.photos.map((p, i) => {
      const old = prev.photos[i];
      return p && old && old.key === p.key ? old : p;
    }),
  };
}

export function useBoothSession(sessionId: string) {
  const client = getBoothClient();
  const [state, setState] = useState<SessionState | null>(null);
  const [error, setError] = useState<BoothError | null>(null);
  const [online, setOnline] = useState(true);
  const inFlight = useRef(false);
  /** a refresh was requested while one was running: run once more afterwards, so a stale read never wins */
  const again = useRef(false);

  const refresh = useCallback(async (): Promise<void> => {
    if (inFlight.current) {
      again.current = true;
      return;
    }
    inFlight.current = true;
    try {
      do {
        again.current = false;
        try {
          const next = await client.getSession(sessionId);
          setState((prev) =>
            prev ? { ...next, host: mergeUrls(prev.host, next.host), guest: mergeUrls(prev.guest, next.guest) } : next,
          );
          setError(null);
        } catch (e) {
          // transient network errors keep showing the last good state
          setError(toBoothError(e));
        }
      } while (again.current);
    } finally {
      inFlight.current = false;
    }
  }, [client, sessionId]);

  useEffect(() => {
    // initial fetch, then realtime pings + polling safety net
    void refresh();
    const unsub = client.subscribe(sessionId, () => void refresh());
    const poll = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, POLL_MS);
    const onVisible = () => document.visibilityState === "visible" && void refresh();
    const onOnline = () => {
      setOnline(true);
      void refresh();
    };
    const onOffline = () => setOnline(false);
    // sync with the browser's current connection state
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOnline(navigator.onLine);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      unsub();
      window.clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [client, sessionId, refresh]);

  const notify = useCallback(() => client.notify(sessionId), [client, sessionId]);

  return { state, error, online, refresh, notify, client };
}
