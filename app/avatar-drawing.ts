export const avatarBackgroundWidth = 64;
export const avatarBackgroundHeight = 32;
export const drawingColorRadix = 32;
const drawingSize = avatarBackgroundWidth * avatarBackgroundHeight;
const paletteMaskLength = drawingSize / 4;
const legacyPaletteSize = 16;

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
  { name: "Deep Forest", color: "#112f25" },
  { name: "Graphite", color: "#424854" },
  { name: "Porcelain", color: "#fff8ed" },
  { name: "Slate", color: "#677586" },
  { name: "Cherry", color: "#d23e51" },
  { name: "Peach", color: "#f6b6a6" },
  { name: "Tangerine", color: "#f2a352" },
  { name: "Butter", color: "#ffe797" },
  { name: "Moss", color: "#4b7341" },
  { name: "Lime", color: "#b8d46e" },
  { name: "Aqua", color: "#64c9b8" },
  { name: "Ice Blue", color: "#b6deed" },
  { name: "Navy", color: "#28395e" },
  { name: "Grape", color: "#78549c" },
  { name: "Magenta", color: "#b9588a" },
  { name: "Sand", color: "#c29b73" },
] as const;

export const drawingPaletteOrder = [
  1, 17, 19, 3, 2, 18, 15, 31,
  4, 20, 5, 21, 6, 22, 7, 23,
  16, 0, 24, 8, 25, 9, 10, 26,
  28, 12, 11, 27, 29, 13, 30, 14,
] as const;

export const blankBackgroundDrawing = "0".repeat(drawingSize);

export function readBackgroundDrawing(pixels: unknown, mask: unknown) {
  if (typeof pixels !== "string" || pixels.length !== drawingSize || /[^0-9a-v]/.test(pixels)) return null;
  if (mask === undefined) return pixels;
  if (typeof mask !== "string" || mask.length !== paletteMaskLength || /[^0-9a-f]/.test(mask) || /[g-v]/.test(pixels)) {
    return null;
  }

  let drawing = "";
  for (let index = 0; index < drawingSize; index++) {
    const bits = Number.parseInt(mask[index >> 2], 16);
    const offset = bits & (1 << (index % 4)) ? legacyPaletteSize : 0;
    drawing += (Number.parseInt(pixels[index], 16) + offset).toString(drawingColorRadix);
  }
  return drawing;
}

export function packBackgroundDrawing(pixels: string) {
  if (!/[g-v]/.test(pixels)) return null;

  // The low four bits stay readable as the original palette during a rollout.
  let backgroundPixels = "";
  let backgroundPaletteMask = "";
  for (let start = 0; start < drawingSize; start += 4) {
    let bits = 0;
    for (let offset = 0; offset < 4; offset++) {
      const color = Number.parseInt(pixels[start + offset], drawingColorRadix);
      if (color >= legacyPaletteSize) bits |= 1 << offset;
      backgroundPixels += (color % legacyPaletteSize).toString(16);
    }
    backgroundPaletteMask += bits.toString(16);
  }
  return { backgroundPixels, backgroundPaletteMask };
}

const drawingRgba = drawingPalette.map(({ color }) => {
  const rgb = Number.parseInt(color.slice(1), 16);
  return [rgb >> 16, (rgb >> 8) & 255, rgb & 255, 255];
});
let backgroundImage: ImageData | undefined;

export function paintBackgroundPixels(context: CanvasRenderingContext2D, pixels: string | readonly string[]) {
  const image = backgroundImage ??= context.createImageData(avatarBackgroundWidth, avatarBackgroundHeight);
  for (let index = 0; index < drawingSize; index++) {
    image.data.set(drawingRgba[Number.parseInt(pixels[index], drawingColorRadix)], index * 4);
  }
  context.putImageData(image, 0, 0);
}
