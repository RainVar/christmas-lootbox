import { avatarPortraitKey, guestPortrait, guestPortraitSize } from "./avatar-sprites";
import { paintAvatarBackground } from "./avatar-backgrounds";
import type { ExchangeId } from "./exchange-id";
import { guestProgressBadges, guestProgressColors, guestProgressLabel, type GuestProgressView } from "./guest-progress";
import type { Guest, SharedGuestRoster } from "./guest-roster";
import { downloadCanvasPng, fillStepped, wrapText } from "./png-canvas";

const width = 552;
const horizontalPadding = 32;
const verticalPadding = 24;
const columns = 3;
const columnGap = 10;
const rowGap = 12;
const tileWidth = (width - 2 * horizontalPadding - (columns - 1) * columnGap) / columns;
const portraitInset = 6;
const portraitHeight = 72;
const portraitBorder = 2;
const nameTop = portraitInset + portraitHeight;
const nameLineHeight = 15;
const minNameHeight = 32;
const namePadding = 6;
const badgeHeight = 11;
const portraitColors = [
  ["#477961", "#2b5545"],
  ["#506f79", "#314d55"],
  ["#765663", "#4b3848"],
] as const;
const aposPortraitColors = [
  ["#8071aa", "#574674"],
  ["#578799", "#385c75"],
  ["#a46a91", "#6c4567"],
] as const;

function portraitPattern(context: CanvasRenderingContext2D) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 16;
  const pixels = tile.getContext("2d");
  if (!pixels) throw new Error("Portrait background canvas unavailable.");
  pixels.fillStyle = "#0a231d24";
  pixels.fillRect(0, 0, 8, 8);
  pixels.fillRect(8, 8, 8, 8);
  const pattern = context.createPattern(tile, "repeat");
  if (!pattern) throw new Error("Portrait background pattern unavailable.");
  return pattern;
}

function paintPortrait(
  context: CanvasRenderingContext2D, guest: Guest, column: number, x: number, y: number,
  font: string, mint: string, pattern: CanvasPattern, colors: typeof portraitColors | typeof aposPortraitColors,
  grayscale?: CanvasRenderingContext2D,
) {
  const left = x + portraitInset;
  const top = y + portraitInset;
  const boxWidth = tileWidth - 2 * portraitInset;
  const center = x + tileWidth / 2;
  const artHeight = portraitHeight - portraitBorder;
  if (!guest.avatar || guest.avatar.background === "default") {
    const [light, dark] = grayscale ? ["#535b56", "#373f3a"] : colors[column];
    const gradient = context.createRadialGradient(center, top + 24, 0, center, top + 24, boxWidth * 0.7);
    gradient.addColorStop(0, light);
    gradient.addColorStop(1, dark);
    context.fillStyle = gradient;
    context.fillRect(left, top, boxWidth, portraitHeight);

    context.save();
    context.translate(left, top);
    context.fillStyle = pattern;
    context.fillRect(0, 0, boxWidth, portraitHeight);
    context.restore();
  } else {
    paintAvatarBackground(context, guest.avatar, left, top, boxWidth, artHeight, Boolean(grayscale));
  }
  context.fillStyle = "#0a231d90";
  context.fillRect(left, top + artHeight, boxWidth, portraitBorder);

  if (guest.avatar) {
    const sprite = guestPortrait(guest.avatar, avatarPortraitKey(guest.avatar));
    if (!sprite) throw new Error("Avatar canvas unavailable.");
    let source = sprite;
    if (grayscale) {
      grayscale.clearRect(0, 0, guestPortraitSize, guestPortraitSize);
      grayscale.drawImage(sprite, 0, 0);
      const bitmap = grayscale.getImageData(0, 0, guestPortraitSize, guestPortraitSize);
      const { data } = bitmap;
      for (let index = 0; index < data.length; index += 4) {
        const luminance = data[index] * 0.213 + data[index + 1] * 0.715 + data[index + 2] * 0.072;
        data[index] = data[index + 1] = data[index + 2] = luminance;
      }
      grayscale.putImageData(bitmap, 0, 0);
      source = grayscale.canvas;
    }
    context.globalAlpha = grayscale ? 0.72 : 1;
    context.drawImage(source, center - guestPortraitSize / 2, top + artHeight - guestPortraitSize);
    context.globalAlpha = 1;
    return;
  }

  context.fillStyle = grayscale ? "#a3a99f" : mint;
  const portraitCenterY = top + artHeight / 2;
  context.fillRect(center - 18, portraitCenterY - 18, 36, 36);
  context.fillStyle = "#0a231d";
  context.font = `13px ${font}`;
  context.fillText(guest.name[0].toUpperCase(), center, portraitCenterY);
}

