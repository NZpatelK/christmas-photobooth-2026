<div align="center">

<img src="docs/images/launch.jpg" alt="Santa's Photobooth is live" width="380" />

# 🎅 Santa Photobooth

### 📸 Christmas photo strips for people who are miles apart 🎄

![Next.js](https://img.shields.io/badge/Next.js_16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232a?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?logo=supabase&logoColor=white)
![WebRTC](https://img.shields.io/badge/WebRTC-333333?logo=webrtc&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?logo=vercel&logoColor=white)

🔗 **[christmas-photobooth-2026.vercel.app](https://christmas-photobooth-2026.vercel.app/)**
<br />
<sub>🌙 A seasonal pop-up: it ran from 14 to 17 December 2026 and has now closed, with every photo wiped as promised.</sub>

</div>

---

## 👋 About the project

Christmas is when distance hurts most: partners in different countries, family
on the other side of the world, friends who moved away. **Santa Photobooth**
lets two people take a festive photo strip *together*, wherever they are, right
in the browser. There's nothing to install and no account to make.

I designed, built, launched and ran it on my own as a side project, from the
first idea to the promo videos and the launch posts. 🛠️

### ✨ What it does

- 📹 **Live together:** see each other on camera side by side, then pose on one
  shared 3-2-1 countdown. Both cameras fire at the same moment.
- 💌 **Take turns:** take your four photos now, send a link, and the other person
  adds theirs later, with your matching photo shown beside their live camera.
- 👨‍👩‍👧 **Same room:** everyone squeezes in on one device.
- 💞 **Pose packs:** ideas for each shot (half-hearts, leaning in, a kiss blown
  across), with a guide line where the two photos meet.
- 🎨 **Design studio:** both people pick a template, colours and decorations,
  and the design syncs live between their screens.
- 🖨️ **Santa's printer:** an animated printer prints the finished strip, ready to
  download at print quality.
- 🔒 **Private by default:** no accounts, no ads, no trackers. Photos are deleted
  24 hours after you finish.

### 🖼️ A look inside

<table>
  <tr>
    <td align="center"><img src="docs/images/booth.jpg" alt="The booth on the home page" width="280" /><br /><sub>🏠 The booth on the home page</sub></td>
    <td align="center"><img src="docs/images/live-countdown.jpg" alt="Live shared countdown" width="280" /><br /><sub>⏱️ Live shared countdown</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/images/santa-printer.jpg" alt="Santa's printer" width="240" /><br /><sub>🖨️ Santa's printer</sub></td>
    <td align="center"><img src="docs/images/photo-strip.jpg" alt="A finished photo strip" width="150" /><br /><sub>🎞️ A finished photo strip</sub></td>
  </tr>
</table>

<sub>The people in these pictures are drawn illustrations, used for demo recordings.</sub>

## 🧠 Technical highlights

- ⚡ **Real-time across two devices.** Video goes peer-to-peer over **WebRTC**.
  The connection setup, countdown and pose controls travel over **Supabase
  Realtime**, end-to-end encrypted with **AES-GCM**. Either person can start the
  countdown, and the first one wins, so both screens stay in step. Each device
  captures its *own* camera at full quality, not a blurry video-call frame. If
  video can't connect on a strict network, the shared countdown still works, and
  if Realtime is down the app falls back to polling.
- 🎞️ **Canvas photo compositor.** The strip is drawn on a `<canvas>`, not
  screenshotted. One renderer draws the live preview and the print-size
  download (1920×3705 px), across 6 templates.
- 🔐 **Security first.** Row Level Security blocks all direct database access.
  The service-role key stays on the server only. Access tokens are stored as
  SHA-256 hashes. Uploads are checked by their real file bytes, and booth photos
  are re-encoded, which strips EXIF and GPS data. Strict security headers are
  set. A script of **48 automated checks** attacks the running app like an
  outsider would.
- 🗑️ **Data that really disappears.** Photos are deleted 24 hours after a
  photoshoot ends. At closing, everything is wiped by three separate mechanisms
  (a Vercel cron job, a wipe on the next visit, and a `pg_cron` job inside
  Postgres), so the promise holds even if one of them fails.
- 🎵 **No audio files.** Every sound, from the countdown beeps to the shutter,
  bells, printer whirr and a music-box waltz, is synthesised live with the
  Web Audio API.
- 💬 **Friendly errors.** Clear, festive messages for a blocked or missing
  camera, expired links, a booth that's already full, failed uploads (with retry
  per photo) and going offline.
- 🧩 **Modern stack.** Next.js 16 App Router, React 19 with the React Compiler,
  TypeScript, Tailwind CSS 4 and Framer Motion.

## 🚀 From idea to launch

| | Stage | What I did |
|---|---|---|
| 🛠️ | **Build** | Designed and built the full app: UI, API, database, real-time video and security |
| 👀 | **Tease** | Posted a 20-second "coming soon" sneak-peek video and a 7-slide "unwrap the surprise" carousel |
| 🎬 | **Promote** | Made a 50-second promo video from real recordings of the app, in 9:16 and 16:9, built with Remotion and Playwright |
| 🎉 | **Launch** | Went live on **Monday 14 December 2026**, with launch posts on Instagram and LinkedIn |
| 💬 | **Listen** | Asked users for feedback in comments and DMs |
| 🌙 | **Close** | Closed early on **17 December**, with an apology on the site and all data wiped as promised |

## 🧰 Tech stack

| Area | Tools |
|---|---|
| 🖥️ Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Framer Motion, Lucide |
| ⚙️ Backend | Next.js route handlers, Supabase (Postgres, Storage, Realtime) |
| 📡 Real-time | WebRTC (peer-to-peer video), Realtime Broadcast, Web Crypto (AES-GCM) |
| 🎨 Media | Canvas 2D compositor, Web Audio API |
| ☁️ Hosting | Vercel (with cron jobs), Supabase `pg_cron` |
| 🎬 Marketing | Remotion, Playwright, ffmpeg |

## 👤 About me

Hi, I'm **Karan Patel**, a developer from New Zealand 🇳🇿. I like building
things that bring people closer together and that feel good to use. Thanks for
taking a look! 🙌

© 2026 Karan Patel NZ. All rights reserved. See [LICENSE](LICENSE).

---

# 🧑‍💻 Developer guide

Everything below is for running and maintaining the project.

## 🚀 Quick start

```bash
npm install
cp .env.local.example .env.local   # then fill in your Supabase keys (see below)
npm run dev                        # http://localhost:3000
```

Without Supabase keys the app runs in **demo mode**: the whole journey works,
but only inside one browser (open the invitation link in a second tab). A banner
says so on every page. **Cross-device sessions need Supabase.**

## 🗄️ Connecting Supabase (required for two devices)

1. Create a project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, run [`supabase/schema.sql`](supabase/schema.sql). It creates
   the `sessions`, `participants` and `photos` tables (with RLS on), and a
   private `booth-photos` storage bucket.
3. In **Project Settings → API**, copy into `.env.local`:
   | variable | where | exposed to browser? |
   |---|---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL | yes |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `anon` public key | yes (only used for Realtime pings) |
   | `SUPABASE_SERVICE_ROLE_KEY` | `service_role` secret | **never** — server only |
4. **Realtime:** the app uses *Broadcast* on public channels named
   `booth:<sessionId>`. These work by default. If you've enabled
   "Allow only private channels" in Realtime settings, turn it off (or add an
   RLS policy on `realtime.messages`). If Realtime is unavailable, the app
   still syncs via an 8-second polling fallback.
5. Restart `npm run dev`.

**Existing project?** Run
[`supabase/migrations/002_same_room_pose_packs_retention.sql`](supabase/migrations/002_same_room_pose_packs_retention.sql)
in the SQL Editor (or the whole `schema.sql` again — both are safe to re-run
and keep your data).

### 📱 Testing on two devices

Browsers only allow cameras on `https://` or `localhost`. To use a phone on your
local network, either:

- run `npx next dev --experimental-https` and open `https://<your-LAN-IP>:3000`
  on the phone (accept the self-signed certificate), or
- deploy (e.g. Vercel — add the three env vars in the project settings).

If the camera isn't available, every pose offers **Upload instead**.

---

## 🗑️ Data lifetime and the 17 December closing

| What | When it's deleted (photos **and** data) |
|---|---|
| A finished photoshoot | **24 hours after it's complete** |
| An unfinished photoshoot | 7 days after it was started |
| Everything | **Midnight on 17 December** — the booth closes for good |

People are reminded on every page (a banner with the closing time in their own
time zone), on the create form, and next to the Print and Download buttons
with the exact deletion time. Either participant can also delete everything
immediately.

After the closing moment the whole site shows a "the photobooth has closed"
page, and the API refuses every request (410 Gone), so nothing can be viewed
even before the files are physically removed.

- **Closing time:** `NEXT_PUBLIC_BOOTH_CLOSES_AT` (default
  `2026-12-18T00:00:00+13:00`, i.e. midnight New Zealand time at the end of
  17 December; brought forward from 31 December). Change it for another time zone.
- **Physical deletion (works on the Vercel Hobby plan):**
  - Every hour, inside Supabase, `supabase/migrations/004_hourly_expiry_cleanup.sql`
    deletes expired photoshoots. **Run that file once in the SQL Editor.**
  - Once a day (12:00 UTC), `vercel.json` calls `GET /api/cron/purge`, which
    removes expired photoshoots and any photo files whose photoshoot is
    already gone. It needs `Authorization: Bearer $CRON_SECRET` — set
    `CRON_SECRET` in your Vercel project (Vercel sends it automatically).
  - Visits to the site also clean up expired photoshoots as they go.

  Expired data is unreachable through the app the moment it expires.
- **Closing wipe (automatic):** at the closing moment everything is wiped —
  every photo file and every row, whatever its expiry — three ways, so it
  happens even if one of them fails:
  1. `vercel.json` calls `/api/cron/purge` at 11:01 UTC on 17 Dec (= 00:01
     NZ time on 18 Dec). Once the booth is closed that route runs the full
     wipe (`wipeEverything()` in `session-service.ts`). On Hobby, Vercel may
     run it any time within that hour.
  2. Any visit to the API after closing also starts the wipe.
  3. Inside Supabase, `supabase/migrations/003_closing_wipe.sql` schedules a
     `pg_cron` job at the same minute that deletes all rows (and photo files
     where Supabase allows it). **Run that file once in the SQL Editor.**

  If you change `NEXT_PUBLIC_BOOTH_CLOSES_AT`, change both cron schedules
  (they are in UTC).
- **Closing signs:** in the last 24 hours the top banner turns red with a live
  countdown ("We're closing tonight!") and the home page shows a swinging
  "Closing soon" sign. After closing every page shows the "Closed — see you
  next Christmas" sign.

## 📹 Live together mode

Pick **Live together** on `/create`. Person A gets a link straight away
(no need to shoot first); when Person B opens it and joins, both land on the
same live stage:

- **One joined frame, exactly like the strip:** A's camera on the left, B's on
  the right, touching at the middle line, with the same dashed pose guide
  (half-heart, lean in, kiss) across the seam.
- **Shared countdown:** either person presses *Take photo together*; the 3-2-1
  runs on both screens and each device captures **its own camera** at full
  quality (the strip never uses compressed video-call frames).
- **Review together:** both photos appear joined; *Retake together* or
  *Next pose* moves both screens. Tap any finished pair to retake it.
- **Optional voice:** *Mic on* lets you talk while posing (off by default).
- **Finish our photoshoot** completes both halves at once → gift delivery →
  studio.

How it works: video goes **peer-to-peer over WebRTC** and is never stored.
The connection is set up through Realtime Broadcast messages on
`live:<sessionId>` (in demo mode, a `BroadcastChannel` between tabs), which
also carry the countdown and pose controls. Photos are uploaded through the
same API as turn-taking sessions.

**Strict networks:** public STUN servers are enough for most home and mobile
networks. Some corporate or carrier networks block direct connections; there
the booth says *"video couldn't connect"* but the shared countdown still
works and each partner's photo appears right after the shot. To relay video
on those networks, add a TURN server (e.g. Cloudflare Calls TURN, Twilio,
or your own coturn):

```bash
NEXT_PUBLIC_TURN_URL=turns:turn.example.com:443?transport=tcp
NEXT_PUBLIC_TURN_USERNAME=…
NEXT_PUBLIC_TURN_CREDENTIAL=…
```

These are visible to the browser by design (WebRTC needs them), so use
credentials limited to TURN, ideally short-lived ones.

## 💌 The journey (take turns)

| Step | Route | What happens |
|---|---|---|
| 1 | `/` | Landing page: concept, live sample strip, template gallery, "join" box |
| 2 | `/create` | Person A enters a name, optional session name and a **secret note** |
| 3 | `/booth/[id]` | Two columns — **Your photos** / **Their photos**. Four poses with countdown, flash, retake/keep, thumbnails and progress |
| 4 | `/booth/[id]` | "Your half of the Christmas magic is ready!" — invitation card with copy, native share, email and QR code |
| 5 | `/join/[id]` | Person B sees A's photos, opens the secret note, and presses **Complete Our Christmas Photoshoot** |
| 6 | `/booth/[id]` | B takes four photos with **A's matching photo shown right beside their live camera**, joined exactly as in the strip, plus a dashed guide across the middle line — so B can complete A's half-heart or copy their pose. A's screen fills in live. When both finish, a **gift-box delivery** animation plays |
| 7 | `/studio/[id]` | Both pick a template, colours, decorations, names, date and message — the design syncs between them |
| 8 | `/studio/[id]` | **Print Our Christmas Memories** → Santa's workshop → printer lights & bells → the paper feeds out of the slot line by line while the colours develop → snip, sway, glossy sheen → the strip lifts out for the reveal |
| 9 | `/preview/[id]` | Shareable read-only page of the finished strip |

Each column is labelled from the viewer's perspective (you on the left), while
the final strip always places Person A on the left and Person B on the right.

## 🎞️ Photo strips

The compositor (`src/lib/compose/`) draws everything on a `<canvas>` — it is
not a screenshot of the page. The same function renders the live preview at
screen size and the download at print size (e.g. **1920×3705 px** for the
side-by-side strip). Download as PNG or JPEG.

- **Templates:** Classic Christmas, Santa's Workshop, Winter Wonderland,
  Christmas Romance, Vintage Christmas, Minimal Christmas
- **Layout:** side by side only — each of the four rows is one joined frame,
  Person A's photo on the left touching Person B's on the right, so paired
  poses (a two-handed heart, cheek to cheek, a kiss blown across) meet at the seam
- **Customise:** background colour (template swatches or any colour),
  snowflakes / fairy lights / ornaments / sparkles, names, date, message

## 📁 Project structure

```text
src/
├── app/                     routes (Server Components by default)
│   ├── api/sessions/…       route handlers — the only code that touches the DB
│   ├── create/  join/[sessionId]/  booth/[sessionId]/  studio/[sessionId]/  preview/[sessionId]/
├── components/
│   ├── landing/  photobooth/  camera/  live/  templates/  printer/  animations/  shared/
├── hooks/        useCamera, useBoothSession (realtime + polling), useLiveLink (WebRTC), useStripImages
├── lib/          compose/ (canvas renderer + templates), supabase/, errors, design, audio
├── services/     session-service (server), booth-client (browser), live-channel, identity-store
├── types/        booth.ts
└── utils/        image capture/upload normalisation, export/download/share
supabase/schema.sql
```

## 🔐 Security model

- RLS is **enabled on every table with no policies**, so the public (anon /
  publishable) key can't read or write any data. All data access goes through
  the route handlers using the service-role key, which is imported only from
  `server-only` modules and never reaches the browser bundle.
- Session ids are long random strings (the invitation is the capability).
  Each participant gets a secret token stored on their own device; only its
  SHA-256 hash is stored. Uploads, completing a half, editing the design,
  deleting and joining live video all require that token.
- A `unique (session_id, role)` constraint guarantees one guest per session,
  even if two people open the invite at the same moment.
- **Photos** live in a **private** bucket. They're served only through the
  app's own `/api/sessions/<id>/photos/<role>/<slot>` route with
  `Cache-Control: private`, never as Supabase/CDN links, so a deleted photo
  stops loading everywhere at once. Uploads are checked by their **actual
  bytes** (JPEG/PNG/WebP magic numbers, not the browser's claim), max 5 MB.
  Photos taken in the booth are re-encoded from a canvas, so they carry no
  EXIF/GPS location data.
- **Live video** goes peer-to-peer (WebRTC, encrypted by the browser with
  DTLS-SRTP) and is never stored. The signalling and countdown messages are
  **end-to-end encrypted** (AES-GCM) with a per-session key that only
  token-holding participants can fetch from `/live-key`; the Realtime channel
  name is derived from that key. Eavesdroppers see only ciphertext (no IP
  addresses), forged or replayed messages are rejected.
- **Deleting:** either participant can press *Delete our photos from the
  server* (booth or studio). Every photo file and row is erased immediately.
  Sessions older than 30 days are deleted automatically (photos too) — a
  few at a time each time someone creates a new photoshoot, no cron needed.
- **Web hardening:** writes from other websites are refused (Origin check),
  no CORS, `frame-ancestors 'none'` + `X-Frame-Options: DENY` (no
  clickjacking), `Referrer-Policy: same-origin` (invite links never leak to
  other sites), `nosniff`, `Permissions-Policy` (camera/mic only for this
  site), HSTS. Database and storage error details are logged on the server,
  never sent to the browser.
- Realtime broadcasts on `booth:<id>` carry no data — only "something
  changed" — and clients refetch through the API.

### 🧪 Run the security checks yourself

```bash
npm run dev                                       # in one terminal
BASE_URL=http://localhost:3000 npm run security:check
```

`scripts/security-check.mjs` attacks the running app like an outsider (only the
public API and the public Supabase key) — 48 checks covering tokens, file
type spoofing, oversized uploads, joining a full booth, cross-site requests,
headers, direct database/storage access and deletion — and cleans up after
itself.

### ✅ Before going public

- **Rate limiting:** there's none built in. On Vercel, add a firewall rate
  rule for `POST /api/sessions` and `/photos` (or use Upstash Ratelimit) so
  nobody can flood your storage.
- Keep the invitation link private: anyone who has it can view that
  photoshoot until it's deleted (that's what makes the shareable preview page
  work).
- Optionally set `LIVE_SIGNALING_SECRET` (any long random string) so the
  live-video key isn't derived from the service-role key.

## 🎵 Sound

All sounds (countdown, shutter, chimes, bells, printer whirr and an original
music-box waltz) are synthesised with the Web Audio API — no audio files. Music
never autoplays; toggle it and sound effects from the header.

## 💬 Error handling

Friendly, festive messages for: camera denied / missing / busy / insecure
context, invalid or expired invitations, a booth that's already full,
unfinished photo sessions, upload failures (per-photo retry), going offline
(banner + auto-refresh on reconnect), and a missing Supabase configuration.

## 📜 Scripts

```bash
npm run dev     # development server
npm run build   # production build
npm start       # serve the production build
npm run lint
```
