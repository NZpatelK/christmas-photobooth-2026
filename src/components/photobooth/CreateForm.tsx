"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, Check, Loader2, Repeat, Users, Video } from "lucide-react";
import { toBoothError, type BoothError } from "@/lib/errors";
import { POSE_PACKS, posePack as findPack } from "@/lib/poses";
import { getBoothClient } from "@/services/booth-client";
import { saveIdentity } from "@/services/identity-store";
import { Button } from "@/components/shared/Button";
import { InlineError } from "@/components/shared/Notices";
import { PrivacyPromise } from "@/components/shared/SeasonNotices";
import type { BoothMode, PosePackId } from "@/types/booth";

const MODES: { id: BoothMode; icon: typeof Video; title: string; tag: string; body: string }[] = [
  {
    id: "turns",
    icon: Repeat,
    title: "Take turns",
    tag: "2 devices · any time",
    body: "You pose now and send a link. They add their half whenever they're ready.",
  },
  {
    id: "live",
    icon: Video,
    title: "Live together",
    tag: "2 devices · same time",
    body: "See each other on camera and pose at the same moment with one shared countdown.",
  },
  {
    id: "together",
    icon: Users,
    title: "Same room",
    tag: "1 device · no link",
    body: "Couple, family or friends side by side right now — everyone poses on this device.",
  },
];

const field =
  "w-full rounded-xl border border-pine-800/15 bg-white px-4 py-3 text-base text-ink shadow-sm outline-none transition placeholder:text-ink-soft/55 focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";

const card = (active: boolean) =>
  `relative cursor-pointer rounded-2xl border bg-white transition focus-within:ring-2 focus-within:ring-gold-500/40 ${
    active
      ? "border-cranberry-500 shadow-[0_10px_30px_-18px_rgb(165_29_56/0.7)] ring-1 ring-cranberry-500"
      : "border-pine-800/12 hover:border-pine-800/30 hover:shadow-sm"
  }`;

