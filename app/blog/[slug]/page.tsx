// app/blog/[slug]/page.tsx
// One blog post. force-dynamic over unstable_cache'd reads, same reasoning
// as /guides/[slug] and /blog's own index. Mobile-first: a single narrow
// reading column (max-w-2xl) rather than the guides page's max-w-7xl
// product-grid width -- this is prose, not a catalog section.
export const dynamic = "force-dynamic";

import { Fragment } from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getBlogPostBySlug, getApprovedBlogPosts, getBlogRelatedProducts } from "@/app/utils/storeQueries";
import { splitParagraphs, keywordsToHashtags, isHeading, readingMinutes } from "@/app/utils/blogContent";
import { DEFAULT_OG_IMAGE } from "@/app/utils/seo";
import { productHref } from "@/app/utils/slug";
import BlogPostGallery from "@/app/components/BlogPostGallery";
import ProductCard from "@/app/components/ProductCard";
import ShareButtons from "@/app/components/ShareButtons";
import BlogInstagramPostGenerator from "@/app/components/BlogInstagramPostGenerator";
import { isSolemnStory } from "@/app/utils/festivals";
import BlogProductClicks from "@/app/components/BlogProductClicks";
import BlogProductCarousel from "@/app/components/BlogProductCarousel";
import PriceDisplay from "@/app/components/PriceDisplay";

// Cards per carousel slide on a laptop, and the minimum the carousel holds.
const BATCH_SIZE = 6;

