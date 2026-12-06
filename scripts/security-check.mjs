#!/usr/bin/env node
/*
 * Security & privacy checks — run against a running dev/prod server:
 *
 *   npm run dev                      (in another terminal)
 *   npm run security:check           (defaults to http://localhost:3000)
 *   BASE_URL=http://localhost:3123 npm run security:check
 *
 * It behaves like an outsider: it only uses the public API and the PUBLIC
 * Supabase key, and checks that nothing leaks or can be changed without the
 * right participant token. It creates a few throwaway sessions and deletes
 * them at the end. Secrets are never printed.
 */
import { createClient } from "@supabase/supabase-js";

const BASE = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SB_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SB_SECRET = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!SB_URL || !SB_ANON) {
  console.error("Load .env.local first (e.g. `node --env-file=.env.local scripts/security-check.mjs`).");
  process.exit(2);
}

/** refused for lack of a valid participant token */
const denied = (r) => r.status === 401 || r.status === 403;

let pass = 0;
let fail = 0;
const results = [];
function check(name, ok, detail = "") {
  if (ok) pass++;
  else fail++;
  results.push(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  — ${detail}` : ""}`);
}

// a real 1×1 JPEG
const JPEG = Buffer.from(
  "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/yQALCAABAAEBAREA/8wABgAQEAX/2gAIAQEAAD8A0s8g/9k=",
  "base64",
);

async function api(path, { method = "GET", token, json, form, headers = {} } = {}) {
  const h = { ...headers };
  if (token) h["x-booth-token"] = token;
  let body;
  if (json !== undefined) {
    h["content-type"] = "application/json";
    body = JSON.stringify(json);
  } else if (form) body = form;
  const res = await fetch(BASE + path, { method, headers: h, body, redirect: "manual" });
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {}
  return { status: res.status, data, text, headers: res.headers };
}

function photoForm(slot, bytes = JPEG, type = "image/jpeg", name = "p.jpg") {
  const f = new FormData();
  f.set("slot", String(slot));
  f.set("photo", new Blob([bytes], { type }), name);
  return f;
}

const created = [];
async function newSession(mode = "turns") {
  const r = await api("/api/sessions", { method: "POST", json: { hostName: "Tester", mode, hostNote: "secret note" } });
  if (r.status === 201) created.push(r.data.sessionId);
  if (r.status !== 201) throw new Error(`could not create a session (${r.status}) — is the server running at ${BASE}?`);
  return r.data;
}

console.log(`Security checks against ${BASE}\n`);

/* ------------------------------------------------------------------ */
/* 1. API access control                                               */
/* ------------------------------------------------------------------ */
const host = await newSession("turns");
const other = await newSession("turns");
const sid = host.sessionId;

check("Session ids are long and random", /^[a-z0-9]{14,}$/.test(sid), `${sid.length} chars`);
check("Participant token is long", host.token.length >= 64);

let r = await api(`/api/sessions/zzzzzzzzzzzzzz`);
check("Unknown session → 404", r.status === 404);
r = await api(`/api/sessions/${encodeURIComponent("../../etc/passwd")}`);
check("Path-traversal session id rejected", r.status === 404 || r.status === 400, `status ${r.status}`);

r = await api(`/api/sessions/${sid}/photos`, { method: "POST", form: photoForm(0) });
check("Upload without token is refused", denied(r), `status ${r.status}`);
r = await api(`/api/sessions/${sid}/photos`, { method: "POST", token: "x".repeat(64), form: photoForm(0) });
check("Upload with a made-up token is refused", denied(r), `status ${r.status}`);
r = await api(`/api/sessions/${sid}/photos`, { method: "POST", token: other.token, form: photoForm(0) });
check("Token from ANOTHER session can't upload here is refused", denied(r), `status ${r.status}`);

for (const slot of ["7", "-1", "abc", "1.5"]) {
  r = await api(`/api/sessions/${sid}/photos`, { method: "POST", token: host.token, form: photoForm(slot) });
  check(`Slot "${slot}" rejected`, r.status === 400, `status ${r.status}`);
}

