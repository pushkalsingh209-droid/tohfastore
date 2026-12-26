// app/product/[id]/page.tsx
import { cache } from "react";
import Link from "next/link";
import { unstable_cache } from "next/cache";
import type { Metadata } from "next";
import { supabaseAdmin as supabase } from "@/app/utils/supabaseAdmin";
import ProductGallery from "@/app/components/ProductGallery";
import AddToCartButton from "@/app/components/AddToCartButton";
import WishlistButton from "@/app/components/WishlistButton";
import NotifyWhenInStockButton from "@/app/components/NotifyWhenInStockButton";
import StickyAddToCartBar from "@/app/components/StickyAddToCartBar";
import SizeGuide from "@/app/components/SizeGuide";
import ShareButtons from "@/app/components/ShareButtons";
import InstagramPostGenerator from "@/app/components/InstagramPostGenerator";
import InstagramReelGenerator from "@/app/components/InstagramReelGenerator";
import ReviewForm from "@/app/components/ReviewForm";
import RelatedGuides from "@/app/components/RelatedGuides";
import CategoryFaqSection from "@/app/components/CategoryFaqSection";
import SocialProofBadge from "@/app/components/SocialProofBadge";
import UgcSubmissionForm from "@/app/components/UgcSubmissionForm";
import UgcHighlights from "@/app/components/UgcHighlights";
import RecordProductView from "@/app/components/RecordProductView";
import BackToCollectionsLink from "@/app/components/BackToCollectionsLink";
import Breadcrumbs from "@/app/components/Breadcrumbs";
import TrustBadges from "@/app/components/TrustBadges";
import RecentViewersNoteLive from "@/app/components/RecentViewersNoteLive";
import RecentlyViewedStrip from "@/app/components/RecentlyViewedStrip";
import { LiveStockProvider, LiveStockStatusBadge } from "@/app/components/LiveStock";
import CategorySlider from "@/app/components/CategorySlider";
import BestsellersStrip from "@/app/components/BestsellersStrip";
import PriceDisplay from "@/app/components/PriceDisplay";
import { getProductGallery } from "@/app/utils/productImages";
import { getProductWhatsappLink, resolveProductWhatsappNumber } from "@/app/utils/whatsapp";
import WhatsappEnquiryLink from "@/app/components/WhatsappEnquiryLink";
import { getCategorySliderItems } from "@/app/utils/categorySliderItems";
import { getRelatedProducts, getViewedTogether, getProductUnitSettings, getDefaultWhatsappNumber, getCategoryWhatsappNumberMap, getSoldCounts, get30DayPurchaseCount } from "@/app/utils/storeQueries";
import { applyEnquiryOverlay } from "@/app/utils/enquiryMode";
import { readEnquiryOverlayForDisplay } from "@/app/utils/enquiryOverlayDb";
import { getThumbUrl } from "@/app/utils/imageThumb";
import { formatProductDimensionsLine } from "@/app/utils/productDimensions";
import { formatProductAttributesLine } from "@/app/utils/productAttributes";
import { getCategoryFaqs } from "@/app/utils/categoryFaqs";
import { productHref, productIdFromParam, categoryHref } from "@/app/utils/slug";
import { DEFAULT_OG_IMAGE } from "@/app/utils/seo";
import { permanentRedirect } from "next/navigation";

// Store-wide, same on every product -- spread into the Product > Offer
// JSON-LD so Google Search / Merchant stop flagging them as missing and
// the Shopping free listing can show "Free delivery" + the return terms.
// Free shipping across India; no change-of-mind returns once dispatched
// (a defective item is a separate statutory matter, handled via the
// unboxing-video claim on /refunds -- not what schema.org's return-policy
// field models, so the honest category here is "not permitted").
// How many individual Review items the product JSON-LD includes alongside
// the aggregateRating -- a representative sample, not the full history.
const REVIEW_JSONLD_CAP = 10;

