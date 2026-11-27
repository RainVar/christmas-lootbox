import type { AvatarLook } from "./avatar-options";
import { paintAvatar } from "./pixel-art";

export type ResultImage = {
  name: string;
  caption: string;
  avatar?: AvatarLook | null;
  wishlist: readonly string[];
  revealCode: string | null;
};

const outputWidth = 440;
const outputScale = 2;
const contentX = 49;
const contentWidth = outputWidth - 2 * contentX;
const centerX = outputWidth / 2;
const wishlistFont = "500 15px system-ui, sans-serif";
const wishlistLineHeight = 22;

async function loadImage(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

function wrapText(context: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.trim().split(/\s+/u)) {
    const candidate = line ? `${line} ${word}` : word;
    if (context.measureText(candidate).width <= width) {
      line = candidate;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const letter of word) {
      if (line && context.measureText(line + letter).width > width) {
        lines.push(line);
        line = "";
      }
      line += letter;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function fillStepped(
  context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number,
  step: number, fill: string | CanvasGradient,
) {
  const half = step / 2;
  const points = [
    [0, step], [half, step], [half, half], [step, half], [step, 0],
    [width - step, 0], [width - step, half], [width - half, half], [width - half, step], [width, step],
    [width, height - step], [width - half, height - step], [width - half, height - half],
    [width - step, height - half], [width - step, height], [step, height],
    [step, height - half], [half, height - half], [half, height - step], [0, height - step],
  ];
  context.beginPath();
  context.moveTo(x, y + step);
  for (const [left, top] of points) context.lineTo(x + left, y + top);
  context.closePath();
  context.fillStyle = fill;
  context.fill();
}

function drawGift(context: CanvasRenderingContext2D, image: HTMLImageElement) {
  const size = 144;
  const top = 47;
  const lid = image.naturalHeight * 7 / 12;
  const split = size * 7 / 12;
  context.drawImage(
    image, 0, lid, image.naturalWidth, image.naturalHeight - lid,
    centerX - size / 2, top + split, size, size - split,
  );
  context.save();
  context.translate(centerX - 13, top + size / 2 - 14);
  context.rotate(-12 * Math.PI / 180);
  context.drawImage(image, 0, 0, image.naturalWidth, lid, -size / 2, -size / 2, size, split);
  context.restore();

  context.fillStyle = "#e9be75";
  context.fillRect(148, top + 48, 5, 15);
  context.fillRect(143, top + 53, 15, 5);
  context.fillStyle = "#fff1cb";
  context.fillRect(298, top + 68, 3, 9);
  context.fillRect(295, top + 71, 9, 3);
  context.fillStyle = "#c5d9b3";
  context.fillRect(132, top + 115, 5, 5);
}

function drawAvatar(context: CanvasRenderingContext2D, look: AvatarLook, top: number) {
  const avatar = document.createElement("canvas");
  avatar.width = avatar.height = 32;
  const avatarContext = avatar.getContext("2d");
  if (!avatarContext) throw new Error("Avatar canvas unavailable.");
  paintAvatar(avatarContext, look);
  context.drawImage(avatar, centerX - 32, top, 64, 64);
}

async function renderResultCanvas(result: ResultImage) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Image canvas unavailable.");
  const [gift, snow] = await Promise.all([loadImage("/gift.png"), loadImage("/snow.png"), document.fonts.ready]);
  const theme = window.getComputedStyle(document.body);
  const color = (variable: string) => theme.getPropertyValue(variable).trim();
  const pixelFont = color("--font-pixel") || "monospace";
  const nameFont = `24px ${pixelFont}`;

  context.font = nameFont;
  const nameLines = wrapText(context, result.name.toLocaleUpperCase(), contentWidth - 24);
  context.font = wishlistFont;
  const items = result.wishlist.length ? result.wishlist : ["No gift ideas yet."];
  const rows = items.map((item) => {
    const width = contentWidth - 60;
    const lines = wrapText(context, item, width);
    if (lines.length > 2) {
      const letters = Array.from(lines[1]);
      while (context.measureText(letters.join("") + "…").width > width) letters.pop();
      lines[1] = letters.join("").trimEnd() + "…";
      lines.length = 2;
    }
    return { lines, height: Math.max(38, lines.length * wishlistLineHeight + 14) };
  });

  const ticketY = 204;
  const captionY = ticketY + (result.avatar ? 84 : 18);
  const ticketHeight = captionY - ticketY + 30 + nameLines.length * 32 + 15;
  const paperY = ticketY + ticketHeight + 16;
  const paperHeight = 44 + rows.reduce((sum, row) => sum + row.height, 0);
  const height = paperY + paperHeight + (result.revealCode ? 76 : 45);
  canvas.width = outputWidth * outputScale;
  canvas.height = height * outputScale;
  context.scale(outputScale, outputScale);
  context.imageSmoothingEnabled = false;
  context.textBaseline = "top";

  const stage = context.createRadialGradient(centerX, height / 2, 25, centerX, height / 2, height * 0.64);
  stage.addColorStop(0, color("--forest"));
  stage.addColorStop(1, color("--forest-deep"));
  context.fillStyle = stage;
  context.fillRect(0, 0, outputWidth, height);
  const flakes = context.createPattern(snow, "repeat");
  if (flakes) {
    flakes.setTransform(new DOMMatrix().scale(3));
    context.fillStyle = flakes;
    context.fillRect(0, 0, outputWidth, height);
  }

  const outline = color("--outline");
  const gold = color("--gold");
  const cream = color("--cream");
  const panel = context.createRadialGradient(centerX, 135, 10, centerX, 135, height * 0.75);
  panel.addColorStop(0, "#315741");
  panel.addColorStop(1, color("--card"));
  fillStepped(context, 18, 25, outputWidth - 36, height - 36, 16, outline);
  fillStepped(context, 18, 18, outputWidth - 36, height - 36, 16, gold);
  fillStepped(context, 22, 22, outputWidth - 44, height - 44, 14, outline);
  fillStepped(context, 26, 26, outputWidth - 52, height - 52, 12, "#42705a");
  fillStepped(context, 28, 28, outputWidth - 56, height - 56, 10, panel);

  drawGift(context, gift);
  fillStepped(context, contentX, ticketY, contentWidth, ticketHeight, 10, "#dab884");
  fillStepped(context, contentX, ticketY, contentWidth, ticketHeight - 4, 10, cream);
  if (result.avatar) drawAvatar(context, result.avatar, ticketY + 16);
  context.textAlign = "center";
  context.fillStyle = outline;
  context.font = "650 14px system-ui, sans-serif";
  context.fillText(result.caption, centerX, captionY);
  context.font = nameFont;
  nameLines.forEach((line, index) => context.fillText(line, centerX, captionY + 29 + index * 32));

  const paper = context.createLinearGradient(0, paperY, 0, paperY + paperHeight);
  paper.addColorStop(0, "#fff4d6");
  paper.addColorStop(1, "#f6e1b4");
  fillStepped(context, contentX, paperY, contentWidth, paperHeight, 8, "#c79b61");
  fillStepped(context, contentX + 2, paperY + 2, contentWidth - 4, paperHeight - 6, 6, paper);
  context.textAlign = "left";
  context.fillStyle = "#72543a";
  context.font = `10px ${pixelFont}`;
  context.fillText("WISHLIST", contentX + 15, paperY + 15);

  let rowY = paperY + 38;
  rows.forEach(({ lines, height: rowHeight }, index) => {
    context.fillStyle = "#d1b08b";
    context.fillRect(contentX + 2, rowY, contentWidth - 4, 1);
    if (result.wishlist.length) {
      context.fillRect(contentX + 36, rowY, 1, rowHeight);
      context.fillStyle = "#72543a";
      context.font = `9px ${pixelFont}`;
      context.fillText(String(index + 1), contentX + 15, rowY + 13);
    }
    context.fillStyle = "#3a2a22";
    context.font = wishlistFont;
    const itemX = contentX + (result.wishlist.length ? 47 : 15);
    lines.forEach((line, lineIndex) => context.fillText(line, itemX, rowY + 8 + lineIndex * wishlistLineHeight));
    rowY += rowHeight;
  });
  if (result.revealCode) {
    context.textAlign = "center";
    context.fillStyle = gold;
    context.font = `14px ${pixelFont}`;
    context.fillText(`DRAW CODE  ${result.revealCode}`, centerX, paperY + paperHeight + 20);
  }
  return canvas;
}

export async function downloadResultPng(result: ResultImage) {
  const canvas = await renderResultCanvas(result);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((image) => {
      if (image) resolve(image);
      else reject(new Error("PNG encoding failed."));
    }, "image/png");
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "manito-manita-result.png";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
