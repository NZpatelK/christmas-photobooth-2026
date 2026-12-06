"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Gift, Loader2, PartyPopper, Send, Sparkles } from "lucide-react";
import { useBoothSession } from "@/hooks/useBoothSession";
import { BoothError, toBoothError } from "@/lib/errors";
import { loadIdentity } from "@/services/identity-store";
import { PHOTOS_PER_PERSON, type Identity } from "@/types/booth";
import { isShootComplete } from "@/lib/design";
import { DeletionNotice } from "@/components/shared/SeasonNotices";
import { CameraBooth } from "@/components/camera/CameraBooth";
import { LiveBooth } from "@/components/live/LiveBooth";
import { GiftDelivery } from "@/components/animations/GiftDelivery";
import { Snowfall } from "@/components/animations/Snowfall";
import { Button, ButtonLink } from "@/components/shared/Button";
import {
  DemoModeBanner,
  FriendlyError,
  InlineError,
  OfflineBanner,
} from "@/components/shared/Notices";
import { Logo, SoundToggles } from "@/components/shared/SiteHeader";
import { PageLoading } from "@/components/shared/PageLoading";
import { DeleteSessionButton } from "@/components/shared/DeleteSessionButton";
import { useSound } from "@/components/shared/SoundProvider";
import { InvitePanel } from "./InvitePanel";
import { ParticipantColumn, type ColumnSlot } from "./ParticipantColumn";

interface LocalShot {
  url: string;
  blob: Blob;
  status: "uploading" | "done" | "error";
}

const deliveredKey = (id: string, role: string) =>
  `xmas-booth:delivered:${id}:${role}`;

