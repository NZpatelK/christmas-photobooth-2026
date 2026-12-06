"use client";

import { useState } from "react";
import { Download, Loader2, Sparkles } from "lucide-react";
import { useBoothSession } from "@/hooks/useBoothSession";
import { useStripImages } from "@/hooks/useStripImages";
import { BoothError } from "@/lib/errors";
import { designFor, isShootComplete } from "@/lib/design";
import { DeletionNotice } from "@/components/shared/SeasonNotices";
import { Snowfall } from "@/components/animations/Snowfall";
import { Button, ButtonLink } from "@/components/shared/Button";
import { FriendlyError } from "@/components/shared/Notices";
import { PageLoading } from "@/components/shared/PageLoading";
import { SiteHeader } from "@/components/shared/SiteHeader";
import { downloadBlob, exportStrip, stripFileName } from "@/utils/export";
import { StripCanvas } from "./StripCanvas";

/** Read-only, shareable view of a finished photo strip. */
export function PreviewExperience({ sessionId }: { sessionId: string }) {
  const { state, error } = useBoothSession(sessionId);
  const host = useStripImages(state?.host);
  const guest = useStripImages(state?.guest);
  const [busy, setBusy] = useState(false);

  if (!state && !error) return <PageLoading label="Fetching the photo strip…" />;
  if (!state) return <div className="px-5 py-20"><FriendlyError error={error!} /></div>;
  if (!state.host || !isShootComplete(state)) {
    return <div className="px-5 py-20"><FriendlyError error={new BoothError("incomplete")} /></div>;
  }
  const design = designFor(state);

  const download = async () => {
    setBusy(true);
    try {
      const out = await exportStrip(design, host.images, guest.images);
      downloadBlob(out.blob, stripFileName(design, "png"));
      URL.revokeObjectURL(out.url);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="night relative min-h-[100svh] overflow-hidden text-ivory">
      <Snowfall />
      <div className="relative z-10 pt-2">
        <SiteHeader light />
      </div>
      <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center px-5 pb-20 text-center">
        <p className="font-script text-3xl text-gold-300">{state.title}</p>
        <h1 className="font-display text-4xl font-medium sm:text-5xl">
          {state.guest ? `${state.host.name} & ${state.guest.name}` : state.host.name}&rsquo;s Christmas
        </h1>
        <div className={`mt-10 w-full overflow-hidden rounded shadow-[0_30px_60px_-20px_rgba(0,0,0,0.7)] max-w-sm`}>
          <StripCanvas design={design} hostPhotos={host.images} guestPhotos={guest.images} scale={0.6} />
        </div>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button variant="gold" size="lg" onClick={download} disabled={busy || host.loading || guest.loading}>
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Download className="h-5 w-5" />} Download
          </Button>
          <ButtonLink href="/create" variant="light" size="lg">
            <Sparkles className="h-5 w-5" /> Make your own
          </ButtonLink>
        </div>
        <DeletionNotice completedAt={state.completedAt} expiresAt={state.expiresAt} tone="dark" className="mt-8 max-w-md" />
      </div>
    </main>
  );
}