const PRODUCT_SHIPPING_DETAILS = {
  "@type": "OfferShippingDetails",
  shippingRate: { "@type": "MonetaryAmount", value: 0, currency: "INR" },
  shippingDestination: { "@type": "DefinedRegion", addressCountry: "IN" },
} as const;

const PRODUCT_RETURN_POLICY = {
  "@type": "MerchantReturnPolicy",
  applicableCountry: "IN",
  returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
} as const;

// Rendered dynamically (SSR) per request, NOT statically generated.
//
// This route used to be SSG (generateStaticParams for every product +
// `revalidate = 86400`). That turned out to be the whole app's ISR-write
// budget: Vercel Hobby meters every static-page (re)generation, and here
// there's one cache entry PER PRODUCT (~156). Every deploy regenerated all
// of them; `revalidate` added ~156/day; and every admin edit that fires
// `revalidateTag("products"/"reviews")` invalidated all 156 at once ->
// ~156 writes per product save. It hit 95% of the monthly quota.
//
// `force-dynamic` removes ISR entirely. The Supabase reads below stay
// wrapped in `unstable_cache` (the Data Cache -- a SEPARATE, far larger
// meter), so a popular product still doesn't pay a DB round trip on every
// view and TTFB stays low. `revalidateTag(...)` from the admin routes now
// just busts that Data Cache (one refetch on next request), so edits still
// show instantly -- it no longer triggers page regeneration because there
// are no static pages to regenerate. Live stock is still fetched
// client-side from /api/stock/[id] (LiveStock.tsx).
export const dynamic = "force-dynamic";

// The Supabase reads below are cached via unstable_cache so repeat views of
// a popular product don't each cost a fresh round trip -- wrapped again in
// React's cache() so generateMetadata and the page component still only
// invoke it once per request.
const getProduct = cache(
  unstable_cache(
    async (id: string) => {
      try {
        const { data, error } = await supabase
          .from("products")
          .select("*")
          .eq("id", Number(id))
          .eq("hidden", false)
          .single();

        if (error || !data) return null;
        // A product row with no name or no price can't be rendered or sold --
        // treat it as not-found rather than shipping a broken page. (The DB
        // doesn't enforce NOT NULL on these, so the generated types flag
        // them as nullable; this is the one place that gets asserted.)
        if (data.name == null || data.price == null) {
          console.error(`Product ${id} is missing a name or price -- treating as not found.`);
          return null;
        }
        // Attaches a small-thumbnail URL (see app/utils/imageThumb.ts) --
        // flows automatically into AddToCartButton/WishlistButton via their
        // existing product-object spread, and is passed explicitly to
        // RecordProductView below so the "Recently Viewed" strip elsewhere
        // on the site can use it instead of the full-size image. Run
        // alongside the sold-count lookup (independent of each other) --
        // sequentially awaiting both here would chain two network round
        // trips into one when there's no reason they can't overlap.
        const [thumb_url, soldCounts, overlay] = await Promise.all([
          data.image_url ? getThumbUrl(data.image_url) : Promise.resolve(undefined),
          getSoldCounts(),
          readEnquiryOverlayForDisplay(),
        ]);
        // Category / store-wide "pause online sales" (0069) resolved into
        // the same enquire_only flag the page already branches on.
        const [resolved] = applyEnquiryOverlay([data], overlay);
        return { ...resolved, name: data.name, price: data.price, thumb_url, sold_count: soldCounts[String(data.id)] || 0 };
      } catch (err) {
        console.error("Failed to load product:", err);
        return null;
      }
    },
    ["product-by-id"],
    // Matches the route's own revalidate -- a shorter window here would just
    // drag the whole page's regeneration cadence back down (and with it the
    // ISR-write rate). Admin edits still land immediately via the
    // revalidateTag("products") calls in the admin routes.
    { tags: ["products"], revalidate: 86400 }
  )
);

