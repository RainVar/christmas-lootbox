import type { AvatarLook } from "./avatar-options";
import { maxWishlistItems, type WishlistItem } from "./guest-roster";
import { paintAvatar } from "./pixel-art";

export type ResultImage = {
  name: string;
  caption: string;
  avatar?: AvatarLook | null;
  wishlist: readonly WishlistItem[];
  revealCode: string | null;
};

const outputWidth = 420;
const outputScale = 2;
const contentX = 32;
const contentWidth = outputWidth - 2 * contentX;
const centerX = outputWidth / 2;
const giftSize = 124;
const giftTop = 28;
const ticketPadding = 12;
const wishlistFont = "500 15px system-ui, sans-serif";
const wishlistLineHeight = 20;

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

function drawSparkle(context: CanvasRenderingContext2D, x: number, y: number, size: number) {
  const step = size / 5;
  context.fillRect(x + 2 * step, y, step, size);
  context.fillRect(x, y + 2 * step, size, step);
  context.fillRect(x + step, y + step, 3 * step, 3 * step);
}

function drawGift(context: CanvasRenderingContext2D, image: HTMLImageElement, color: (variable: string) => string) {
  const size = giftSize;
  const top = giftTop;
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

  const sceneWidth = 224;
  const sceneLeft = centerX - sceneWidth / 2;
  context.fillStyle = color("--gold");
  drawSparkle(context, Math.round(sceneLeft + sceneWidth * 0.14), top + Math.round(size * 0.23), 15);
  context.fillStyle = color("--cream");
  drawSparkle(context, Math.round(sceneLeft + sceneWidth * 0.90 - 10), top + Math.round(size * 0.38), 10);
  context.fillStyle = color("--mint");
  context.fillRect(Math.round(sceneLeft + sceneWidth * 0.10), top + Math.round(size * 0.76) - 5, 5, 5);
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
  const [gift] = await Promise.all([loadImage("/gift.png"), document.fonts.ready]);
  const theme = window.getComputedStyle(document.body);
  const color = (variable: string) => theme.getPropertyValue(variable).trim();
  const pixelFont = color("--font-pixel") || "monospace";
  const nameFont = `24px ${pixelFont}`;
  const minRowHeight = Number.parseFloat(color("--wishlist-row-height")) || 40;
  const rowPadding = Number.parseFloat(color("--wishlist-row-padding")) || 10;
  const firstLineCenter = rowPadding + wishlistLineHeight / 2;

  context.font = nameFont;
  const nameLines = wrapText(context, result.name.toUpperCase(), contentWidth - 24);
  context.font = wishlistFont;
  const rows = result.wishlist.map(({ text, link }, index) => {
    const width = contentWidth - 4 - 10 - 34 - 20 - (link ? 44 : 0);
    const lines = wrapText(context, text, width);
    const number = index + 1;
    const lineLimit = number === maxWishlistItems ? 1 : 2;
    if (lines.length > lineLimit) {
      const lastLine = lineLimit - 1;
      const letters = Array.from(lines[lastLine]);
      while (context.measureText(letters.join("") + "…").width > width) letters.pop();
      lines[lastLine] = letters.join("").trimEnd() + "…";
      lines.length = lineLimit;
    }
    return {
      number,
      lines,
      linked: Boolean(link),
      height: Math.max(minRowHeight, lines.length * wishlistLineHeight + 2 * rowPadding),
    };
  });

  const ticketY = giftTop + giftSize + 14;
  const captionY = ticketY + ticketPadding + (result.avatar ? 69 : 0);
  const nameY = captionY + 20 + 4;
  const nameLineHeight = 37.2;
  const ticketHeight = Math.ceil(nameY - ticketY + nameLines.length * nameLineHeight + ticketPadding);
  const paperY = ticketY + ticketHeight + 16;
  const paperHeaderHeight = 43;
  const bodyHeight = rows.length
    ? rows.reduce((sum, row) => sum + row.height, 0) + rows.length - 1 + 7
    : 44;
  const paperHeight = 2 + paperHeaderHeight + bodyHeight + 2;
  const codeY = paperY + paperHeight + 12;
  const height = (result.revealCode ? codeY + 24 : paperY + paperHeight) + 24;
  canvas.width = outputWidth * outputScale;
  canvas.height = height * outputScale;
  context.scale(outputScale, outputScale);
  context.imageSmoothingEnabled = false;
  context.textBaseline = "middle";

  const outline = color("--outline");
  const gold = color("--gold");
  const cream = color("--cream");
  const panelCenterY = 8 + (height - 16) * 0.26;
  const panel = context.createRadialGradient(centerX, panelCenterY, 0, centerX, panelCenterY, height * 0.5);
  panel.addColorStop(0, "#315741");
  panel.addColorStop(1, color("--card"));
  fillStepped(context, 0, 0, outputWidth, height, 16, gold);
  fillStepped(context, 4, 4, outputWidth - 8, height - 8, 16, outline);
  fillStepped(context, 8, 8, outputWidth - 16, height - 16, 12, "#42705a");
  fillStepped(context, 10, 10, outputWidth - 20, height - 20, 12, "#163a30");
  fillStepped(context, 10, 10, outputWidth - 20, height - 23, 10, panel);

  drawGift(context, gift, color);
  context.save();
  fillStepped(context, contentX, ticketY, contentWidth, ticketHeight, 8, cream);
  context.clip();
  context.fillStyle = "#dab884";
  context.fillRect(contentX, ticketY + ticketHeight - 4, contentWidth, 4);
  context.restore();
  if (result.avatar) drawAvatar(context, result.avatar, ticketY + ticketPadding);
  context.textAlign = "center";
  context.fillStyle = outline;
  context.font = "650 14px system-ui, sans-serif";
  context.fillText(result.caption, centerX, captionY + 10);
  context.font = nameFont;
  nameLines.forEach((line, index) => context.fillText(line, centerX, nameY + (index + 0.5) * nameLineHeight));

  const paper = context.createLinearGradient(0, paperY, 0, paperY + paperHeight);
  paper.addColorStop(0, "#fff4d6");
  paper.addColorStop(1, "#f6e1b4");
  fillStepped(context, contentX, paperY, contentWidth, paperHeight, 8, "#c79b61");
  context.save();
  fillStepped(context, contentX + 2, paperY + 2, contentWidth - 4, paperHeight - 4, 6, paper);
  context.clip();
  const paperEdge = contentX + 2;
  const paperWidth = contentWidth - 4;
  const rowLeft = paperEdge + 5;
  const rowRight = paperEdge + paperWidth - 5;
  const headerY = paperY + 2;
  context.fillStyle = "#e0bf85";
  context.fillRect(paperEdge, paperY + paperHeight - 6, paperWidth, 4);
  context.fillStyle = "#fff9e6";
  context.fillRect(paperEdge, headerY, paperWidth, 2);
  context.fillStyle = color("--paper-heading");
  context.fillRect(paperEdge, headerY, paperWidth, paperHeaderHeight - 2);
  context.fillStyle = color("--paper-margin");
  context.fillRect(paperEdge, headerY + paperHeaderHeight - 2, paperWidth, 2);
  context.textAlign = "left";
  context.fillStyle = color("--paper-note");
  context.font = `10px ${pixelFont}`;
  context.fillText("WISHLIST", paperEdge + 14, headerY + 21.5);

  let rowY = headerY + paperHeaderHeight;
  const chain = new Path2D(color("--wishlist-link-shape").slice(1, -1));
  rows.forEach(({ number, lines, height: rowHeight, linked }) => {
    if (number > 1) {
      context.strokeStyle = color("--paper-rule");
      context.setLineDash([2, 2]);
      context.beginPath();
      context.moveTo(rowLeft, rowY + 0.5);
      context.lineTo(rowRight, rowY + 0.5);
      context.stroke();
      context.setLineDash([]);
      rowY += 1;
    }
    context.fillStyle = color("--paper-margin");
    context.fillRect(rowLeft + 32, rowY, 2, rowHeight);
    context.fillStyle = color("--paper-note");
    context.font = `9px ${pixelFont}`;
    context.textAlign = "center";
    context.fillText(String(number), rowLeft + 16, rowY + minRowHeight / 2);
    if (linked) {
      context.save();
      context.translate(rowRight - 3 - 18, rowY + minRowHeight / 2 - 9);
      context.fill(chain);
      context.restore();
    }
    context.textAlign = "left";
    context.fillStyle = color("--paper-ink");
    context.font = wishlistFont;
    lines.forEach((line, index) => context.fillText(line, rowLeft + 44, rowY + firstLineCenter + index * wishlistLineHeight));
    rowY += rowHeight;
  });
  if (!rows.length) {
    context.fillStyle = "#72543a";
    context.font = wishlistFont;
    context.fillText("No gift ideas yet.", paperEdge + 14, rowY + 21);
  }
  context.restore();

  if (result.revealCode) {
    const label = "Draw code";
    const labelFont = "600 14px system-ui, sans-serif";
    const codeFont = `16px ${pixelFont}`;
    context.font = labelFont;
    const labelWidth = context.measureText(label).width;
    context.font = codeFont;
    context.letterSpacing = "1.92px";
    const codeWidth = context.measureText(result.revealCode).width;
    const codeGap = 8;
    const labelX = centerX - (labelWidth + codeGap + codeWidth) / 2;
    context.textAlign = "left";
    context.textBaseline = "alphabetic";
    context.fillStyle = gold;
    context.fillText(result.revealCode, labelX + labelWidth + codeGap, codeY + 18);
    context.letterSpacing = "0px";
    context.fillStyle = cream;
    context.font = labelFont;
    context.fillText(label, labelX, codeY + 18);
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