function Step({ n, title, hint, children }: { n: number; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="px-6 py-7 sm:px-9">
      <div className="mb-4 flex items-baseline gap-3">
        <span className="grid h-7 w-7 shrink-0 translate-y-[-2px] place-items-center rounded-full bg-pine-800 text-sm font-semibold text-ivory">
          {n}
        </span>
        <div>
          <h2 className="font-display text-xl text-pine-900 sm:text-2xl">{title}</h2>
          {hint && <p className="mt-0.5 text-sm text-ink-soft">{hint}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function Selected() {
  return (
    <span className="absolute top-3 right-3 grid h-5 w-5 place-items-center rounded-full bg-cranberry-600 text-ivory">
      <Check className="h-3 w-3" strokeWidth={3} />
    </span>
  );
}

export function CreateForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [mode, setMode] = useState<BoothMode>("turns");
  const [posePack, setPosePack] = useState<PosePackId>("sweethearts");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<BoothError | null>(null);
  const together = mode === "together";
  const pack = findPack(posePack);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const identity = await getBoothClient().createSession({
        hostName: name,
        title,
        hostNote: together ? "" : note,
        mode,
        posePack,
      });
      saveIdentity(identity);
      router.push(`/booth/${identity.sessionId}`);
    } catch (err) {
      setError(toBoothError(err));
      setBusy(false);
    }
  };

  return (
    <motion.form
      onSubmit={submit}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="divide-y divide-pine-800/10 overflow-hidden rounded-[28px] border border-gold-500/25 bg-ivory/90 shadow-card backdrop-blur"
    >
      {/* 1 — how */}
      <Step n={1} title="How do you want to shoot?">
        <div role="radiogroup" aria-label="Shoot mode" className="grid gap-3 md:grid-cols-3">
          {MODES.map((m) => {
            const active = mode === m.id;
            return (
              <label key={m.id} className={`${card(active)} flex gap-4 p-4 md:flex-col md:gap-3 md:p-5`}>
                <input
                  type="radio"
                  name="mode"
                  value={m.id}
                  checked={active}
                  onChange={() => setMode(m.id)}
                  className="sr-only"
                />
                <span
                  className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${
                    active ? "bg-cranberry-600 text-ivory" : "bg-pine-800/8 text-pine-800"
                  }`}
                >
                  <m.icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 pr-6 md:pr-0">
                  <span className="block font-display text-lg leading-tight text-pine-900">{m.title}</span>
                  <span className="mt-0.5 block text-xs font-semibold tracking-wide text-cranberry-600 uppercase">
                    {m.tag}
                  </span>
                  <span className="mt-2 block text-sm leading-relaxed text-ink-soft">{m.body}</span>
                </span>
                {active && <Selected />}
              </label>
            );
          })}
        </div>
      </Step>

      {/* 2 — poses */}
      <Step n={2} title="Pick your poses" hint="A pose idea for each of your four photos — or none at all.">
        <div role="radiogroup" aria-label="Pose guides" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {POSE_PACKS.map((p) => {
            const active = posePack === p.id;
            return (
              <label key={p.id} className={`${card(active)} p-4`}>
                <input
                  type="radio"
                  name="posePack"
                  value={p.id}
                  checked={active}
                  onChange={() => setPosePack(p.id)}
                  className="sr-only"
                />
                <span className="block text-xl leading-none tracking-wider" aria-hidden>
                  {p.poses.map((x) => x.emoji).join("")}
                </span>
                <span className="mt-3 block font-medium text-pine-900">{p.name}</span>
                <span className="mt-0.5 block text-[13px] leading-snug text-ink-soft">{p.blurb}</span>
                {active && <Selected />}
              </label>
            );
          })}
        </div>

        {/* what the chosen pack will ask for */}
        <motion.ol
          key={`${posePack}-${together}`}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 grid gap-2 rounded-2xl bg-pine-800/5 p-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {pack.poses.map((p, i) => (
            <li key={i} className="flex items-center gap-2.5 text-sm text-pine-900">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white text-base shadow-sm" aria-hidden>
                {p.emoji}
              </span>
              <span>
                <span className="block text-[11px] font-semibold tracking-wide text-ink-soft uppercase">Photo {i + 1}</span>
                {posePack === "free" ? "Your choice" : (together ? p.group : p.host).title}
              </span>
            </li>
          ))}
        </motion.ol>
      </Step>

      {/* 3 — details */}
      <Step n={3} title="A few details">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-pine-900">
              {together ? "Who's in the photos?" : "Your name or nickname"}
            </label>
            <input
              id="name"
              required
              maxLength={together ? 32 : 40}
              autoComplete={together ? "off" : "given-name"}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={together ? "e.g. The Patel Family" : "e.g. Maya"}
              className={field}
            />
            <p className="mt-1.5 text-xs text-ink-soft">Shown on your photo strip.</p>
          </div>
          <div>
            <label htmlFor="title" className="mb-1.5 block text-sm font-medium text-pine-900">
              Name your photoshoot <span className="font-normal text-ink-soft">(optional)</span>
            </label>
            <input
              id="title"
              maxLength={60}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Cocoa for Two"
              className={field}
            />
            <p className="mt-1.5 text-xs text-ink-soft">Leave blank and we&rsquo;ll pick a festive one.</p>
          </div>
          {!together && (
            <div className="sm:col-span-2">
              <label htmlFor="note" className="mb-1.5 block text-sm font-medium text-pine-900">
                A secret note for them <span className="font-normal text-ink-soft">(optional)</span>
              </label>
              <textarea
                id="note"
                maxLength={280}
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Wish you were here under the mistletoe…"
                className={`${field} resize-none font-hand text-xl`}
              />
              <p className="mt-1.5 flex justify-between text-xs text-ink-soft">
                <span>Revealed when they open your invitation.</span>
                <span>{note.length}/280</span>
              </p>
            </div>
          )}
        </div>
      </Step>

      {/* submit */}
      <div className="flex flex-col gap-5 bg-white/60 px-6 py-6 sm:px-9 md:flex-row md:items-center md:justify-between">
        <PrivacyPromise className="md:max-w-md" />
        <div className="space-y-3 md:w-72 md:shrink-0">
          <InlineError error={error} />
          <Button type="submit" size="lg" className="w-full" disabled={busy || !name.trim()}>
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
            {busy
              ? "Opening the booth…"
              : mode === "live"
                ? "Open the live photobooth"
                : together
                  ? "Start our photoshoot"
                  : "Open the photobooth"}
            {!busy && <ArrowRight className="h-5 w-5" />}
          </Button>
        </div>
      </div>
    </motion.form>
  );
}
