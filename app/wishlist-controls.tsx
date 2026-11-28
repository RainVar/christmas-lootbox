import { useLayoutEffect, useRef, useState } from "react";
import { fitWishlistFont } from "./wishlist-text";

let measurement: CanvasRenderingContext2D | null | undefined;

export function wishlistMeasurement() {
  if (measurement === undefined) measurement = document.createElement("canvas").getContext("2d");
  return measurement;
}

export function useWishlistTextFit<T extends HTMLElement>(text: string, maxSize: number, maxWidth = Infinity) {
  const ref = useRef<T>(null);
  const [size, setSize] = useState(maxSize);

  useLayoutEffect(() => {
    const element = ref.current;
    const context = wishlistMeasurement();
    if (!element || !context) return;
    const fit = (width: number) => {
      if (width > 2) setSize(fitWishlistFont(context, text, Math.min(width - 2, maxWidth), maxSize));
    };
    fit(element.clientWidth);
    const observer = new ResizeObserver(([entry]) => fit(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, [text, maxSize, maxWidth]);

  return { ref, style: { fontSize: size } };
}

export function WishlistLinkIcon() {
  return <span className="wishlist-link-icon" aria-hidden="true" />;
}

export function WishlistPager({ page, count, onChange }: {
  page: number;
  count: number;
  onChange: (page: number) => void;
}) {
  if (count < 2) return null;
  return (
    <nav className="wishlist-pager" aria-label="Wishlist pages">
      <button type="button" aria-label="Previous wishlist page" disabled={page === 0} onClick={() => onChange(page - 1)}>
        <span className="wishlist-page-arrow" aria-hidden="true" />
      </button>
      <span role="status" aria-label={`Wishlist page ${page + 1} of ${count}`}>{page + 1} / {count}</span>
      <button type="button" aria-label="Next wishlist page" disabled={page === count - 1} onClick={() => onChange(page + 1)}>
        <span className="wishlist-page-arrow" aria-hidden="true" />
      </button>
    </nav>
  );
}
