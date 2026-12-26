// app/components/ProductGrid.tsx
// The catalogue's card grid for hand-picked lists (deity, gift finder and
// festival pages). Same breakpoints as CatalogSection.
import ProductCard from "@/app/components/ProductCard";
import type { StoreProduct } from "@/app/types/product";

export default function ProductGrid({ products }: { products: StoreProduct[] }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