// A writer's own title ("Dakshina Kali") often isn't what ranks best in
// search -- meta_title/meta_description (migration 0067) let an admin set
// a better-optimised <title>/description in the Blog tab without touching
// the post's own on-page heading; both fall back to the same
// auto-generated versions this page always used when left blank.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);
  if (!post) return { title: "Post Not Found | TOHFA" };
  // unstable_cache can hand back an entry written before migration 0068 (up to
  // 24h after a deploy), which has no `keywords` field -- default it here, at the
  // read site, instead of crashing the whole post page on `.length`.
  const keywords = post.keywords ?? [];
  const title = post.meta_title || `${post.title} | TOHFA Blog`;
  const description = post.meta_description || post.excerpt;
  return {
    title,
    description,
    // Google ignores <meta keywords>, but Bing and some other crawlers still
    // read it and it costs nothing; the on-page keyword block below is what
    // carries the real signal for readers and for sharing.
    ...(keywords.length > 0 ? { keywords: keywords } : {}),
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      title,
      description,
      url: `https://tohfaonline.com/blog/${post.slug}`,
      images: [{ url: post.cover_image_url, width: DEFAULT_OG_IMAGE.width, height: DEFAULT_OG_IMAGE.height, alt: post.title }],
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [post, allPosts] = await Promise.all([getBlogPostBySlug(slug), getApprovedBlogPosts()]);
  if (!post) notFound();
  const keywords = post.keywords ?? []; // see generateMetadata: stale cache entries lack it

  const paragraphs = splitParagraphs(post.body);

  // The carousel after the second paragraph (where most readers still are)
  // always holds a full batch of six: the admin-linked pieces first, in-stock
  // ahead of sold-out, then related ones, tagged so the two aren't confused.
  const linked = post.linkedProducts ?? [];
  const spaces = isSolemnStory(post.slug)
    ? 0
    : Math.max(1, Math.ceil(linked.length / BATCH_SIZE)) * BATCH_SIZE - linked.length;
  const related = await getBlogRelatedProducts(post, spaces);
  const inlineProducts = [
    ...[...linked].sort((a, b) => Number((b.inventory ?? 0) > 0) - Number((a.inventory ?? 0) > 0)),
    ...related,
  ];
  const relatedIds = new Set(related.map((p) => p.id));
  // Headings in long posts get jump links; the carousel never separates a
  // heading from the text under it.
  const headings = new Set(paragraphs.flatMap((para, i) => (isHeading(para, paragraphs[i + 1]) ? [i] : [])));
  let inlineAfter = Math.min(1, paragraphs.length - 1);
  while (headings.has(inlineAfter) && inlineAfter < paragraphs.length - 1) inlineAfter++;
  // The full cards under the article stay "what's in this post"; a post with
  // nothing linked shows the related ones there instead.
  const shopProducts = linked.length > 0 ? linked : related;
  const shopHeading =
    linked.length === 0 ? "You May Also Like" : linked.length > 1 ? "Shop the Pieces in This Post" : "Shop This Piece";

  // Same category first (the more relevant signal when one exists), then
  // fills with the most recent other posts -- always excluding this one.
  // Real internal links between posts, not just the /blog index, which
  // search engines weigh as a relevance/crawl-depth signal.
  const others = allPosts.filter((p) => p.id !== post.id);
  const sameCategory = post.category ? others.filter((p) => p.category === post.category) : [];
  const relatedPosts = [...sameCategory, ...others.filter((p) => !sameCategory.includes(p))].slice(0, 3);

  const articleJsonLd = {
    "@context": "https://schema.org",
    // BlogPosting is the more specific schema.org subtype of Article for a
    // /blog post (guides under /guides stay plain Article).
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    image: [post.cover_image_url],
    author: { "@type": "Person", name: post.author_name },
    datePublished: post.published_at || post.created_at,
    // Only meaningfully different from datePublished once an admin edits
    // an already-live post -- Google's own guidance is to include this
    // whenever content can change after first publishing.
    dateModified: post.moderated_at || post.published_at || post.created_at,
    isPartOf: { "@type": "WebSite", name: "TOHFA", url: "https://tohfaonline.com" },
    publisher: { "@type": "Organization", name: "TOHFA" },
    mainEntityOfPage: `https://tohfaonline.com/blog/${post.slug}`,
    ...(keywords.length > 0 ? { keywords: keywords.join(", ") } : {}),
    // Connects this Article to the real Product entities it references
    // (each product page already carries its own full schema.org Product
    // markup) -- only present when the post has linked products.
    ...(post.linkedProducts && post.linkedProducts.length > 0
      ? {
          mentions: post.linkedProducts.map((p) => ({
            "@type": "Product",
            name: p.name,
            url: `https://tohfaonline.com${productHref(p)}`,
          })),
        }
      : {}),
  };
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://tohfaonline.com/" },
      { "@type": "ListItem", position: 2, name: "Blog", item: "https://tohfaonline.com/blog" },
      { "@type": "ListItem", position: 3, name: post.title, item: `https://tohfaonline.com/blog/${post.slug}` },
    ],
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd).replace(/</g, "\\u003c") }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, "\\u003c") }}
      />

      <nav className="text-[11px] text-faint mb-6" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-link">Home</Link>
        <span className="mx-2">/</span>
        <Link href="/blog" className="hover:text-link">Blog</Link>
        <span className="mx-2">/</span>
        <span className="text-faint">{post.title}</span>
      </nav>

      <header className="mb-6">
        {post.category && (
          <span className="text-link uppercase tracking-[0.3em] text-[10px] sm:text-xs font-semibold block mb-3">
            {post.category}
          </span>
        )}
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-serif text-fg tracking-wide mb-3">
          {post.title}
        </h1>
        <p className="text-xs text-faint">
          by {post.author_name}
          {post.published_at && (
            <> &middot; {new Date(post.published_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</>
          )}
          {" "}&middot; {readingMinutes(post.body)} min read
        </p>
      </header>

      {/* Same pieces as the carousel further down, on the site's shared ticker
          (.offer-ticker in globals.css): pauses on hover or keyboard focus and
          stands still, wrapped, under reduced motion. The second copy only
          makes the loop seamless, so it's hidden from keyboard and screen
          readers. */}
      {inlineProducts.length > 0 && (
        <BlogProductClicks postSlug={post.slug} placement="marquee">
          <div className="mb-6 rounded-xl bg-gradient-to-b from-surface to-accent-soft shadow-[0_4px_0_var(--accent-soft-border),var(--shadow-lg)]">
          <nav
            aria-label="Products for this post"
            data-blog-marquee
            className="offer-ticker offer-ticker--pause-on-hover"
          >
            <div className="offer-ticker-track" style={{ animationDuration: `${inlineProducts.length * 7}s` }}>
              {[false, true].map((copy) => (
                <div key={String(copy)} className="offer-ticker-seq" aria-hidden={copy || undefined}>
                  {inlineProducts.map((product) => (
                    <Link
                      key={product.id}
                      href={productHref(product)}
                      tabIndex={copy ? -1 : undefined}
                      className="inline-flex items-center gap-2 px-4 py-3 text-sm text-fg hover:text-link"
                    >
                      <span className="text-accent" aria-hidden="true">&#9670;</span>
                      <span className="font-serif">{product.name}</span>
                      <PriceDisplay
                        price={Number(product.price)}
                        category={product.category}
                        className="text-link font-bold font-mono text-sm"
                        showBadge={false}
                      />
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          </nav>
          </div>
        </BlogProductClicks>
      )}

      <div className="space-y-2 mb-8">
        <ShareButtons title={post.title} message={`Check out "${post.title}" on the TOHFA blog`} />
        <BlogInstagramPostGenerator post={{ slug: post.slug, title: post.title, excerpt: post.excerpt, keywords: keywords }} />
      </div>

      {headings.size >= 3 && (
        <details className="mb-8 rounded-xl bg-surface shadow p-4">
          <summary className="cursor-pointer text-sm font-semibold text-link">In this article</summary>
          <ul className="mt-3 space-y-1">
            {[...headings].map((i) => (
              <li key={i}>
                <a href={`#part-${i}`} className="block py-1 text-sm text-muted hover:text-link">{paragraphs[i]}</a>
              </li>
            ))}
          </ul>
        </details>
      )}

      <BlogPostGallery coverUrl={post.cover_image_url} images={post.images} title={post.title}>
        <div className="space-y-4 mb-10">
          {paragraphs.map((para, i) => (
            <Fragment key={i}>
              {headings.has(i) ? (
                <h2 id={`part-${i}`} className="scroll-mt-24 pt-3 text-lg font-serif text-fg">{para}</h2>
              ) : (
                <p className="text-sm sm:text-base text-muted leading-relaxed">
                  {para}
                </p>
              )}
              {i === inlineAfter && inlineProducts.length > 0 && (
                <BlogProductClicks postSlug={post.slug} placement="inline">
                  <BlogProductCarousel label="Products for this post" batchSize={BATCH_SIZE}>
                    {inlineProducts.map((product) => (
                      <Link
                        key={product.id}
                        href={productHref(product)}
                        // Fixed height so every card matches, whatever the
                        // name length or tag.
                        className="flex h-32 w-[78%] sm:w-auto shrink-0 snap-start items-center gap-3 sm:gap-2 card-lift overflow-hidden bg-gradient-to-b from-surface to-surface-2 rounded-xl p-3 sm:p-2.5 shadow-[0_4px_0_var(--accent-soft-border),var(--shadow-lg)]"
                      >
                        {(product.thumb_url || product.image_url) && (
                          <span className="relative shrink-0 w-16 h-16 sm:w-14 sm:h-14 rounded overflow-hidden bg-surface-2">
                            <Image
                              src={product.thumb_url || product.image_url || ""}
                              alt={product.name ?? ""}
                              fill
                              sizes="64px"
                              className="object-cover"
                            />
                          </span>
                        )}
                        <span className="flex-1 min-w-0">
                          {relatedIds.has(product.id) && (
                            <span className="block text-[9px] uppercase tracking-wider font-semibold text-faint">Related</span>
                          )}
                          <span className="text-sm leading-snug font-serif text-fg line-clamp-2">{product.name}</span>
                          <PriceDisplay
                            price={Number(product.price)}
                            category={product.category}
                            className="text-link font-bold font-mono text-base"
                            showBadge={false}
                          />
                        </span>
                      </Link>
                    ))}
                  </BlogProductCarousel>
                </BlogProductClicks>
              )}
            </Fragment>
          ))}
        </div>
      </BlogPostGallery>

      {shopProducts.length > 0 && (
        <div className="mb-10 rounded-2xl bg-gradient-to-b from-surface to-accent-soft p-3 sm:p-5 shadow-xl">
          <h2 className="text-lg font-serif text-fg mb-4">{shopHeading}</h2>
          <BlogProductClicks postSlug={post.slug} placement="grid">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {shopProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </BlogProductClicks>
        </div>
      )}

      {keywords.length > 0 && (
        <div className="mb-10">
          <p className="text-[10px] uppercase tracking-wider font-semibold text-faint mb-2">Keywords</p>
          <ul className="flex flex-wrap gap-2 mb-3">
            {keywords.map((keyword) => (
              <li
                key={keyword}
                className="text-xs text-muted bg-surface-2 border border-border rounded-full px-3 py-1"
              >
                {keyword}
              </li>
            ))}
          </ul>
          <p className="text-xs text-faint leading-relaxed break-words">
            {keywordsToHashtags(keywords).join(" ")}
          </p>
        </div>
      )}

      {relatedPosts.length > 0 && (
        <div className="mb-10 border-t border-border pt-10">
          <h2 className="text-lg font-serif text-fg mb-5">More From the Blog</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {relatedPosts.map((related) => (
              <Link
                key={related.id}
                href={`/blog/${related.slug}`}
                className="block bg-surface border border-border rounded-lg overflow-hidden shadow-sm hover:border-accent-soft-border hover:shadow transition"
              >
                <div className="relative w-full aspect-[4/3] bg-surface-2">
                  <Image
                    src={related.thumb_url || related.cover_image_url}
                    alt={related.title}
                    fill
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="object-cover"
                  />
                </div>
                <div className="p-3">
                  <h3 className="text-sm font-serif text-fg line-clamp-2">{related.title}</h3>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="text-center border-t border-border pt-10">
        <Link
          href="/blog"
          className="inline-block px-6 py-3 rounded border border-border-strong text-muted text-xs font-semibold uppercase tracking-wider hover:bg-surface-2 transition"
        >
          Back to the blog
        </Link>
      </div>
    </div>
  );
}
