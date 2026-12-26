// app/components/SizeGuide.tsx
// Two outlines drawn to the same scale: the piece and a familiar object. An
// outline, not the product photo, because photos carry uneven white margins
// and would draw every piece the wrong size.
import { productHeightCm, referenceFor } from "@/app/utils/sizeGuide";

const BOX = 140; // drawing height in px for the taller of the two

export default function SizeGuide({ product }: { product: { name?: string | null; category?: string | null; height_cm?: number | null } }) {
  const cm = productHeightCm(product);
  if (!cm) return null;
  const reference = referenceFor(cm);
  const scale = BOX / Math.max(cm, reference.cm);
  const inches = (value: number) => Math.round((value / 2.54) * 10) / 10;

  return (
    <details className="my-4 rounded-xl bg-surface shadow p-4">
      <summary className="cursor-pointer text-sm font-semibold text-link">How big is it?</summary>
      <div className="mt-4 flex items-end justify-center gap-10 border-b-2 border-border-strong" role="img" aria-label={`About ${cm} centimetres tall, next to ${reference.name}`}>
        <div className="w-20 rounded-t-full bg-accent" style={{ height: cm * scale }} />
        <div className="w-12 rounded-t-md bg-surface-2 border border-border-strong" style={{ height: reference.cm * scale }} />
      </div>
      <p className="mt-3 text-center text-sm text-muted">
        About {cm} cm ({inches(cm)} in) tall, next to {reference.name} ({reference.cm} cm).
      </p>
    </details>
  );
}
