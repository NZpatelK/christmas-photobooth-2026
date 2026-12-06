"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Camera, Hourglass, Loader2, MailOpen, Video } from "lucide-react";
import { useBoothSession } from "@/hooks/useBoothSession";
import { BoothError, toBoothError } from "@/lib/errors";
import { loadIdentity, saveIdentity } from "@/services/identity-store";
import type { Identity } from "@/types/booth";
import { Snowfall } from "@/components/animations/Snowfall";
import { Button, ButtonLink } from "@/components/shared/Button";
import { ChristmasLights } from "@/components/shared/ChristmasLights";
import { DemoModeBanner, FriendlyError, InlineError, OfflineBanner } from "@/components/shared/Notices";
import { PageLoading } from "@/components/shared/PageLoading";
import { SiteHeader } from "@/components/shared/SiteHeader";
import { useSound } from "@/components/shared/SoundProvider";

export function JoinExperience({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const { play } = useSound();
  const { state, error, online, client } = useBoothSession(sessionId);
  const [identity, setIdentity] = useState<Identity | null | undefined>(undefined);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [joinError, setJoinError] = useState<BoothError | null>(null);
  const [noteOpen, setNoteOpen] = useState(false);
  const [joinAnyway, setJoinAnyway] = useState(false);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setIdentity(loadIdentity(sessionId)), [sessionId]);

  if (identity === undefined || (!state && !error)) return <PageLoading label="Unwrapping your invitation…" />;
  if (!state) {
    return (
      <div className="px-5 py-20">
        <FriendlyError error={error!} />
      </div>
    );
  }

  if (state.mode === "together" && identity?.role !== "host") {
    return (
      <div className="px-5 py-20">
        <FriendlyError
          code="invalid"
          message="This photoshoot was taken by everyone together in one room, so there's no one to invite. Start your own instead!"
          action={<ButtonLink href="/create">Start your own</ButtonLink>}
        />
      </div>
    );
  }
  const host = state.host!;
  const live = state.mode === "live";
  const canJoin = live || host.completed;
  // Already part of this session on this device → back to the booth
  if (identity && !(joinAnyway && identity.role === "host" && !state.guest)) {
    const isHostHere = identity.role === "host";
    return (
      <Shell online={online}>
        <div className="mx-auto max-w-md rounded-3xl bg-white/85 p-8 text-center shadow-card">
          <h1 className="font-display text-3xl text-pine-900">
            {isHostHere ? `This invitation is from you, ${identity.name}!` : `Welcome back, ${identity.name}!`}
          </h1>
          <p className="mt-2 text-ink-soft">
            {isHostHere
              ? live
                ? "Send this link to your Christmas partner so they can pose with you live."
                : "Send this link to your Christmas partner so they can add their four photos."
              : "You're already part of this photoshoot."}
          </p>
          <ButtonLink href={`/booth/${sessionId}`} size="lg" className="mt-6">
            Return to my photobooth
          </ButtonLink>
          {isHostHere && !state.guest && canJoin && (
            <button
              type="button"
              onClick={() => setJoinAnyway(true)}
              className="mt-4 block w-full text-sm text-ink-soft underline-offset-4 hover:underline"
            >
              Your partner is right here with you? Join as the second person
            </button>
          )}
        </div>
      </Shell>
    );
  }
  if (state.guest) {
    return (
      <div className="px-5 py-20">
        <FriendlyError error={new BoothError("slot_taken")} action={<ButtonLink href="/create">Start your own</ButtonLink>} />
      </div>
    );
  }

  const join = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setJoinError(null);
    try {
      const id = await client.joinSession(sessionId, name);
      saveIdentity(id);
      client.notify(sessionId);
      play("chime");
      router.push(`/booth/${sessionId}`);
    } catch (err) {
      setJoinError(toBoothError(err));
      setBusy(false);
    }
  };

  const hostPhotos = host.photos.map((p) => p?.url ?? null);

  return (
    <Shell online={online}>
      <DemoModeBanner />
      <div className="grid items-center gap-12 lg:grid-cols-2">
        {/* host photos fanned like polaroids */}
        <div className="relative mx-auto h-[340px] w-full max-w-md sm:h-[400px]">
          {hostPhotos.map((url, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 60, rotate: 0 }}
              animate={{ opacity: 1, y: 0, rotate: [-12, -4, 5, 13][i] }}
              transition={{ type: "spring", stiffness: 90, damping: 14, delay: 0.2 + i * 0.15 }}
              whileHover={{ y: -12, rotate: 0, zIndex: 10 }}
              className="absolute top-1/2 left-1/2 w-44 rounded-md bg-white p-2 pb-8 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.45)] sm:w-52"
              style={{ marginLeft: `${-110 + (i - 1.5) * 52}px`, marginTop: `${-120 + Math.abs(i - 1.5) * 18}px` }}
            >
              <div className="aspect-[4/3] overflow-hidden rounded-sm bg-cream">
                {url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={url} alt={`${host.name}'s photo ${i + 1}`} className="h-full w-full object-cover" />
                )}
              </div>
              <p className="mt-1.5 text-center font-hand text-lg text-ink-soft">{host.name} · {i + 1}</p>
            </motion.div>
          ))}
          {!host.completed && (
            <div className="absolute inset-0 grid place-items-center">
              <div className="rounded-2xl bg-white/90 px-5 py-4 text-center shadow-card backdrop-blur">
                {live ? (
                  <Video className="mx-auto h-6 w-6 animate-pulse text-cranberry-500" />
                ) : (
                  <Hourglass className="mx-auto h-6 w-6 animate-pulse text-cranberry-500" />
                )}
                <p className="mt-1 font-display text-pine-900">
                  {live ? `${host.name} is waiting for you on camera` : `${host.name} is still posing…`}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="text-center lg:text-left">
          <p className="font-script text-3xl text-cranberry-500">{live ? `${host.name} is in the booth` : `a gift from ${host.name}`}</p>
          <h1 className="font-display text-4xl leading-tight font-medium text-pine-900 text-balance sm:text-5xl">
            Someone is waiting to make Christmas memories with you!
          </h1>
          <p className="mt-4 text-lg text-ink-soft">
            {live ? (
              <>
                {host.name} invited you to a <strong>live</strong> photoshoot, <em>{state.title}</em>. You&rsquo;ll
                see each other on camera, share one countdown and pose together — four photos, side by side in one
                festive strip.
              </>
            ) : (
              <>
                {host.name} has taken their half of <em>{state.title}</em>. Add your four photos and we&rsquo;ll put
                them side by side in one festive photo strip.
              </>
            )}
          </p>

          {state.hostNote && (
            <div className="mt-6">
              <AnimatePresence mode="wait">
                {noteOpen ? (
                  <motion.figure
                    key="note"
                    initial={{ rotateX: 90, opacity: 0 }}
                    animate={{ rotateX: 0, opacity: 1 }}
                    className="rounded-2xl border border-gold-500/30 bg-ivory p-5 text-left shadow-card"
                  >
                    <blockquote className="font-hand text-2xl leading-snug text-cranberry-700">&ldquo;{state.hostNote}&rdquo;</blockquote>
                    <figcaption className="mt-2 text-sm text-ink-soft">— {host.name}</figcaption>
                  </motion.figure>
                ) : (
                  <motion.button
                    key="env"
                    type="button"
                    onClick={() => {
                      setNoteOpen(true);
                      play("chime");
                    }}
                    whileHover={{ scale: 1.03, rotate: -1 }}
                    whileTap={{ scale: 0.97 }}
                    className="inline-flex items-center gap-3 rounded-2xl bg-cranberry-600 px-5 py-3 text-ivory shadow-card"
                  >
                    <MailOpen className="h-5 w-5 text-gold-300" />
                    {host.name} left you a secret note — tap to open
                  </motion.button>
                )}
              </AnimatePresence>
            </div>
          )}

          {canJoin ? (
            <form onSubmit={join} className="mt-8 space-y-3">
              <label htmlFor="guest-name" className="block text-sm font-medium text-pine-900">
                What should we call you on the photo strip?
              </label>
              <input
                id="guest-name"
                required
                maxLength={40}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name or nickname"
                className="w-full rounded-full border border-pine-800/15 bg-white px-5 py-3.5 text-[15px] shadow-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30"
              />
              <InlineError error={joinError} />
              <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={busy || !name.trim()}>
                {busy ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : live ? (
                  <Video className="h-5 w-5" />
                ) : (
                  <Camera className="h-5 w-5" />
                )}
                {live ? "Join the live photoshoot" : "Complete Our Christmas Photoshoot"}
              </Button>
            </form>
          ) : (
            <p className="mt-8 rounded-2xl bg-white/70 p-4 text-ink-soft">
              {host.name} hasn&rsquo;t finished their photos yet. Keep this page open — it&rsquo;ll update by itself
              when they&rsquo;re ready.
            </p>
          )}
        </div>
      </div>
    </Shell>
  );
}

function Shell({ children, online }: { children: React.ReactNode; online: boolean }) {
  return (
    <main className="relative flex-1 overflow-hidden">
      <OfflineBanner online={online} />
      <Snowfall count={24} color="rgba(201,162,74,0.55)" />
      <ChristmasLights className="absolute inset-x-0 top-0" count={20} />
      <div className="relative z-10 pt-4">
        <SiteHeader />
      </div>
      <div className="relative z-10 mx-auto max-w-6xl px-5 pt-4 pb-20 sm:px-8">{children}</div>
    </main>
  );
}
