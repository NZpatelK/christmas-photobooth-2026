import Link from "next/link";

/** Site-wide footer with the brand and copyright notice. */
export function SiteFooter() {
  return (
    <footer className="border-t border-gold-500/20 bg-pine-950 text-ivory/70">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-7 text-sm sm:px-8 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="font-display text-base text-ivory">Santa Photobooth</p>
          <p className="mt-0.5 text-xs">
            © 2026 Karan Patel NZ. All rights reserved. The Santa Photobooth name, design, artwork and code may not be
            copied or reused without permission.
          </p>
        </div>
        <nav aria-label="Footer" className="flex shrink-0 flex-wrap gap-x-5 gap-y-1">
          <Link href="/" className="hover:text-ivory">Home</Link>
          <Link href="/create" className="hover:text-ivory">Start a photoshoot</Link>
          <Link href="/terms" className="hover:text-ivory">Terms &amp; privacy</Link>
        </nav>
      </div>
    </footer>
  );
}
