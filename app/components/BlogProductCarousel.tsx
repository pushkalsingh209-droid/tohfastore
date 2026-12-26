// app/components/BlogProductCarousel.tsx
// The product carousel inside a blog post. Phone: one swipeable row of cards,
// the next one peeking in, sliding on by itself. Laptop: slides of six (3 x 2) with arrow buttons,
// because a mouse can't comfortably scroll sideways. One set of markup for
// both: on phones each batch wrapper is `display: contents`, so its cards join
// the single row.
"use client";
import { useEffect, useRef, useState } from "react";

// Long enough to read a name and price before the card moves on.
const AUTOPLAY_MS = 3000;
// After a shopper touches the row, leave it alone for a while.
const RESUME_AFTER_TOUCH_MS = 8000;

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

  // Auto-slide, phones only (laptops show a whole batch at once). It holds
  // still while off screen, just after a touch, while a card has keyboard
  // focus, and for anyone who has asked for reduced motion.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const phone = window.matchMedia("(max-width: 639px)");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let holdUntil = 0;

    const observer = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting), { threshold: 0.6 });
    observer.observe(el);
    const hold = () => (holdUntil = Date.now() + RESUME_AFTER_TOUCH_MS);
    el.addEventListener("pointerdown", hold);
    el.addEventListener("touchstart", hold, { passive: true });
    el.addEventListener("touchend", hold);

    const timer = window.setInterval(() => {
      if (!visible || !phone.matches || still.matches || Date.now() < holdUntil) return;
      if (el.contains(document.activeElement)) return;
      const cards = Array.from(el.querySelectorAll("a"));
      if (cards.length < 2) return;
      // Scrolls the row itself, never scrollIntoView, which would also move
      // the page under the reader.
      const end = el.scrollWidth - el.clientWidth;
      const next = cards.map((card) => card.offsetLeft - cards[0].offsetLeft).find((left) => left > el.scrollLeft + 8);
      const left = el.scrollLeft >= end - 8 || next === undefined ? 0 : Math.min(next, end);
      el.scrollTo({ left, behavior: "smooth" });
    }, AUTOPLAY_MS);

    return () => {
      window.clearInterval(timer);
      observer.disconnect();
      el.removeEventListener("pointerdown", hold);
      el.removeEventListener("touchstart", hold);
      el.removeEventListener("touchend", hold);
    };
  }, []);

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
