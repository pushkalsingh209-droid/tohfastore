// app/components/BlogProductClicks.tsx
// Counts taps from a blog post through to a product page, so the owner can see
// whether the product blocks work (GA4 -> Events -> blog_product_click).
// One delegated listener around the block rather than a prop on ProductCard,
// which is shared with the catalogue and shouldn't know about the blog.
"use client";
import { sendGAEvent } from "@next/third-parties/google";

export default function BlogProductClicks({
  postSlug,
  placement,
  children,
}: {
  postSlug: string;
  placement: "marquee" | "inline" | "grid";
  children: React.ReactNode;
}) {
  return (
    <div
      onClickCapture={(e) => {
        const link = (e.target as HTMLElement).closest('a[href^="/product/"]');
        if (!link) return;
        sendGAEvent("event", "blog_product_click", {
          post_slug: postSlug,
          product_path: link.getAttribute("href"),
          placement,
        });
      }}
    >
      {children}
    </div>
  );
}
