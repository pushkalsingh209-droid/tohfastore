// app/components/ShopByDeity.tsx
// Round picture tiles on the home page. A swipeable row on phones; each tile
// borrows the photo of a product that matches, so there are no images to
// upload, and a deity with nothing to sell has no tile.
import Link from "next/link";
import Image from "next/image";
import { getDeityTiles } from "@/app/utils/storeQueries";

export default async function ShopByDeity() {
  const tiles = await getDeityTiles();
  if (tiles.length === 0) return null;
  return (
    <section aria-labelledby="shop-by-deity" className="my-8 px-6">
      <h2 id="shop-by-deity" className="text-lg sm:text-xl font-serif text-fg mb-4">Shop by Deity</h2>
      <ul className="flex gap-4 overflow-x-auto snap-x pb-3 sm:flex-wrap sm:overflow-visible">
        {tiles.map((tile) => (
          <li key={tile.slug} className="snap-start shrink-0 w-20 sm:w-24">
            <Link href={`/deity/${tile.slug}`} className="block text-center group">
              <span className="relative block w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden bg-surface shadow-lg card-lift">
                {tile.image && <Image src={tile.image} alt="" fill sizes="96px" className="object-cover" />}
              </span>
              <span className="mt-2 block text-xs font-semibold text-muted group-hover:text-link">{tile.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