const getApprovedReviews = unstable_cache(
  async (productId: number) => {
    try {
      const { data, error } = await supabase
        .from("reviews")
        .select("*")
        .eq("product_id", productId)
        .eq("approved", true)
        .order("created_at", { ascending: false });
      if (error) return [];
      return data || [];
    } catch {
      return [];
    }
  },
  ["approved-reviews"],
  { tags: ["reviews"], revalidate: 86400 }
);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const product = await getProduct(productIdFromParam(id));

  if (!product) {
    return { title: "Artifact Not Found | TOHFA" };
  }

  const description =
    product.description?.slice(0, 155) ||
    `${product.name} — premium brass handicraft from TOHFA.`;

  // Category in the title gives the page a keyword beyond the (often terse)
  // product name -- "Lord Krishna | Idols | TOHFA" reads as a brass idol
  // page in a results list, "Lord Krishna | TOHFA" doesn't. Skipped when the
  // name already contains the category word, to avoid "Diya ... | Diyas".
  const categoryInTitle =
    product.category && !product.name.toLowerCase().includes(product.category.toLowerCase().replace(/s$/, ""))
      ? ` | ${product.category}`
      : "";
  return {
    title: `${product.name}${categoryInTitle} | TOHFA`,
    description,
    alternates: { canonical: productHref(product) },
    openGraph: {
      title: product.name,
      description,
      // Absolute canonical URL. Without it a link-preview crawler (Pinterest
      // especially, when you "save from website") has no per-page canonical
      // in the OG block and can fall back to the domain root -- so every Pin
      // ends up pointing at the homepage instead of the product.
      url: `https://tohfaonline.com${productHref(product)}`,
      // Falls back to the site's default (see DEFAULT_OG_IMAGE) rather than
      // omitting images -- a page-level "openGraph" fully replaces the root
      // layout's, it doesn't merge into it, so leaving this undefined would
      // mean no preview image at all instead of falling through.
      images: [product.image_url ? { url: product.image_url } : DEFAULT_OG_IMAGE],
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await getProduct(productIdFromParam(id));

  // Canonicalizes old/bare/mistyped links (e.g. "/product/123" or a stale
  // slug after the product was renamed) onto the current "id-slug" URL, so
  // there's exactly one indexable URL per product instead of the same page
  // serving under several.
  if (product) {
    const canonical = productHref(product);
    if (`/product/${id}` !== canonical) {
      permanentRedirect(canonical);
    }
  }
  // getCategorySliderItems doesn't depend on the product at all, and the
  // other two only need its id/category (not its full shape) -- running
  // them in parallel instead of sequentially awaiting each in turn shaves
  // three round trips down to the slowest single one, straight off TTFB.
  // (The recent-viewers count is no longer fetched here -- its 60s refresh
  // window used to drag this whole static route down to a 60s ISR
  // revalidate. It's read client-side now: see RecentViewersNoteLive.)
  const [reviews, categorySliderItems, relatedProducts, viewedTogether, unitSettings, defaultWhatsappNumber, categoryWhatsappNumbers, purchaseCount30d] =
    await Promise.all([
      product ? getApprovedReviews(product.id) : Promise.resolve([]),
      getCategorySliderItems(),
      product ? getRelatedProducts(product.category ?? "", product.id) : Promise.resolve([]),
      product ? getViewedTogether(product.id) : Promise.resolve([]),
      getProductUnitSettings(),
      getDefaultWhatsappNumber(),
      getCategoryWhatsappNumberMap(),
      product ? get30DayPurchaseCount(product.id) : Promise.resolve(0),
    ]);

  const stock = product ? Number(product.inventory) || 0 : 0;
  const outOfStock = stock <= 0;
  // 0059: available, but not sold through the site (can't survive
  // shipping). Distinct from sold out everywhere it's shown.
  const enquireOnly = Boolean(product?.enquire_only);
  const lowStock = !outOfStock && stock <= 3;
  const categoryWhatsappNumber = product?.category ? categoryWhatsappNumbers[product.category] : undefined;
  const whatsappHref = product
    ? getProductWhatsappLink(product, outOfStock, defaultWhatsappNumber || undefined, categoryWhatsappNumber)
    : "#";
  const whatsappNumberUsed = product
    ? resolveProductWhatsappNumber(product, outOfStock, defaultWhatsappNumber || undefined, categoryWhatsappNumber)
    : "";
  const dimensionsLine = product
    ? formatProductDimensionsLine(product, unitSettings.weightUnit, unitSettings.dimensionUnit)
    : null;
  const attributesLine = product ? formatProductAttributesLine(product) : null;
  const averageRating =
    reviews.length > 0 ? reviews.reduce((sum, r) => sum + (r.rating || 0), 0) / reviews.length : 0;

  const productJsonLd = product
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.name,
        description: product.description || undefined,
        // Every gallery photo, not just the lead one -- Google Shopping and
        // image search use the extra angles, and it is the same list the
        // on-page gallery renders, so no new data to keep in sync.
        image: getProductGallery(product).length > 0 ? getProductGallery(product) : undefined,
        sku: String(product.id),
        category: product.category || undefined,
        // Only emitted when the admin has filled them in (undefined drops the
        // key from the JSON) -- never guessed, so the markup can't claim a
        // material or weight the product page doesn't also state.
        material: product.material?.trim() || undefined,
        weight:
          Number(product.weight_g) > 0
            ? { "@type": "QuantitativeValue", value: Number(product.weight_g), unitCode: "GRM" }
            : undefined,
        brand: { "@type": "Brand", name: "TOHFA" },
        ...(reviews.length > 0
          ? {
              aggregateRating: {
                "@type": "AggregateRating",
                ratingValue: averageRating.toFixed(1),
                reviewCount: reviews.length,
              },
              // Individual Review items alongside the aggregate (added
              // 2026-09-15, IMPROVEMENTS.md Tier 1 Marketing #4's own
              // "consider adding review items" follow-up) -- not required
              // for the star-rating rich result (aggregateRating alone
              // already covers that), but Google's docs note it can make a
              // richer result eligible. Capped rather than including every
              // review verbatim: a popular product's full review history
              // has no upper bound, and Google doesn't need more than a
              // representative sample to recognise the markup.
              review: reviews.slice(0, REVIEW_JSONLD_CAP).map((r) => ({
                "@type": "Review",
                reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5, worstRating: 1 },
                author: { "@type": "Person", name: r.customer_name },
                datePublished: r.created_at,
                ...(r.review_text ? { reviewBody: r.review_text } : {}),
              })),
            }
          : {}),
        offers: {
          "@type": "Offer",
          url: `https://tohfaonline.com${productHref(product)}`,
          priceCurrency: "INR",
          price: Number(product.price),
          // Everything sold here is new; Merchant listings flag a missing
          // itemCondition as a recommended-field warning.
          itemCondition: "https://schema.org/NewCondition",
          // InStoreOnly is the precise schema.org term for a product that
          // exists and is purchasable, just not online -- more honest than
          // OutOfStock (which would be a lie) and better for the free
          // Shopping listing than pretending it's orderable.
          availability: enquireOnly
            ? "https://schema.org/InStoreOnly"
            : outOfStock
            ? "https://schema.org/OutOfStock"
            : "https://schema.org/InStock",
          shippingDetails: PRODUCT_SHIPPING_DETAILS,
          hasMerchantReturnPolicy: PRODUCT_RETURN_POLICY,
        },
      }
    : null;

  const breadcrumbJsonLd = product
    ? {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://tohfaonline.com/" },
          ...(product.category
            ? [
                {
                  "@type": "ListItem",
                  position: 2,
                  name: product.category,
                  item: `https://tohfaonline.com${categoryHref(product.category)}`,
                },
              ]
            : []),
          {
            "@type": "ListItem",
            position: product.category ? 3 : 2,
            name: product.name,
            item: `https://tohfaonline.com${productHref(product)}`,
          },
        ],
      }
    : null;

  return (
    // pb-20 on mobile only -- clears space for StickyAddToCartBar (fixed,
    // md:hidden) below so it doesn't cover the footer/last content on a
    // short page; no-op on desktop where that bar never renders.
    <div className="bg-bg min-h-screen flex flex-col justify-between transition-colors pb-20 md:pb-0">
      {/* JSON.stringify alone doesn't sanitize against XSS inside a
          <script> tag (e.g. an admin-entered product name/description
          containing "</script>" or a "<" sequence) -- escaping "<" to its
          unicode equivalent is Next's own documented mitigation for
          JSON-LD script tags, see
          node_modules/next/dist/docs/01-app/02-guides/json-ld.md. */}
      {productJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd).replace(/</g, "\\u003c") }}
        />
      )}
      {/* Open Graph "product" tags. Next's Metadata `openGraph` union has no
          "product" type and no price fields, and its `other` renders
          <meta name=...> which OG parsers ignore -- so these are emitted as
          raw <meta property=...> here (React 19 hoists them into <head>).
          Pinterest reads og:price:* / og:availability to put the price + an
          in-stock badge on every Pin; Facebook / WhatsApp use product:price:*
          for the same in their link previews. Kept in sync with the
          schema.org Offer above (same price, same in/out-of-stock). */}
      {product && (
        <>
          <meta property="og:type" content="product" />
          <meta property="og:price:amount" content={String(Number(product.price))} />
          <meta property="og:price:currency" content="INR" />
          <meta property="og:availability" content={enquireOnly || outOfStock ? "outofstock" : "instock"} />
          <meta property="product:price:amount" content={String(Number(product.price))} />
          <meta property="product:price:currency" content="INR" />
          <meta property="product:availability" content={enquireOnly || outOfStock ? "out of stock" : "in stock"} />
        </>
      )}
      {breadcrumbJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, "\\u003c") }}
        />
      )}

      <div className="flex-grow max-w-5xl mx-auto w-full px-4 sm:px-6 py-8 md:py-12">
        <BackToCollectionsLink />

        {!product ? (
          <div className="text-center py-24 border-2 border-dashed border-border rounded-lg bg-surface">
            <p className="text-faint font-serif mb-2">This artifact could not be found.</p>
            <Link href="/" className="text-xs uppercase tracking-wider text-link hover:underline">
              Return to Collections
            </Link>
          </div>
        ) : (
          <>
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              ...(product.category ? [{ label: product.category, href: categoryHref(product.category) }] : []),
              { label: product.name },
            ]}
          />
          <RecordProductView id={product.id} name={product.name} price={product.price} image_url={product.image_url ?? ""} thumb_url={product.thumb_url} category={product.category} />
          <div className="flex flex-col md:flex-row md:items-start gap-8 md:gap-12">
            {/* Gallery */}
            <div className="md:w-1/2 rounded-lg overflow-hidden border border-border shadow-sm bg-white">
              <ProductGallery
                images={getProductGallery(product)}
                // Name plus material (else category) for the image alt text --
                // "Lord Krishna (Lightweight Brass)" says more to image search
                // than the terse name alone. Used only for alt/lightbox labels.
                productName={`${product.name.trim()}${product.material?.trim() || product.category ? ` (${product.material?.trim() || product.category})` : ""}`}
                active={true}
                zoomable={true}
                size="detail"
                priority
                label={product.label}
                photoFilterOverride={product.photo_filter}
              />
            </div>

            {/* Details + CTAs -- wrapped so the stock badge, Add-to-Cart button
                and restock prompt below read live inventory fetched
                client-side (see app/components/LiveStock.tsx), not the
                possibly day-stale figure this page was rendered with. */}
            <LiveStockProvider productId={product.id} initialInventory={stock}>
            <div className="md:w-1/2 flex flex-col">
              <h1 className="text-2xl sm:text-3xl font-serif text-fg mb-2 leading-snug">
                {product.name}
              </h1>
              {reviews.length > 0 && (
                <div className="flex items-center gap-1.5 mb-2">
                  <span className="text-amber-500 text-sm leading-none">
                    {"★".repeat(Math.round(averageRating))}
                    {"☆".repeat(5 - Math.round(averageRating))}
                  </span>
                  <span className="text-[11px] text-faint">
                    {averageRating.toFixed(1)} ({reviews.length} review{reviews.length === 1 ? "" : "s"})
                  </span>
                </div>
              )}
              <div className="mb-1">
                <PriceDisplay
                  price={Number(product.price)}
                  category={product.category}
                  className="text-link font-bold font-mono text-2xl"
                />
              </div>
              <div className="mb-6 space-y-2">
                <LiveStockStatusBadge
                  initialOutOfStock={outOfStock}
                  initialLowStock={lowStock}
                  initialInventory={Number(product.inventory) || 0}
                  soldCount={product.sold_count}
                />
                <RecentViewersNoteLive productId={product.id} />
              </div>

              {(dimensionsLine || attributesLine) && (
                <div className="mb-6 space-y-1">
                  {dimensionsLine && <p className="text-faint text-xs">{dimensionsLine}</p>}
                  {attributesLine && <p className="text-faint text-xs">{attributesLine}</p>}
                </div>
              )}

              <p className="text-muted text-sm sm:text-base font-light leading-relaxed mb-8 whitespace-pre-line">
                {product.description}
              </p>

              <div className="space-y-3 mt-auto">
                {/* PRIMARY CTA: WhatsApp */}
                <WhatsappEnquiryLink
                  href={whatsappHref}
                  product={product}
                  outOfStock={outOfStock}
                  whatsappNumber={whatsappNumberUsed}
                  source="product_detail"
                  className={`grid grid-cols-[auto_1fr_auto] items-center gap-2 w-full text-white text-sm uppercase tracking-wider font-semibold py-4 px-4 rounded shadow transition active:scale-[0.99] ${
                    outOfStock ? "bg-accent hover:bg-accent-hover" : "bg-emerald-600 hover:bg-emerald-700"
                  }`}
                >
                  {/* Grid, not flex+justify-center: the icon and this
                      invisible spacer (matched to the icon's own width) sit
                      in the outer two columns, so the middle column's
                      centered text can never overlap the icon regardless of
                      how long the label gets. */}
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.713-1.457L0 24zm6.59-4.846c1.66.986 3.296 1.489 4.974 1.49 5.405 0 9.811-4.366 9.815-9.736.002-2.599-1.002-5.045-2.83-6.876C16.718 2.2 14.28 1.2 11.999 1.2c-5.41 0-9.821 4.366-9.825 9.736a9.617 9.617 0 0 0 1.503 5.123L2.68 20.2l4.411-1.154z" />
                  </svg>
                </WhatsappEnquiryLink>
                <p className="text-center text-[11px] text-faint">
                  {outOfStock
                    ? "This item is currently out of stock — reach out to us on WhatsApp to check when it will be available again."
                    : "Our team replies fast on WhatsApp — ask questions, request bulk pricing, or negotiate before you buy."}
                </p>

                {/* SECONDARY CTA: Add To Cart — same action/label/style as the main page card */}
                <AddToCartButton product={product} />
                {/* Mounted unconditionally now -- it hides itself unless the
                    live stock count says out of stock (see LiveStock.tsx),
                    so an item selling out mid-cache still grows a prompt. */}
                {/* Never offered for an enquire-only piece: it is not
                    coming "back in stock", so the alert could never fire
                    and anyone who signed up would wait forever. */}
                {!enquireOnly && (
                  <NotifyWhenInStockButton productId={product.id} initialOutOfStock={outOfStock} />
                )}

                <SizeGuide product={product} />

                <TrustBadges />

                <WishlistButton product={product} />
                <ShareButtons
                  title={product.name || "this product"}
                  message={`Check out ${product.name || "this product"}${
                    // Same wording ShareButtons itself used to build inline --
                    // price included when we have one, since "what's it cost"
                    // is the first thing whoever receives this asks anyway.
                    Number.isFinite(Number(product.price)) && Number(product.price) > 0
                      ? ` for ₹${Number(product.price).toLocaleString("en-IN")}`
                      : ""
                  } on TOHFA`}
                />
                <InstagramPostGenerator product={{ id: product.id, name: product.name, price: product.price, category: product.category }} />
                <InstagramReelGenerator product={{ id: product.id, name: product.name, price: product.price, category: product.category }} />
              </div>
            </div>
            </LiveStockProvider>
          </div>

          {/* Social proof badge — drives FOMO, typically 3–5% conversion lift */}
          {product && purchaseCount30d > 0 && (
            <div className="mt-12 max-w-2xl">
              <SocialProofBadge purchaseCount={purchaseCount30d} />
            </div>
          )}

          {/* Customer Reviews */}
          <div className="mt-16 max-w-2xl">
            <h2 className="text-xl font-serif text-fg border-b border-border pb-4 mb-6">
              Customer Reviews
            </h2>

            {reviews.length === 0 ? (
              <p className="text-faint text-sm mb-6">No reviews yet — be the first to share your experience.</p>
            ) : (
              <div className="space-y-4 mb-8">
                {reviews.map((review) => (
                  <div key={review.id} className="border-b border-border pb-4">
                    <div className="flex items-center gap-2">
                      <span className="text-amber-500 text-xs leading-none">
                        {"★".repeat(review.rating)}
                        {"☆".repeat(5 - review.rating)}
                      </span>
                      <span className="text-sm font-medium text-fg">{review.customer_name}</span>
                    </div>
                    {review.review_text && (
                      <p className="text-muted text-sm font-light mt-1.5 leading-relaxed">{review.review_text}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            <ReviewForm productId={product.id} />
          </div>

          {/* UGC for #TOHFACRAFTS campaign — admin-featured unboxings/testimonials for
              this product first (if any), then the form to add one */}
          <div className="mt-12 max-w-2xl">
            <UgcHighlights productId={product.id} />
            <UgcSubmissionForm productId={product.id} productName={product.name} />
          </div>

          {/* Category-specific FAQs to address common questions and drive SEO intent */}
          {product.category && (
            <CategoryFaqSection
              category={product.category}
              faqs={getCategoryFaqs(product.category)}
            />
          )}
          {product.category && <RelatedGuides category={product.category} />}
          </>
        )}
      </div>

      {relatedProducts.length > 0 && (
        <div id="shop">
          <BestsellersStrip items={relatedProducts} title="Customers Also Bought" />
        </div>
      )}

      {/* Session-level "who else looked at this" signal (product_views),
          distinct from the purchase-history one above -- see
          getViewedTogether in storeQueries.ts. Genuinely short-window by
          construction (product_views is pruned to ~48h), so this can come
          back empty on a lower-traffic product; renders nothing rather
          than a half-empty row. */}
      {viewedTogether.length > 0 && <BestsellersStrip items={viewedTogether} title="Often Viewed Together" />}

      {product && <RecentlyViewedStrip excludeId={product.id} />}

      <CategorySlider items={categorySliderItems} />

      {/* MANDATORY COMPLIANCE LINK FOOTER SECTION */}
      <footer className="bg-footer-bg text-footer-fg text-xs py-8 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div>
            <p className="font-serif text-white tracking-widest text-sm font-bold">TOHFA</p>
            <p className="text-[10px] text-footer-fg/70 mt-1">© 2026 tohfaonline.com. All Rights Reserved.</p>
          </div>
          <div className="flex flex-wrap justify-center gap-6 text-[11px] uppercase tracking-wider font-medium text-footer-fg">
            <a href="/terms" className="hover:text-footer-accent transition">Terms &amp; Conditions</a>
            <a href="/privacy" className="hover:text-footer-accent transition">Privacy Policy</a>
            <a href="/refunds" className="hover:text-footer-accent transition">Refund &amp; Cancellation</a>
            <a href="/contact" className="hover:text-footer-accent transition">Contact Us</a>
            <a href="/faq" className="hover:text-footer-accent transition">FAQ</a>
            <a href="/track" className="hover:text-footer-accent transition">Track Your Order</a>
          </div>
        </div>
      </footer>

      {product && <StickyAddToCartBar product={product} />}
    </div>
  );
}
