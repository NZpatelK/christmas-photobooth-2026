"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";

/** Accepts a full invitation link or just the code, and opens the join page. */
export function JoinForm() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const m = value.trim().match(/(?:join\/)?([a-z0-9]{8,32})\/?$/i);
    if (!m) {
      setError("That doesn't look like an invitation link. It should end with /join/ followed by a code.");
      return;
    }
    router.push(`/join/${m[1].toLowerCase()}`);
  };

  return (
    <form onSubmit={submit} className="w-full max-w-lg">
      <label htmlFor="invite" className="sr-only">
        Invitation link or code
      </label>
      <div className="flex rounded-full border border-pine-800/20 bg-white p-1.5 shadow-card focus-within:ring-2 focus-within:ring-gold-500">
        <input
          id="invite"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError("");
          }}
          placeholder="Paste your invitation link"
          className="min-w-0 flex-1 bg-transparent px-4 text-[15px] outline-none placeholder:text-ink-soft/60"
        />
        <button
          type="submit"
          className="inline-flex h-11 items-center gap-2 rounded-full bg-pine-800 px-5 text-sm font-medium text-ivory transition hover:bg-pine-700"
        >
          Join <ArrowRight className="h-4 w-4" />
        </button>
      </div>
      {error && <p className="mt-2 px-4 text-sm text-cranberry-600">{error}</p>}
    </form>
  );
}
