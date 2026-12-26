// app/components/StorefrontPage.tsx
// Shared between app/page.tsx (unfiltered "/") and
// app/collections/[category]/page.tsx ("/collections/<slug>") -- the two
// routes differ only in how they arrive at `category` (query param
// redirected away from vs. a path segment resolved from the slug), so the
// actual data-fetching and rendering lives here once instead of twice.
import type { Metadata } from "next";
import CatalogSection from "@/app/components/CatalogSection";
import CategorySlider from "@/app/components/CategorySlider";
import BestsellersStrip from "@/app/components/BestsellersStrip";
import TestimonialsStrip from "@/app/components/TestimonialsStrip";
import HeroProductRotator from "@/app/components/HeroProductRotator";
import PromoBanner from "@/app/components/PromoBanner";
import RecentlyViewedStrip from "@/app/components/RecentlyViewedStrip";
import OrnamentDivider from "@/app/components/OrnamentDivider";
import ShopByDeity from "@/app/components/ShopByDeity";
import ExitIntentPopup from "@/app/components/LazyExitIntentPopup";
import Breadcrumbs from "@/app/components/Breadcrumbs";
import { PAGE_SIZE_OPTIONS } from "@/app/utils/pagination";
import { getCategoryContent } from "@/app/utils/categoryContent";
import { getCategoryFaqs } from "@/app/utils/categoryFaqs";
import RelatedGuides from "@/app/components/RelatedGuides";
import CategoryFaqSection from "@/app/components/CategoryFaqSection";
import { getCategorySliderItems } from "@/app/utils/categorySliderItems";
import {
  getCatalogPage,
  getHiddenCategoryNames,
  getPublicCoupons,
  filterLivePublicCoupons,
  getTotalProductCount,
  getBestsellers,
  getTestimonials,
  getSiteSettings,
  getCategoryDefaultPageSize,
  getActiveLabelNames,
  getCategoryImage,
} from "@/app/utils/storeQueries";
import { productHref, categoryHref } from "@/app/utils/slug";
import { DEFAULT_OG_IMAGE } from "@/app/utils/seo";

export interface StorefrontFilters {
  page?: string;
  pageSize?: string;
  label?: string;
  sort?: string;
  stock?: string;
}

export async function getStorefrontMetadata(category: string): Promise<Metadata> {
  const content = category ? getCategoryContent(category) : null;
  const canonical = categoryHref(category);

  // The homepage sets no openGraph of its own at all, so it inherits the
  // root layout's (title/siteName/type/default image) untouched -- there's
  // no single representative product to show instead.
  if (!category) {
    return {
      title: "TOHFA | Crafted Traditions, Timeless Gifts",
      description:
        "Exquisite handcrafted brass decor, vintage utensils, and premium corporate gifting items -- plus pocket temples, pan stands, board games, polyresin decor, and UV resin earrings.",
      alternates: { canonical },
    };
  }

  // Metadata merges shallowly between layout and page (see DEFAULT_OG_IMAGE's
  // comment) -- a category page below always sets its own "openGraph", so it
  // must supply a real image itself rather than counting on the layout's
  // default to show through.
  const categoryImage = await getCategoryImage(category);
  const images = [categoryImage ? { url: categoryImage } : DEFAULT_OG_IMAGE];

  if (!content) {
    // A category with no hand-written copy (a newly added one) still gets its
    // own title/description rather than the homepage's -- a duplicate of the
    // homepage's title on every such collection page competes with it in
    // search. Written copy in categoryContent.ts is better; this is the floor.
    const title = `${category} -- Handcrafted Collection | TOHFA`;
    const description = `Shop TOHFA's ${category} collection -- handcrafted pieces for the home, puja and gifting.`;
    return {
      title,
      description,
      alternates: { canonical },
      openGraph: { title, description, images },
    };
  }

  return {
    title: content.metaTitle,
    description: content.metaDescription,
    alternates: { canonical },
    openGraph: {
      title: content.metaTitle,
      description: content.metaDescription,
      images,
    },
  };
}

