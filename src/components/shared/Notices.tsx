"use client";

import { motion } from "framer-motion";
import { CloudSnow, Info, WifiOff } from "lucide-react";
import { BoothError, FRIENDLY_ERRORS, type BoothErrorCode } from "@/lib/errors";
import { getBoothClient } from "@/services/booth-client";
import { ButtonLink } from "./Button";

interface FriendlyErrorProps {
  /** Pass a BoothError from client code, or plain code/message from Server Components. */
  error?: BoothError;
  code?: BoothErrorCode;
  message?: string;
  action?: React.ReactNode;
}

export function FriendlyError({ error, code, message, action }: FriendlyErrorProps) {
  const f = FRIENDLY_ERRORS[error?.code ?? code ?? "unknown"] ?? FRIENDLY_ERRORS.unknown;
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-md rounded-3xl border border-gold-500/30 bg-white/80 p-8 text-center shadow-card backdrop-blur"
    >
      <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-pine-800 text-ivory">
        <CloudSnow className="h-7 w-7" />
      </div>
      <h2 className="font-display text-2xl text-pine-900">{f.title}</h2>
      <p className="mt-2 text-ink-soft">{error?.message || message || f.body}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {action}
        <ButtonLink href="/" variant="outline">
          Back home
        </ButtonLink>
      </div>
    </motion.div>
  );
}

export function InlineError({ error }: { error: BoothError | null }) {
  if (!error) return null;
  const f = FRIENDLY_ERRORS[error.code];
  return (
    <p role="alert" className="rounded-2xl border border-cranberry-500/30 bg-cranberry-500/5 px-4 py-3 text-sm text-cranberry-700">
      <strong className="font-semibold">{f.title}.</strong> {error.message || f.body}
    </p>
  );
}

export function OfflineBanner({ online }: { online: boolean }) {
  if (online) return null;
  return (
    <div role="status" className="fixed inset-x-0 top-0 z-50 flex items-center justify-center gap-2 bg-cranberry-700 px-4 py-2 text-sm text-ivory">
      <WifiOff className="h-4 w-4" /> You&rsquo;re offline — we&rsquo;ll reconnect to the North Pole automatically.
    </div>
  );
}

export function DemoModeBanner() {
  if (getBoothClient().mode !== "local") return null;
  return (
    <div className="mx-auto mb-4 flex max-w-3xl items-start gap-2 rounded-2xl border border-gold-500/40 bg-gold-300/20 px-4 py-3 text-sm text-ink">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
      <p>
        <strong>Demo mode:</strong> Supabase isn&rsquo;t connected, so invitations only work in{" "}
        <em>this browser</em> (open the link in a new tab). To photograph together across devices, add your Supabase
        keys — see <code className="rounded bg-white/70 px-1">README.md</code>.
      </p>
    </div>
  );
}
