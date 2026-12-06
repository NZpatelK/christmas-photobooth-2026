"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Download, House, Loader2, Pencil, Printer, RefreshCw, Share2 } from "lucide-react";
import { useBoothSession } from "@/hooks/useBoothSession";
import { useStripImages } from "@/hooks/useStripImages";
import { BoothError, toBoothError } from "@/lib/errors";
import { arrangementFor, designFor, isShootComplete } from "@/lib/design";
import { DeletionNotice } from "@/components/shared/SeasonNotices";
import { loadIdentity } from "@/services/identity-store";
import type { Identity, StripDesign } from "@/types/booth";
import { Button, ButtonLink } from "@/components/shared/Button";
import { FriendlyError, InlineError, OfflineBanner } from "@/components/shared/Notices";
import { PageLoading } from "@/components/shared/PageLoading";
import { Logo, SoundToggles } from "@/components/shared/SiteHeader";
import { SantaPrinter } from "@/components/printer/SantaPrinter";
import { DeleteSessionButton } from "@/components/shared/DeleteSessionButton";
import { downloadBlob, exportStrip, shareStrip, stripFileName, type ExportedStrip } from "@/utils/export";
import { DesignControls } from "./DesignControls";
import { StripCanvas } from "./StripCanvas";
import { computeLayout } from "@/lib/compose/render";

const SAVE_DEBOUNCE_MS = 700;

