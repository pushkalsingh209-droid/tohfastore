// app/components/BlogProductCarousel.tsx
// The product carousel inside a blog post. Phone: one swipeable row of cards,
// the next one peeking in. Laptop: slides of six (3 x 2) with arrow buttons,
// because a mouse can't comfortably scroll sideways. One set of markup for
// both: on phones each batch wrapper is `display: contents`, so its cards join
// the single row.
"use client";
import { useRef, useState } from "react";

export default function BlogProductCarousel({
  label,
  batchSize,
  children,
}: {
  label: string;
  batchSize: number;
  children: React.ReactNode[];
}) {
  const track = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  const batches: React.ReactNode[][] = [];
  for (let i = 0; i < children.length; i += batchSize) batches.push(children.slice(i, i + batchSize));

  const go = (next: number) => {
    const el = track.current;
    if (el) el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
  };

  return (
    <section aria-label={label} data-blog-carousel className="rounded-2xl bg-gradient-to-b from-surface to-accent-soft p-2 sm:p-3 shadow-xl">
      <p className="mb-2 px-1.5 pt-1 text-xs font-semibold uppercase tracking-[0.2em] text-link">Shop these pieces</p>
      <div
        ref={track}
        onScroll={(e) => setPage(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex gap-3 sm:gap-0 overflow-x-auto snap-x snap-mandatory scroll-px-1.5 px-1.5 pt-1 pb-4 sm:p-0 sm:[scrollbar-width:none]"
      >
        {batches.map((batch, i) => (
          <div key={i} className="contents sm:grid sm:grid-cols-3 sm:content-start sm:gap-3 sm:px-1.5 sm:pt-1 sm:pb-3 sm:w-full sm:shrink-0 sm:snap-start">
            {batch}
          </div>
        ))}
      </div>
      {batches.length > 1 && (
        <div className="hidden sm:flex items-center justify-end gap-3 mt-3 text-xs text-faint">
          <button type="button" onClick={() => go(page - 1)} disabled={page === 0} aria-label="Previous products" className="w-8 h-8 rounded border border-border-strong text-muted hover:bg-surface-2 transition disabled:opacity-40">
            &larr;
          </button>
          <span>{page + 1} / {batches.length}</span>
          <button type="button" onClick={() => go(page + 1)} disabled={page === batches.length - 1} aria-label="Next products" className="w-8 h-8 rounded border border-border-strong text-muted hover:bg-surface-2 transition disabled:opacity-40">
            &rarr;
          </button>
        </div>
      )}
    </section>
  );
}