export function BoothExperience({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const { play } = useSound();
  const { state, error, online, refresh, notify, client } =
    useBoothSession(sessionId);
  const [identity, setIdentity] = useState<Identity | null | undefined>(
    undefined,
  );
  const [shots, setShots] = useState<Record<number, LocalShot>>({});
  const [retakeSlot, setRetakeSlot] = useState<number | null>(null);
  const [finishing, setFinishing] = useState(false);
  const [actionError, setActionError] = useState<BoothError | null>(null);
  const [showDelivery, setShowDelivery] = useState(false);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setIdentity(loadIdentity(sessionId)), [sessionId]);

  const me = identity && state ? state[identity.role] : null;
  const partner =
    identity && state
      ? state[identity.role === "host" ? "guest" : "host"]
      : null;
  const bothDone = isShootComplete(state);
  const together = state?.mode === "together";

  // Surprise delivery — once per device, when both halves are complete (two-device shoots)
  useEffect(() => {
    if (!bothDone || !identity || together) return;
    try {
      if (localStorage.getItem(deliveredKey(sessionId, identity.role))) return;
      localStorage.setItem(deliveredKey(sessionId, identity.role), "1");
    } catch {}
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShowDelivery(true);
  }, [bothDone, sessionId, identity, together]);

  const mySlots: ColumnSlot[] = useMemo(
    () =>
      Array.from({ length: PHOTOS_PER_PERSON }, (_, i) => {
        const local = shots[i];
        if (local) return { url: local.url, status: local.status };
        const remote = me?.photos[i];
        return remote
          ? { url: remote.url, status: "done" as const }
          : { url: null, status: "empty" as const };
      }),
    [shots, me],
  );
  const partnerSlots: ColumnSlot[] = useMemo(
    () =>
      Array.from({ length: PHOTOS_PER_PERSON }, (_, i) => {
        const p = partner?.photos[i];
        return p
          ? { url: p.url, status: "done" as const }
          : { url: null, status: "empty" as const };
      }),
    [partner],
  );

  const upload = useCallback(
    async (slot: number, blob: Blob) => {
      if (!identity) return;
      setShots((s) => ({
        ...s,
        [slot]: { ...s[slot], blob, status: "uploading" },
      }));
      try {
        await client.uploadPhoto(identity, slot, blob);
        setShots((s) => ({ ...s, [slot]: { ...s[slot], status: "done" } }));
        notify();
        setActionError(null);
      } catch (e) {
        setShots((s) => ({ ...s, [slot]: { ...s[slot], status: "error" } }));
        setActionError(toBoothError(e));
      }
    },
    [client, identity, notify],
  );

  const onConfirm = (slot: number, blob: Blob) => {
    const url = URL.createObjectURL(blob);
    setShots((s) => {
      if (s[slot]) URL.revokeObjectURL(s[slot].url);
      return { ...s, [slot]: { url, blob, status: "uploading" } };
    });
    setRetakeSlot(null);
    void upload(slot, blob);
  };

  const finish = async () => {
    if (!identity) return;
    setFinishing(true);
    try {
      await client.completeHalf(identity);
      play("bells");
      notify();
      await refresh();
      setActionError(null);
    } catch (e) {
      setActionError(toBoothError(e));
    } finally {
      setFinishing(false);
    }
  };

  /* ------------------------------ guards ------------------------------ */
  if (identity === undefined || (!state && !error)) {
    return <PageLoading />;
  }
  if (!state)
    return (
      <div className="px-5 py-20">
        <FriendlyError error={error!} />
      </div>
    );
  if (!identity || !me) {
    return (
      <div className="px-5 py-20">
        <FriendlyError
          error={new BoothError("unauthorized")}
          action={
            <ButtonLink href={`/join/${sessionId}`} variant="primary">
              Open the invitation
            </ButtonLink>
          }
        />
      </div>
    );
  }

  // live sessions shoot together on one shared stage until both halves are done
  if (state.mode === "live" && !bothDone) {
    return (
      <LiveBooth
        sessionId={sessionId}
        state={state}
        identity={identity}
        client={client}
        online={online}
        refresh={refresh}
        notify={notify}
      />
    );
  }

  const isHost = identity.role === "host";
  const filled = mySlots.filter((s) => s.status !== "empty").length;
  const allUploaded = mySlots.every((s) => s.status === "done");
  const firstEmpty = mySlots.findIndex((s) => s.status === "empty");
  const cameraSlot = retakeSlot ?? (firstEmpty === -1 ? null : firstEmpty);
  const uploading = mySlots.some((s) => s.status === "uploading");
  // while the camera is open it gets the full width, so the joined pair is big enough to pose against
  const shooting = !me.completed && cameraSlot !== null;

  /* --------------------------- left column body --------------------------- */
  let myStage: React.ReactNode = null;
  if (!me.completed) {
    if (cameraSlot !== null) {
      myStage = (
        <div className="mb-5">
          <CameraBooth
            slot={cameraSlot}
            role={identity.role}
            mode={state.mode}
            posePack={state.posePack}
            partnerName={partner?.name ?? "Your partner"}
            partnerPhotoUrl={isHost ? null : partner?.photos[cameraSlot]?.url}
            onConfirm={onConfirm}
            maxWidth={client.mode === "local" ? 800 : undefined}
          />
          {retakeSlot !== null && filled === PHOTOS_PER_PERSON && (
            <p className="mt-2 text-center">
              <button
                className="text-sm text-ink-soft underline"
                onClick={() => setRetakeSlot(null)}
              >
                Cancel retake
              </button>
            </p>
          )}
        </div>
      );
    } else {
      myStage = (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-5 rounded-3xl bg-gradient-to-br from-pine-800 to-pine-900 p-6 text-center text-ivory"
        >
          <PartyPopper className="mx-auto h-9 w-9 text-gold-300" />
          <h3 className="mt-2 font-display text-2xl">
            All four poses captured!
          </h3>
          <p className="mt-1 text-sm text-ivory/75">
            {together
              ? "Tap any photo below to retake it, or finish up and design your strip."
              : "Tap any photo below to retake it, or send your half to the North Pole."}
          </p>
          <Button
            variant="gold"
            size="lg"
            className="mt-5"
            onClick={finish}
            disabled={!allUploaded || finishing}
          >
            {finishing || uploading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Send className="h-5 w-5" />
            )}
            {uploading
              ? "Uploading photos…"
              : together
                ? "Finish our photoshoot"
                : isHost
                  ? "Finish my half & get the invitation"
                  : "Complete Our Christmas Photoshoot"}
          </Button>
        </motion.div>
      );
    }
  }

  /* --------------------------- right column body --------------------------- */
  let partnerPlaceholder: React.ReactNode = undefined;
  if (!partner) {
    partnerPlaceholder = (
      <div className="flex min-h-56 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-pine-700/20 p-6 text-center">
        <motion.div
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 2.4, repeat: Infinity }}
        >
          <Gift className="h-10 w-10 text-pine-700/60" />
        </motion.div>
        {me.completed ? (
          <>
            <p className="mt-3 font-display text-xl text-pine-900">
              Your Christmas partner is on their way…
            </p>
            <p className="mt-1 text-sm text-ink-soft">
              Their photos will appear here the moment they start posing.
            </p>
          </>
        ) : (
          <>
            <p className="mt-3 font-display text-xl text-pine-900">
              Waiting for invitation
            </p>
            <p className="mt-1 text-sm text-ink-soft">
              Finish your four photos and we&rsquo;ll wrap up an invitation for
              them.
            </p>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="relative">
      <OfflineBanner online={online} />
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-5 sm:px-8">
        <Logo />
        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-2 rounded-full border border-pine-800/15 bg-white/70 px-3 py-1.5 text-xs text-ink-soft sm:inline-flex">
            <span
              className={`h-2 w-2 rounded-full ${online ? "bg-pine-600 animate-pulse" : "bg-cranberry-500"}`}
            />
            {client.mode === "supabase" ? "Live sync" : "Demo mode"}
          </span>
          <SoundToggles />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
        <DemoModeBanner />
        <div className="mb-8 text-center">
          <p className="font-script text-2xl text-cranberry-500">
            {state.title}
          </p>
          <AnimatePresence mode="wait">
            <motion.h1
              key={`${me.completed}-${bothDone}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="font-display text-3xl font-medium text-pine-900 text-balance sm:text-4xl"
            >
              {bothDone
                ? together
                  ? "All four poses are in — time to print!"
                  : "Both halves are here — time to print!"
                : together
                  ? "Strike four festive poses together"
                  : me.completed
                    ? isHost
                      ? "Your half of the Christmas magic is ready!"
                      : `Waiting for ${partner?.name ?? "your partner"}…`
                    : isHost
                      ? "Strike four festive poses"
                      : `Add your half to ${partner?.name ?? "their"}'s photos`}
            </motion.h1>
          </AnimatePresence>
          {bothDone && (
            <>
              <ButtonLink
                href={`/studio/${sessionId}`}
                variant="primary"
                size="lg"
                className="mt-5"
              >
                <Sparkles className="h-5 w-5" /> Design our photo strip
              </ButtonLink>
              <DeletionNotice
                completedAt={state.completedAt}
                expiresAt={state.expiresAt}
                className="mx-auto mt-5 max-w-xl"
              />
            </>
          )}
        </div>

        {actionError && (
          <div className="mx-auto mb-6 max-w-2xl">
            <InlineError error={actionError} />
          </div>
        )}

        <div
          className={`grid items-start gap-6 ${shooting || together ? "" : "lg:grid-cols-[1.35fr_1fr]"}`}
        >
          <ParticipantColumn
            side="you"
            roleLabel={together ? "Our photos" : "Your photos"}
            name={me.name}
            slots={mySlots}
            complete={me.completed}
            wide={together}
            activeSlot={me.completed ? null : cameraSlot}
            onSelectSlot={
              me.completed
                ? undefined
                : (i) =>
                    mySlots[i].status !== "empty"
                      ? setRetakeSlot(i)
                      : setRetakeSlot(null)
            }
            onRetrySlot={(i) => shots[i] && void upload(i, shots[i].blob)}
          >
            {myStage}
          </ParticipantColumn>

          {!together && (
            <div className="space-y-6">
              <ParticipantColumn
                side="them"
                roleLabel="Their photos"
                name={partner?.name ?? ""}
                slots={partnerSlots}
                complete={Boolean(partner?.completed)}
                placeholder={partnerPlaceholder}
                wide={shooting}
              >
                {partner && !partner.completed && (
                  <p className="mb-3 flex items-center gap-2 text-sm text-pine-700">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-pine-600" />
                    {partner.name} is striking pose{" "}
                    {Math.min(partner.photos.filter(Boolean).length + 1, 4)}…
                  </p>
                )}
                {!isHost && state.hostNote && (
                  <figure className="mb-4 rounded-2xl bg-white p-4 shadow-sm">
                    <blockquote className="font-hand text-xl leading-snug text-cranberry-700">
                      &ldquo;{state.hostNote}&rdquo;
                    </blockquote>
                    <figcaption className="mt-1 text-xs text-ink-soft">
                      — a note from {partner?.name}
                    </figcaption>
                  </figure>
                )}
              </ParticipantColumn>

              {isHost && me.completed && !state.guest?.completed && (
                <InvitePanel
                  sessionId={sessionId}
                  hostName={me.name}
                  title={state.title}
                />
              )}
            </div>
          )}
        </div>
        <DeleteSessionButton identity={identity} className="mt-12" />
      </main>

      {bothDone && (
        <div className="pointer-events-none fixed inset-0 -z-10">
          <Snowfall count={18} color="rgba(201,162,74,0.5)" />
        </div>
      )}

      <AnimatePresence>
        {showDelivery && state.host && state.guest && (
          <GiftDelivery
            hostName={state.host.name}
            guestName={state.guest.name}
            hostPhotos={state.host.photos.map((p) => p?.url ?? null)}
            guestPhotos={state.guest.photos.map((p) => p?.url ?? null)}
            onContinue={() => router.push(`/studio/${sessionId}`)}
            onClose={() => setShowDelivery(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
