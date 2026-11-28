export const wishlistTextFitBuffer = 2;

export function singleLineWishlistText(text: string) {
  return text.replace(/[\t\n\r\f]+/g, " ");
}

export function wishlistFont(size: number) {
  return `500 ${size}px system-ui, sans-serif`;
}

export function fitWishlistFont(context: CanvasRenderingContext2D, text: string, width: number, maxSize: number) {
  context.font = wishlistFont(maxSize);
  const measuredWidth = context.measureText(text).width;
  if (measuredWidth <= width) return maxSize;

  const scaledSize = maxSize * width / measuredWidth;
  context.font = wishlistFont(scaledSize);
  if (context.measureText(text).width <= width) return scaledSize;

  // Fallback glyphs can have different metrics after scaling.
  let lower = 0;
  let upper = scaledSize;
  while (upper - lower > 0.01) {
    const size = (lower + upper) / 2;
    context.font = wishlistFont(size);
    if (context.measureText(text).width <= width) lower = size;
    else upper = size;
  }
  return lower;
}
