"use client";

import type { Identity, Role } from "@/types/booth";

/*
 * The participant's secret identity is stored on their own device only. It is
 * NOT used to sync anything between people — that happens through Supabase.
 *
 * Identities are stored per role, and each browser tab remembers which role it
 * is acting as (sessionStorage). That way two people can share one device —
 * or you can test both sides in two tabs — without overwriting each other.
 */
const key = (sessionId: string, role: Role) => `xmas-booth:identity:${sessionId}:${role}`;
const tabKey = (sessionId: string) => `xmas-booth:tab-role:${sessionId}`;

function read(sessionId: string, role: Role): Identity | null {
  try {
    const raw = localStorage.getItem(key(sessionId, role));
    if (!raw) return null;
    const v = JSON.parse(raw) as Identity;
    return v && v.sessionId === sessionId && v.role === role && v.token ? v : null;
  } catch {
    return null;
  }
}

export function loadIdentity(sessionId: string): Identity | null {
  let pinned: Role | null = null;
  try {
    pinned = sessionStorage.getItem(tabKey(sessionId)) as Role | null;
  } catch {}
  if (pinned === "host" || pinned === "guest") return read(sessionId, pinned);
  return read(sessionId, "host") ?? read(sessionId, "guest");
}

export function saveIdentity(identity: Identity) {
  try {
    localStorage.setItem(key(identity.sessionId, identity.role), JSON.stringify(identity));
    sessionStorage.setItem(tabKey(identity.sessionId), identity.role);
  } catch {
    /* storage full or disabled — the session still works for this tab */
  }
}