export function StudioExperience({ sessionId }: { sessionId: string }) {
  const { state, error, online, notify, client } = useBoothSession(sessionId);
  const [identity, setIdentity] = useState<Identity | null | undefined>(undefined);
  const [design, setDesign] = useState<StripDesign | null>(null);
  const [phase, setPhase] = useState<"design" | "printing">("design");
  const [printed, setPrinted] = useState<ExportedStrip | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<BoothError | null>(null);
  const [shareMsg, setShareMsg] = useState("");
  const lastLocalEdit = useRef(0);
  const saveTimer = useRef<number | null>(null);

  const host = useStripImages(state?.host);
  const guest = useStripImages(state?.guest);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setIdentity(loadIdentity(sessionId)), [sessionId]);

  // Initialise from the shared design, then adopt the partner's edits when we're idle
  useEffect(() => {
    if (!state?.host || (!state.guest && state.mode !== "together")) return;
    const remote = designFor(state);
    setDesign((cur) => {
      if (!cur) return remote;
      if (Date.now() - lastLocalEdit.current < 2500) return cur;
      return JSON.stringify(cur) === JSON.stringify(remote) ? cur : remote;
    });
  }, [state]);

  const persist = useCallback(
    async (d: StripDesign) => {
      if (!identity) return;
      try {
        await client.saveDesign(identity, d);
        notify();
      } catch (e) {
        setActionError(toBoothError(e));
      }
    },
    [client, identity, notify],
  );

  const onChange = (d: StripDesign) => {
    lastLocalEdit.current = Date.now();
    setDesign(d);
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => void persist(d), SAVE_DEBOUNCE_MS);
  };

  useEffect(() => () => void (printed && URL.revokeObjectURL(printed.url)), [printed]);

  const print = async () => {
    if (!design || host.loading || guest.loading) return;
    setBusy(true);
    setActionError(null);
    try {
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
      void persist(design);
      const out = await exportStrip(design, host.images, guest.images, "image/png");
      setPrinted(out);
      setPhase("printing");
      window.scrollTo({ top: 0 });
    } catch (e) {
      setActionError(toBoothError(e));
    } finally {
      setBusy(false);
    }
  };

  const download = async (kind: "png" | "jpg") => {
    if (!design || !printed) return;
    if (kind === "png") return downloadBlob(printed.blob, stripFileName(design, "png"));
    const jpg = await exportStrip(design, host.images, guest.images, "image/jpeg");
    downloadBlob(jpg.blob, stripFileName(design, "jpg"));
    URL.revokeObjectURL(jpg.url);
  };

  const share = async () => {
    if (!design || !printed) return;
    const link = `${window.location.origin}/preview/${sessionId}`;
    const res = await shareStrip(printed.blob, stripFileName(design, "png"), link);
    setShareMsg(res === "copied" ? "Link to your strip copied — paste it anywhere!" : res === "shared" ? "Shared with love ❤" : "");
    window.setTimeout(() => setShareMsg(""), 3500);
  };

  /* ------------------------------ guards ------------------------------ */
  if (identity === undefined || (!state && !error)) return <PageLoading label="Opening Santa's design studio…" />;
  if (!state) return <div className="px-5 py-20"><FriendlyError error={error!} /></div>;
  if (!identity || !state[identity.role]) {
    return (
      <div className="px-5 py-20">
        <FriendlyError
          error={new BoothError("unauthorized")}
          action={<ButtonLink href={`/preview/${sessionId}`}>View the photo strip</ButtonLink>}
        />
      </div>
    );
  }
  if (!isShootComplete(state)) {
    return (
      <div className="px-5 py-20">
        <FriendlyError
          error={new BoothError("incomplete")}
          action={<ButtonLink href={`/booth/${sessionId}`}>Back to the photobooth</ButtonLink>}
        />
      </div>
    );
  }
  if (!design) return <PageLoading label="Opening Santa's design studio…" />;

  /* ------------------------------ printing ------------------------------ */
  if (phase === "printing" && printed) {
    return (
      <SantaPrinter stripUrl={printed.url} aspect={printed.height / printed.width}>
        <div className="flex flex-col items-center gap-4">
          <div className="flex flex-wrap justify-center gap-3">
            <Button variant="gold" size="lg" onClick={() => download("png")}>
              <Download className="h-5 w-5" /> Download photo strip
            </Button>
            <Button variant="light" size="lg" onClick={share}>
              <Share2 className="h-5 w-5" /> Share photo strip
            </Button>
          </div>
          <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-ivory/75">
            <button className="inline-flex items-center gap-1.5 hover:text-ivory" onClick={() => download("jpg")}>
              <Download className="h-4 w-4" /> JPEG version
            </button>
            <button className="inline-flex items-center gap-1.5 hover:text-ivory" onClick={() => setPhase("design")}>
              <Pencil className="h-4 w-4" /> Edit design
            </button>
            <Link href="/create" className="inline-flex items-center gap-1.5 hover:text-ivory">
              <RefreshCw className="h-4 w-4" /> Create another photo strip
            </Link>
            <Link href="/" className="inline-flex items-center gap-1.5 hover:text-ivory">
              <House className="h-4 w-4" /> Return home
            </Link>
          </div>
          <AnimatePresence>
            {shareMsg && (
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-sm text-gold-300">
                {shareMsg}
              </motion.p>
            )}
          </AnimatePresence>
          <p className="text-xs text-ivory/50">
            {printed.width} × {printed.height}px · print-ready
          </p>
          <DeletionNotice completedAt={state.completedAt} expiresAt={state.expiresAt} tone="dark" className="max-w-md" />
        </div>
      </SantaPrinter>
    );
  }

  /* ------------------------------ design ------------------------------ */
  const { W, H } = computeLayout(1, 7, arrangementFor(state.mode));
  const photosLoading = host.loading || guest.loading;
  const aspect = (H / W).toFixed(3);
  return (
    <div>
      <OfflineBanner online={online} />
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <SoundToggles />
      </header>
      <main className="mx-auto max-w-6xl px-5 pb-24 sm:px-8">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Link href={`/booth/${sessionId}`} className="mb-2 inline-flex items-center gap-1 text-sm text-ink-soft hover:text-pine-800">
              <ArrowLeft className="h-4 w-4" /> Back to the booth
            </Link>
            <p className="font-script text-2xl text-cranberry-500">Santa&rsquo;s design studio</p>
            <h1 className="font-display text-3xl font-medium text-pine-900 sm:text-4xl">Design your Christmas photo strip</h1>
            <p className="mt-1 text-sm text-ink-soft">
              {client.mode === "supabase" && state.guest
                ? `Changes sync with ${identity.role === "host" ? state.guest.name : state.host!.name} in real time.`
                : "Choose a template and make it yours."}
            </p>
          </div>
        </div>

        {(host.failed || guest.failed) && (
          <div className="mb-6">
            <InlineError error={new BoothError("network", "Some photos couldn't be loaded. Refresh the page to try again.")} />
          </div>
        )}

        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_420px]">
          {/* preview */}
          <div className="lg:sticky lg:top-6">
            <div className="rounded-[32px] bg-pine-900 p-6 shadow-card sm:p-10">
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="mx-auto overflow-hidden rounded shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)]"
                style={{ maxWidth: `min(360px, calc((100svh - 200px) / ${aspect}))` }}
              >
                <StripCanvas design={design} hostPhotos={host.images} guestPhotos={guest.images} scale={0.6} />
              </motion.div>
              <p className="mt-4 text-center text-xs text-ivory/50">Live preview · the download is rendered at print resolution</p>
            </div>
          </div>

          {/* controls */}
          <div className="rounded-[28px] border border-gold-500/20 bg-white/75 p-6 shadow-card backdrop-blur">
            <DesignControls design={design} onChange={onChange} />
            <div className="mt-8 space-y-3 border-t border-pine-800/10 pt-6">
              <DeletionNotice completedAt={state.completedAt} expiresAt={state.expiresAt} />
              <InlineError error={actionError} />
              <Button size="lg" className="w-full" onClick={print} disabled={busy || photosLoading}>
                {busy || photosLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Printer className="h-5 w-5" />}
                {photosLoading ? "Collecting your photos…" : "Print Our Christmas Memories"}
              </Button>
            </div>
          </div>
        </div>
        <DeleteSessionButton identity={identity} className="mt-12" />
      </main>
    </div>
  );
}
