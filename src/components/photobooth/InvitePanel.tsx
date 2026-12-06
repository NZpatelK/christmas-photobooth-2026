"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import QRCode from "qrcode";
import { Check, Copy, Mail, Share2 } from "lucide-react";
import { Button } from "@/components/shared/Button";

export function inviteUrlFor(sessionId: string) {
  const base = process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
  return `${base.replace(/\/$/, "")}/join/${sessionId}`;
}

interface Props {
  sessionId: string;
  hostName: string;
  title: string;
  /** live session: you'll pose together in real time */
  live?: boolean;
}

/** "Your half of the Christmas magic is ready!" — link, copy, native share, QR. */
export function InvitePanel({ sessionId, hostName, title, live = false }: Props) {
  const [url, setUrl] = useState("");
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    const u = inviteUrlFor(sessionId);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUrl(u);
    setCanShare(typeof navigator.share === "function");
    QRCode.toDataURL(u, { margin: 1, width: 360, color: { dark: "#0b2a20", light: "#fbf6ec" }, errorCorrectionLevel: "M" })
      .then(setQr)
      .catch(() => setQr(""));
  }, [sessionId]);

  const shareText = live
    ? `${hostName} is waiting in our live Christmas photobooth — join now and let's pose together! 🎄`
    : `${hostName} took their half of our Christmas photobooth — come add yours! 🎄`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // older browsers: select a temporary input
      const el = document.createElement("textarea");
      el.value = url;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      el.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  const share = async () => {
    try {
      await navigator.share({ title: `Christmas photobooth: ${title}`, text: shareText, url });
    } catch {
      /* user cancelled */
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 24, rotate: -1 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ type: "spring", stiffness: 120, damping: 16 }}
      className="relative overflow-hidden rounded-[28px] bg-cranberry-600 p-1.5 text-ivory shadow-card"
    >
      {/* envelope-style card */}
      <div className="relative rounded-[22px] border border-gold-300/40 bg-[radial-gradient(circle_at_30%_0%,#c42a45,#8c1730)] p-6 sm:p-7">
        <div aria-hidden className="absolute -top-px left-1/2 h-10 w-24 -translate-x-1/2 rounded-b-full bg-gold-300/20" />
        <p className="text-center font-script text-2xl text-gold-300">You&rsquo;re invited</p>
        <h3 className="mt-1 text-center font-display text-2xl leading-tight">Send this to your Christmas partner</h3>
        <p className="mx-auto mt-2 max-w-xs text-center text-sm text-ivory/75">
          {live
            ? "When they open it, you'll see each other live and take all four photos together."
            : "When they open it, they'll see your photos and add their four."}
        </p>

        <div className="mt-5 grid gap-5 sm:grid-cols-[auto_1fr] sm:items-center">
          <div className="mx-auto rounded-2xl bg-ivory p-2.5 shadow-lg">
            {qr ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qr} alt="QR code for the invitation link" className="h-32 w-32" />
            ) : (
              <div className="h-32 w-32 animate-pulse rounded bg-cream" />
            )}
          </div>
          <div className="min-w-0 space-y-2.5">
            <div className="flex items-center gap-2 rounded-full bg-black/20 p-1 pl-4">
              <span className="min-w-0 flex-1 truncate font-mono text-xs text-ivory/90" title={url}>
                {url || "…"}
              </span>
              <button
                type="button"
                onClick={copy}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-ivory px-4 text-sm font-medium text-cranberry-700 transition hover:bg-white"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {canShare && (
                <Button size="sm" variant="gold" onClick={share}>
                  <Share2 className="h-4 w-4" /> Share invitation
                </Button>
              )}
              <a
                href={`mailto:?subject=${encodeURIComponent("Our Christmas photobooth 🎄")}&body=${encodeURIComponent(`${shareText}\n\n${url}`)}`}
                className="inline-flex h-9 items-center gap-2 rounded-full border border-ivory/30 px-4 text-sm text-ivory transition hover:bg-ivory/10"
              >
                <Mail className="h-4 w-4" /> Email
              </a>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
