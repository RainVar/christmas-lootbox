export const avatarBackgroundWidth = 64;
export const avatarBackgroundHeight = 32;
const drawingSize = avatarBackgroundWidth * avatarBackgroundHeight;

// Saved drawings use the indices in this palette. Keep their order stable.
export const drawingPalette = [
  { name: "Pine", color: "#20483c" },
  { name: "Ink", color: "#261f31" },
  { name: "Snow", color: "#f8ead4" },
  { name: "Grey", color: "#a6a7a4" },
  { name: "Cranberry", color: "#a53c51" },
  { name: "Coral", color: "#e77b72" },
  { name: "Orange", color: "#da874e" },
  { name: "Gold", color: "#f2c868" },
  { name: "Leaf", color: "#75a257" },
  { name: "Mint", color: "#9cd4ae" },
  { name: "Teal", color: "#3e9390" },
  { name: "Sky", color: "#7ebbd3" },
  { name: "Blue", color: "#4465a0" },
  { name: "Lavender", color: "#a68cc7" },
  { name: "Rose", color: "#d397b5" },
  { name: "Cocoa", color: "#80563f" },
] as const;

export const blankBackgroundDrawing = "0".repeat(drawingSize);

export function isBackgroundDrawing(value: unknown): value is string {
  return typeof value === "string" && value.length === drawingSize && !/[^0-9a-f]/.test(value);
}

export function paintBackgroundPixels(context: CanvasRenderingContext2D, pixels: string | readonly string[]) {
  for (let y = 0; y < avatarBackgroundHeight; y++) {
    const start = y * avatarBackgroundWidth;
    let x = 0;
    while (x < avatarBackgroundWidth) {
      const color = pixels[start + x];
      let end = x + 1;
      while (end < avatarBackgroundWidth && pixels[start + end] === color) end++;
      context.fillStyle = drawingPalette[Number.parseInt(color, 16)].color;
      context.fillRect(x, y, end - x, 1);
      x = end;
    }
  }
}