r = await api(`/api/sessions/${sid}/photos`, {
  method: "POST",
  token: host.token,
  form: photoForm(0, Buffer.from("<html><script>alert(1)</script></html>"), "image/jpeg"),
});
check("HTML disguised as a JPEG is rejected", r.status === 400, `status ${r.status}`);
r = await api(`/api/sessions/${sid}/photos`, {
  method: "POST",
  token: host.token,
  form: photoForm(0, Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'), "image/svg+xml", "x.svg"),
});
check("SVG (can carry scripts) is rejected", r.status === 400, `status ${r.status}`);
r = await api(`/api/sessions/${sid}/photos`, {
  method: "POST",
  token: host.token,
  form: photoForm(0, Buffer.concat([JPEG.subarray(0, 4), Buffer.alloc(6 * 1024 * 1024)]), "image/jpeg"),
});
check("Photo over 5 MB is rejected", r.status === 400 || r.status === 413, `status ${r.status}`);

r = await api(`/api/sessions/${sid}/join`, { method: "POST", json: { name: "Early" } });
check("Can't join a take-turns session before Person A finishes", r.status === 409, `status ${r.status}`);

for (let i = 0; i < 4; i++) {
  r = await api(`/api/sessions/${sid}/photos`, { method: "POST", token: host.token, form: photoForm(i) });
}
check("Real participant CAN upload a valid photo", r.status === 200, `status ${r.status}`);
r = await api(`/api/sessions/${sid}/complete`, { method: "POST" });
check("Completing without token is refused", denied(r), `status ${r.status}`);
await api(`/api/sessions/${sid}/complete`, { method: "POST", token: host.token });

r = await api(`/api/sessions/${sid}/join`, { method: "POST", json: { name: "Guest" } });
const guest = r.data;
check("Invited guest can join", (r.status === 200 || r.status === 201) && guest?.role === "guest", `status ${r.status}`);
const [j1, j2] = await Promise.all([
  api(`/api/sessions/${sid}/join`, { method: "POST", json: { name: "Intruder1" } }),
  api(`/api/sessions/${sid}/join`, { method: "POST", json: { name: "Intruder2" } }),
]);
check("Third person can't join a full booth (even racing)", j1.status === 409 && j2.status === 409, `${j1.status}/${j2.status}`);

r = await api(`/api/sessions/${sid}/design`, { method: "PUT", json: { design: { template: "classic" } } });
check("Design change without token is refused", denied(r), `status ${r.status}`);
r = await api(`/api/sessions/${sid}/design`, {
  method: "PUT",
  token: guest.token,
  json: { design: { template: "classic", message: "<img src=x onerror=alert(1)>".repeat(50), background: "red;}" } },
});
r = await api(`/api/sessions/${sid}`);
const design = r.data?.design;
check(
  "Design input is cleaned (length-capped, colours validated)",
  design && design.message.length <= 90 && design.background === null,
);

/* ------------------------------------------------------------------ */
/* 2. What the public session endpoint reveals                         */
/* ------------------------------------------------------------------ */
const body = r.text;
check("Session JSON contains no participant tokens or hashes", !/"token"|token_hash|"hash"/i.test(body));
check("Session JSON contains no storage paths except inside signed URLs", !/"storage_path"/.test(body));
const url = new URL(r.data.host.photos[0].url, BASE).toString();
check("Photos are served by the app, never as storage/CDN links", url.startsWith(BASE) && !/supabase/.test(body));
const photoRes = await fetch(url);
check("Photo loads for the participants", photoRes.status === 200 && photoRes.headers.get("content-type") === "image/jpeg");
check("Photo responses are private (no CDN or shared cache keeps a copy)", /private/.test(photoRes.headers.get("cache-control") ?? ""));
r = await api(`/api/sessions/${other.sessionId}/photos/host/0`);
check("Photo of a session with no such photo → 404", r.status === 404, `status ${r.status}`);
r = await api(`/api/sessions/${sid}/photos/admin/0`);
check("Unknown role in photo URL rejected", r.status === 404, `status ${r.status}`);

/* ------------------------------------------------------------------ */
/* 3. Cross-site requests, headers, error leakage                      */
/* ------------------------------------------------------------------ */
r = await api(`/api/sessions`, {
  method: "POST",
  json: { hostName: "csrf" },
  headers: { origin: "https://evil.example" },
});
if (r.status === 201) created.push(r.data.sessionId);
check("Writes from another website are refused (Origin check)", r.status === 403, `status ${r.status}`);
r = await api(`/api/sessions/${sid}`, { headers: { origin: "https://evil.example" } });
check("No CORS: other websites can't read session data", !r.headers.get("access-control-allow-origin"));

const page = await fetch(`${BASE}/booth/${sid}`);
const h = page.headers;
check("Pages can't be framed (clickjacking)", /frame-ancestors 'none'/.test(h.get("content-security-policy") ?? "") || h.get("x-frame-options") === "DENY");
check("Referrer-Policy keeps invite links private", /no-referrer|same-origin|strict-origin/.test(h.get("referrer-policy") ?? ""));
check("X-Content-Type-Options: nosniff", h.get("x-content-type-options") === "nosniff");
check("Camera/mic only for this site (Permissions-Policy)", /camera=\(self\)/.test(h.get("permissions-policy") ?? ""));

r = await api(`/api/sessions/${sid}/photos`, { method: "POST", token: host.token, form: "not-a-form" });
check("Errors don't leak internals", !/supabase|postgres|stack|at \w+ \(/i.test(r.text));

/* ------------------------------------------------------------------ */
/* 4. Direct database & storage access with the PUBLIC key            */
/* ------------------------------------------------------------------ */
const anon = createClient(SB_URL, SB_ANON, { auth: { persistSession: false } });
for (const t of ["sessions", "participants", "photos"]) {
  const { data, error } = await anon.from(t).select("*").limit(5);
  check(`Public key can't read "${t}"`, Boolean(error) || (data ?? []).length === 0, error ? "blocked" : `${data?.length} rows`);
}
{
  const { error } = await anon.from("sessions").insert({ id: "hackhackhack12", title: "x" });
  check("Public key can't insert sessions", Boolean(error));
  const { data } = await anon.from("sessions").update({ title: "pwned" }).eq("id", sid).select();
  check("Public key can't change sessions", (data ?? []).length === 0);
  const { data: del } = await anon.from("participants").delete().eq("session_id", sid).select();
  check("Public key can't delete participants", (del ?? []).length === 0);
}
{
  const { data: list } = await anon.storage.from("booth-photos").list(sid);
  check("Public key can't list photos in storage", (list ?? []).length === 0);
  const { data: dl } = await anon.storage.from("booth-photos").download(`${sid}/host/0.jpg`);
  check("Public key can't download a photo", !dl);
  const { error: upErr } = await anon.storage.from("booth-photos").upload(`${sid}/host/0.jpg`, JPEG, { upsert: true, contentType: "image/jpeg" });
  check("Public key can't overwrite a photo", Boolean(upErr));
}

/* ------------------------------------------------------------------ */
/* 5. Same-room mode, retention and the purge job                      */
/* ------------------------------------------------------------------ */
{
  const room = await newSession("together");
  r = await api(`/api/sessions/${room.sessionId}/join`, { method: "POST", json: { name: "Stranger" } });
  check("Nobody can join a same-room photoshoot via its link", r.status === 400, `status ${r.status}`);
  for (let i = 0; i < 4; i++) {
    await api(`/api/sessions/${room.sessionId}/photos`, { method: "POST", token: room.token, form: photoForm(i) });
  }
  await api(`/api/sessions/${room.sessionId}/complete`, { method: "POST", token: room.token });
  r = await api(`/api/sessions/${room.sessionId}`);
  const hours = (new Date(r.data?.expiresAt).getTime() - Date.now()) / 36e5;
  check("Same-room photoshoot is complete with one participant", r.data?.status === "ready", r.data?.status);
  check("Completed photoshoot is set to delete within 24 hours", Boolean(r.data?.completedAt) && hours > 0 && hours <= 24, `${hours.toFixed(1)} h`);
  const bad = await api(`/api/sessions`, { method: "POST", json: { hostName: "x", mode: "admin", posePack: "<script>" } });
  if (bad.data?.sessionId) created.push(bad.data.sessionId);
  const badState = bad.data?.sessionId ? (await api(`/api/sessions/${bad.data.sessionId}`)).data : null;
  check("Unknown mode / pose pack values fall back to safe defaults", badState?.mode === "turns" && badState?.posePack === "sweethearts");
}
r = await api(`/api/cron/purge`);
check("Purge job refuses callers without the secret", r.status === 401, `status ${r.status}`);
r = await api(`/api/cron/purge`, { headers: { authorization: "Bearer guess" } });
check("Purge job refuses a wrong secret", r.status === 401, `status ${r.status}`);

/* ------------------------------------------------------------------ */
/* 6. Clean up the throwaway sessions                                  */
/* ------------------------------------------------------------------ */
r = await api(`/api/sessions/${sid}`, { method: "DELETE" });
check("Deleting a session without token is refused", denied(r), `status ${r.status}`);
r = await api(`/api/sessions/${sid}`, { method: "DELETE", token: guest.token });
check("A participant can delete the session and all its photos", r.status === 200, `status ${r.status}`);
r = await api(`/api/sessions/${sid}`);
check("Deleted session is gone", r.status === 404, `status ${r.status}`);
const stillThere = await fetch(url);
check("Deleted photos can't be fetched any more (even with an old link)", stillThere.status === 404 || stillThere.status === 410, `status ${stillThere.status}`);

if (SB_SECRET) {
  const admin = createClient(SB_URL, SB_SECRET, { auth: { persistSession: false } });
  for (const id of created) {
    const { data: files } = await admin.storage.from("booth-photos").list(id, { limit: 100 });
    for (const dir of files ?? []) {
      const { data: inner } = await admin.storage.from("booth-photos").list(`${id}/${dir.name}`);
      await admin.storage.from("booth-photos").remove((inner ?? []).map((f) => `${id}/${dir.name}/${f.name}`));
    }
    await admin.from("sessions").delete().eq("id", id);
  }
}

console.log(results.join("\n"));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