export default async function StorefrontPage({
  category,
  filters,
}: {
  category: string;
  filters: StorefrontFilters;
}) {
  const requestedPage = Math.max(1, Number(filters.page) || 1);
  const label = filters.label || "";
  // "sequence" (admin-controlled display_order) is the true default --
  // "newest" is now a distinct, explicit choice rather than the fallback,
  // so people can still browse by recency without losing the admin's
  // curated ordering as the default view.
  const sort = ["newest", "price_asc", "price_desc", "name_asc", "name_desc"].includes(filters.sort || "") ? (filters.sort as string) : "sequence";
  const inStockOnly = filters.stock === "in";
  const categoryContent = category ? getCategoryContent(category) : null;

  const [hiddenCategories, rawPublicCoupons, categorySliderItems, totalProductCount, bestsellers, testimonials, siteSettings, categoryPageSize, activeLabels] = await Promise.all([
    getHiddenCategoryNames(),
    getPublicCoupons(),
    getCategorySliderItems(),
    getTotalProductCount(),
    category ? Promise.resolve([]) : getBestsellers(8),
    category ? Promise.resolve([]) : getTestimonials(10),
    getSiteSettings(),
    category ? getCategoryDefaultPageSize(category) : Promise.resolve(null),
    getActiveLabelNames(),
  ]);

  // Priority: an explicit visitor choice (the page-size selector) always
  // wins; otherwise a category's own override; otherwise the site-wide
  // admin default.
  const defaultPageSize = categoryPageSize ?? siteSettings.defaultPageSize;
  const pageSize = PAGE_SIZE_OPTIONS.includes(Number(filters.pageSize)) ? Number(filters.pageSize) : defaultPageSize;

  const { products, count, page } = await getCatalogPage(requestedPage, pageSize, category, sort, hiddenCategories, inStockOnly, label);

  // categorySliderItems already has one entry per distinct category with
  // products, so the filter dropdown's list can be derived from it instead
  // of running a second query for the same information.
  const categories = categorySliderItems.map((item) => item.name);
  const publicCoupons = filterLivePublicCoupons(rawPublicCoupons);
  // This is an async Server Component -- it renders once per request on the
  // server and never hydrates, so a random pick here is a deliberate
  // per-request rotation of the hero (when no category is selected), not a
  // hydration hazard. react-hooks/purity can't tell RSC from client render.
  // eslint-disable-next-line react-hooks/purity
  const heroRandomIndex = Math.floor(Math.random() * categorySliderItems.length);
  // Only the unfiltered homepage renders the full photo hero now (category
  // pages get the slim header below) -- so this no longer needs to pin to
  // the active category, just pick one at random per request.
  const heroProduct = categorySliderItems.length > 0 ? categorySliderItems[heroRandomIndex] : null;

  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: categoryContent ? categoryContent.heading : "TOHFA Signature Collection",
    itemListElement: products.map((product, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: `https://tohfaonline.com${productHref(product)}`,
      name: product.name,
      image: product.image_url || undefined,
    })),
  };

  const breadcrumbJsonLd = category
    ? {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://tohfaonline.com/" },
          {
            "@type": "ListItem",
            position: 2,
            name: categoryContent?.heading || category,
            item: `https://tohfaonline.com${categoryHref(category)}`,
          },
        ],
      }
    : null;

  // Tells Google this URL is a category listing page (not a product or an
  // article); the ItemList above is the list itself. Category pages only --
  // the homepage is not a collection.
  const collectionJsonLd = category
    ? {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: categoryContent?.heading || category,
        description: categoryContent?.metaDescription || undefined,
        url: `https://tohfaonline.com${categoryHref(category)}`,
        isPartOf: { "@type": "WebSite", name: "TOHFA", url: "https://tohfaonline.com" },
      }
    : null;

  return (
    <div className="bg-bg min-h-screen flex flex-col justify-between transition-colors">
      {collectionJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
        />
      )}
      {/* Structured data so search engines can read the current listing as a
          proper product list, not just a page of text/images. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }}
      />
      {breadcrumbJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
        />
      )}
      <PromoBanner coupons={publicCoupons} />

      {/* MAIN LAYOUT WRAPPER CONTROLLER NODE */}
      <div>
        {/* Hero Banner -- homepage only. A category page gets the slim
            header below instead: repeating this full photo/CTA/stats
            treatment on every /collections/<slug> added real mobile scroll
            distance for a shopper who's often just clicked a category from
            this exact hero's own rail. Decision + alternatives considered:
            docs/category-hero-decision.html (2026-09-11). */}
        {!category && (
          <section className="hero-glow bg-gradient-to-r from-stone-900 via-amber-900 to-[#3d1113] text-white relative overflow-hidden">
            <div className="max-w-7xl mx-auto px-6 py-16 md:py-24 relative z-10 grid md:grid-cols-2 gap-10 md:gap-16 items-center">
              <div className="text-center md:text-left hero-fade-up">
                <span className="text-footer-accent uppercase tracking-[0.3em] text-xs font-semibold block mb-3">
                  Timeless Indian Craftsmanship
                </span>
                <h1 className="t-display font-serif mb-6">
                  Handcrafted Brass, and Everything Around It
                </h1>
                <p className="text-white/80 text-base md:text-lg font-light max-w-xl mx-auto md:mx-0 mb-8">
                  Our roots are in premium lightweight brass -- statement décor, idols, and corporate gifts -- alongside pocket temple and pan-stand photo frames, board games, polyresin statues, and handmade resin jewelry, each crafted with its own care.
                </p>

                <div className="flex flex-col sm:flex-row items-center md:items-start justify-center md:justify-start gap-3 mb-8">
                  <a
                    href="#signature-collection"
                    className="inline-flex items-center justify-center bg-accent hover:bg-accent-hover text-accent-fg text-xs uppercase tracking-wider font-bold px-6 py-3.5 rounded shadow transition active:scale-[0.99] w-full sm:w-auto"
                  >
                    Shop Now
                  </a>
                  {categorySliderItems.length > 0 && (
                    <a
                      href="#shop-by-category"
                      className="inline-flex items-center justify-center gap-2 bg-amber-400/15 hover:bg-amber-400/25 border border-accent-soft-border/60 hover:border-accent-soft-border text-accent-fg text-xs uppercase tracking-wider font-bold px-6 py-3.5 rounded-full shadow-[0_0_0_1px_rgba(251,191,36,0.15)] hover:shadow-[0_0_20px_-2px_rgba(251,191,36,0.5)] transition active:scale-[0.99] w-full sm:w-auto"
                    >
                      {/* A grid glyph reads as "categories" faster than words do,
                          and the count below turns a vague "browse" ask into a
                          concrete promise -- both proven to pull more clicks
                          than an unlabeled ghost button ever will. */}
                      <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="3" y="3" width="7" height="7" rx="1.5" />
                        <rect x="14" y="3" width="7" height="7" rx="1.5" />
                        <rect x="3" y="14" width="7" height="7" rx="1.5" />
                        <rect x="14" y="14" width="7" height="7" rx="1.5" />
                      </svg>
                      Explore {categorySliderItems.length} Categories
                      {/* Bounces toward the section this link actually scrolls
                          to -- a motion cue tied to real behavior, not just
                          decoration -- and stops for anyone who's asked their
                          OS to reduce motion. */}
                      <svg className="w-3.5 h-3.5 flex-shrink-0 animate-bounce motion-reduce:animate-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                    </a>
                  )}
                </div>

                {totalProductCount > 0 && (
                  <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-5 gap-y-2 text-white/70 text-[11px] uppercase tracking-wider font-mono">
                    <span className="inline-flex items-center gap-1.5">
                      <svg className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6M12 2v13m0 0l4-4m-4 4l-4-4" />
                      </svg>
                      {totalProductCount}+ Handcrafted Pieces
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <svg className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 16V7a1 1 0 0 1 1-1h9v10H4a1 1 0 0 1-1-1z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13 10h4l3 3v3h-7v-6z" />
                        <circle cx="7" cy="18" r="1.6" /><circle cx="17" cy="18" r="1.6" />
                      </svg>
                      Pan-India Delivery
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <svg className="w-3.5 h-3.5 text-amber-500 flex-shrink-0 fill-current" viewBox="0 0 24 24">
                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.713-1.457L0 24zm6.59-4.846c1.66.986 3.296 1.489 4.974 1.49 5.405 0 9.811-4.366 9.815-9.736.002-2.599-1.002-5.045-2.83-6.876C16.718 2.2 14.28 1.2 11.999 1.2c-5.41 0-9.821 4.366-9.825 9.736a9.617 9.617 0 0 0 1.503 5.123L2.68 20.2l4.411-1.154z" />
                      </svg>
                      WhatsApp Support
                    </span>
                  </div>
                )}
              </div>

              {heroProduct && (
                <div className="hero-fade-up-delayed">
                  <HeroProductRotator items={categorySliderItems} />
                </div>
              )}
            </div>
            <div className="absolute inset-0 opacity-[0.14] bg-[radial-gradient(#d97706_1px,transparent_1px)] [background-size:16px_16px]"></div>
          </section>
        )}

        {/* Slim category header -- breadcrumb + H1 + (when this category has
            hand-written SEO copy) its intro sentence, clamped to 2 lines.
            Keeps every /collections/<slug> a unique, indexable page without
            repeating the homepage's full hero treatment. `intro` (not the
            shorter `tagline`) is what's shown here on purpose: it's the
            substantive per-category sentence also used nowhere else on the
            page, so dropping it in favour of the terser tagline would have
            quietly thinned each category page's visible/crawlable copy
            (docs/category-hero-decision.html "Will SEO be impacted" note,
            2026-09-11) -- line-clamp is a visual truncation only, the full
            text stays in the DOM either way. Mobile-first: tight padding
            and a small heading by default, both step up from sm:. */}
        {category && (
          <div className="bg-surface-2 border-b border-border">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6">
              <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: categoryContent?.heading || category }]} />
              <h1 className="mt-2 t-title font-serif text-fg">
                {categoryContent ? categoryContent.heading : category}
              </h1>
              {categoryContent && (
                <p className="mt-1.5 text-xs sm:text-sm text-muted max-w-2xl line-clamp-2">
                  {categoryContent.intro}
                </p>
              )}
            </div>
          </div>
        )}

        <CategorySlider items={categorySliderItems} priorityFirst />

        {!category && <ShopByDeity />}

        <div id="shop">
          <CatalogSection
            products={products}
            count={count}
            page={page}
            pageSize={pageSize}
            categories={categories}
            category={category}
            labels={activeLabels}
            label={label}
            sort={sort}
            inStockOnly={inStockOnly}
            heading={categoryContent?.heading}
            revealBatchSize={siteSettings.catalogRevealBatchSize}
          />
        </div>

        {/* Category FAQs (already shown on product pages) -- real, crawlable
            answers on the page that targets the category's own search terms.
            No FAQPage JSON-LD on purpose: Google limits FAQ rich results to
            authoritative government/health sites, so the markup would add
            nothing for a store. */}
        {category && getCategoryFaqs(category).length > 0 && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-10">
            <CategoryFaqSection category={category} faqs={getCategoryFaqs(category)} />
          </div>
        )}

        {category && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-10">
            <RelatedGuides category={category} />
          </div>
        )}

        {bestsellers.length > 0 && (
          <>
            <OrnamentDivider />
            <BestsellersStrip items={bestsellers} />
          </>
        )}

        {testimonials.length > 0 && (
          <>
            <OrnamentDivider />
            <TestimonialsStrip items={testimonials} />
          </>
        )}

        <RecentlyViewedStrip />
      </div>

      {/* Homepage-only, per the backlog item's own spec (IMPROVEMENTS.md
          #10) -- ships OFF (see useNewsletterPopupSettings) until the
          owner explicitly enables it in Settings. */}
      {!category && <ExitIntentPopup />}

      {/* MANDATORY COMPLIANCE LINK FOOTER SECTION */}
      <footer className="bg-footer-bg text-footer-fg text-xs py-8 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div>
            <p className="font-serif text-white tracking-widest text-sm font-bold">TOHFA</p>
            <p className="text-[10px] text-footer-fg/70 mt-1">© 2026 tohfaonline.com. All Rights Reserved.</p>
          </div>

          {/* Public links verified during gateway inspections */}
          <div className="flex flex-wrap justify-center gap-6 text-[11px] uppercase tracking-wider font-medium text-footer-fg">
            <a href="/terms" className="hover:text-footer-accent transition">Terms & Conditions</a>
            <a href="/privacy" className="hover:text-footer-accent transition">Privacy Policy</a>
            <a href="/refunds" className="hover:text-footer-accent transition">Refund & Cancellation</a>
            <a href="/contact" className="hover:text-footer-accent transition">Contact Us</a>
            <a href="/faq" className="hover:text-footer-accent transition">FAQ</a>
            <a href="/track" className="hover:text-footer-accent transition">Track Your Order</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