export async function downloadGuestProgressPng(exchange: ExchangeId, roster: SharedGuestRoster, view: GuestProgressView) {
  if (!roster.guests.length) throw new Error("Guest progress unavailable.");

  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Image canvas unavailable.");

  const theme = window.getComputedStyle(document.body);
  const color = (variable: string) => theme.getPropertyValue(variable).trim();
  const font = color("--font-pixel") || "monospace";
  const titleFont = `16px ${font}`;
  const subtitleFont = `9px ${font}`;
  const nameFont = `10px ${font}`;
  const statusFont = `7px ${font}`;
  const outline = color("--outline");
  const cream = color("--cream");
  const mint = color("--mint");
  const eventName = (roster.eventName || "Manito Manita").toUpperCase();
  context.font = titleFont;
  const title = wrapText(context, eventName, width - 2 * horizontalPadding);
  context.font = nameFont;
  const guests = roster.guests.map((guest) => ({
    guest,
    lines: wrapText(context, guest.name.toUpperCase(), tileWidth - 2 * (portraitInset + 2)),
  }));
  const badges = guestProgressBadges(roster, view);
  const palette = exchange === "apos" ? aposPortraitColors : portraitColors;
  const rows = [];
  const subtitleY = verticalPadding + title.length * 25 + 4;
  let rowY = subtitleY + 20;
  for (let start = 0; start < guests.length; start += columns) {
    const entries = guests.slice(start, start + columns);
    const lineCount = Math.max(...entries.map(({ lines }) => lines.length));
    const nameHeight = Math.max(minNameHeight, lineCount * nameLineHeight + 2 * namePadding);
    const height = nameTop + nameHeight + 3;
    rows.push({ entries, y: rowY, height, nameHeight });
    rowY += height + rowGap;
  }

  const height = rowY - rowGap + verticalPadding;
  // Keep tall exports within the canvas dimensions supported on small devices.
  const scale = height <= 2048 ? 2 : Math.min(1, 4096 / height);
  canvas.width = Math.ceil(width * scale);
  canvas.height = Math.min(4096, Math.ceil(height * scale));
  context.scale(scale, scale);
  context.imageSmoothingEnabled = false;
  context.textAlign = "center";
  context.textBaseline = "middle";
  const pattern = portraitPattern(context);
  const grayscaleCanvas = document.createElement("canvas");
  grayscaleCanvas.width = grayscaleCanvas.height = guestPortraitSize;
  const grayscale = grayscaleCanvas.getContext("2d", { willReadFrequently: true });
  if (!grayscale) throw new Error("Grayscale canvas unavailable.");
  fillStepped(context, 0, 0, width, height, 16, color("--gold"));
  fillStepped(context, 4, 4, width - 8, height - 8, 16, outline);
  fillStepped(context, 8, 8, width - 16, height - 16, 12, color("--card"));

  context.font = titleFont;
  context.fillStyle = cream;
  title.forEach((line, index) => context.fillText(line, width / 2, verticalPadding + 12 + index * 25));
  context.font = subtitleFont;
  context.fillStyle = mint;
  context.fillText(guestProgressLabel(view, roster.drawStatus).toUpperCase(), width / 2, subtitleY);
  for (const row of rows) {
    row.entries.forEach(({ guest, lines }, column) => {
      const x = horizontalPadding + column * (tileWidth + columnGap);
      const center = x + tileWidth / 2;
      const badge = badges?.get(guest.id);
      const muted = badges !== null && (!badge || badge.mutedBorder);
      const colors = badge && guestProgressColors[badge.tone];
      const highlighted = badge?.highlightBorder ? colors : undefined;
      context.fillStyle = outline;
      context.fillRect(x, row.y + 3, tileWidth, row.height);
      context.fillStyle = highlighted?.border ?? badge?.mutedBorder ?? (muted ? "#616b65" : "#63816a");
      context.fillRect(x, row.y, tileWidth, row.height);
      context.fillStyle = highlighted?.edge ?? "#102b23";
      context.fillRect(x + 2, row.y + 2, tileWidth - 4, row.height - 4);
      context.fillStyle = muted ? "#29342e" : "#15372f";
      context.fillRect(x + 4, row.y + 4, tileWidth - 8, row.height - 8);
      paintPortrait(context, guest, column, x, row.y, font, mint, pattern, palette, muted ? grayscale : undefined);

      context.font = nameFont;
      context.fillStyle = muted ? "#d1d6cd" : cream;
      const nameY = row.y + nameTop + (row.nameHeight - lines.length * nameLineHeight) / 2;
      lines.forEach((line, index) => context.fillText(line, center, nameY + nameLineHeight * (index + 0.5)));
      if (badge && colors) {
        const status = badge.label.toUpperCase();
        context.font = statusFont;
        const badgeWidth = Math.ceil(context.measureText(status).width) + 8;
        const badgeX = Math.round(center - badgeWidth / 2);
        const badgeY = row.y + 1 - Math.floor(badgeHeight / 2);
        context.fillStyle = colors.border;
        context.fillRect(badgeX, badgeY, badgeWidth, badgeHeight);
        context.fillStyle = colors.badge;
        context.fillRect(badgeX + 1, badgeY + 1, badgeWidth - 2, badgeHeight - 2);
        context.fillStyle = colors.highlight;
        context.fillRect(badgeX + 1, badgeY + 1, badgeWidth - 2, 1);
        context.fillStyle = cream;
        context.fillText(status, center, badgeY + badgeHeight / 2);
      }
    });
  }

  const prefix = exchange === "apos" ? "kiddie-manito-manita" : "manito-manita";
  await downloadCanvasPng(canvas, `${prefix}-${view}-progress.png`);
}
