import { avatarPortraitKey, guestPortrait, guestPortraitSize } from "./avatar-sprites";
import { guestProgressLabel, guestsWithPendingProgress, type Guest, type GuestProgressExport, type SharedGuestRoster } from "./guest-roster";
import { downloadCanvasPng, fillStepped, wrapText } from "./png-canvas";

const width = 620;
const padding = 24;
const columns = 3;
const gap = 10;
const tileWidth = (width - 2 * padding - (columns - 1) * gap) / columns;
const portraitHeight = 72;
const nameTop = 79;
const nameLineHeight = 16;
const badgeHeight = 11;
const portraitColors = [
  ["#477961", "#2b5545"],
  ["#506f79", "#314d55"],
  ["#765663", "#4b3848"],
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
  font: string, mint: string, pattern: CanvasPattern, grayscale?: CanvasRenderingContext2D,
) {
  const inset = 6;
  const left = x + inset;
  const top = y + inset;
  const boxWidth = tileWidth - 2 * inset;
  const center = x + tileWidth / 2;
  const [light, dark] = grayscale ? ["#535b56", "#373f3a"] : portraitColors[column];
  const background = context.createRadialGradient(center, top + 24, 0, center, top + 24, boxWidth * 0.7);
  background.addColorStop(0, light);
  background.addColorStop(1, dark);
  context.fillStyle = background;
  context.fillRect(left, top, boxWidth, portraitHeight);

  context.save();
  context.translate(left, top);
  context.fillStyle = pattern;
  context.fillRect(0, 0, boxWidth, portraitHeight);
  context.restore();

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
    context.drawImage(source, center - guestPortraitSize / 2, top + portraitHeight - guestPortraitSize);
    context.globalAlpha = 1;
    return;
  }

  context.fillStyle = grayscale ? "#a3a99f" : mint;
  context.fillRect(center - 18, top + 18, 36, 36);
  context.fillStyle = "#0a231d";
  context.font = `13px ${font}`;
  context.fillText(guest.name[0].toUpperCase(), center, top + 37);
}

export async function downloadGuestProgressPng(roster: SharedGuestRoster, kind: GuestProgressExport) {
  const pendingGuests = guestsWithPendingProgress(roster);
  const includedGuests = kind === "pending" ? pendingGuests : roster.guests;
  if (!includedGuests.length) throw new Error("Guest progress unavailable.");

  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Image canvas unavailable.");

  const theme = window.getComputedStyle(document.body);
  const color = (variable: string) => theme.getPropertyValue(variable).trim();
  const font = color("--font-pixel") || "monospace";
  const titleFont = `16px ${font}`;
  const subtitleFont = `10px ${font}`;
  const nameFont = `10px ${font}`;
  const statusFont = `7px ${font}`;
  const outline = color("--outline");
  const cream = color("--cream");
  const mint = color("--mint");
  const progressBorder = color("--guest-progress-border");
  const progressHighlight = color("--guest-progress-highlight");
  const progressEdge = color("--guest-progress-edge");
  const progressBadge = color("--guest-progress-badge");

  const eventName = (roster.eventName || "Manito Manita").toUpperCase();
  const status = guestProgressLabel(roster.drawStatus).toUpperCase();
  context.font = titleFont;
  const title = wrapText(context, kind === "pending" ? status : eventName, width - 2 * padding);
  context.font = subtitleFont;
  const subtitle = kind === "pending" ? wrapText(context, eventName, width - 2 * padding) : [];
  context.font = nameFont;
  const guests = includedGuests.map((guest) => ({
    guest,
    lines: wrapText(context, guest.name.toUpperCase(), tileWidth - 16),
  }));
  const pending = new Set(pendingGuests.map(({ id }) => id));
  const rows = [];
  const subtitleY = padding + title.length * 25;
  let rowY = subtitleY + subtitle.length * 16 + 11;
  for (let start = 0; start < guests.length; start += columns) {
    const entries = guests.slice(start, start + columns);
    const nameHeight = Math.max(...entries.map(({ lines }) => lines.length)) * nameLineHeight;
    const height = nameTop + nameHeight + 7;
    rows.push({ entries, y: rowY, height });
    rowY += height + gap;
  }

  const height = rowY - gap + padding;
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
  title.forEach((line, index) => context.fillText(line, width / 2, padding + 12 + index * 25));
  context.font = subtitleFont;
  context.fillStyle = mint;
  subtitle.forEach((line, index) => context.fillText(line, width / 2, subtitleY + 8 + index * 16));
  context.font = statusFont;
  const badgeWidth = Math.ceil(context.measureText(status).width) + 8;

  for (const row of rows) {
    row.entries.forEach(({ guest, lines }, column) => {
      const x = padding + column * (tileWidth + gap);
      const center = x + tileWidth / 2;
      const complete = !pending.has(guest.id);
      context.fillStyle = outline;
      context.fillRect(x, row.y + 3, tileWidth, row.height);
      context.fillStyle = complete ? "#616b65" : progressBorder;
      context.fillRect(x, row.y, tileWidth, row.height);
      context.fillStyle = complete ? "#102b23" : progressEdge;
      context.fillRect(x + 2, row.y + 2, tileWidth - 4, row.height - 4);
      context.fillStyle = complete ? "#29342e" : "#15372f";
      context.fillRect(x + 4, row.y + 4, tileWidth - 8, row.height - 8);
      paintPortrait(context, guest, column, x, row.y, font, mint, pattern, complete ? grayscale : undefined);

      context.font = nameFont;
      context.fillStyle = complete ? "#d1d6cd" : cream;
      const nameY = row.y + nameTop;
      lines.forEach((line, index) => context.fillText(line, center, nameY + nameLineHeight * (index + 0.5)));
      if (!complete) {
        const badgeX = Math.round(center - badgeWidth / 2);
        const badgeY = row.y;
        context.fillStyle = progressBorder;
        context.fillRect(badgeX, badgeY, badgeWidth, badgeHeight);
        context.fillStyle = progressBadge;
        context.fillRect(badgeX + 1, badgeY + 1, badgeWidth - 2, badgeHeight - 2);
        context.fillStyle = progressHighlight;
        context.fillRect(badgeX + 1, badgeY + 1, badgeWidth - 2, 1);
        context.fillStyle = cream;
        context.font = statusFont;
        context.fillText(status, center, badgeY + badgeHeight / 2);
      }
    });
  }

  await downloadCanvasPng(canvas, kind === "pending" ? "manito-manita-pending-guests.png" : "manito-manita-guest-progress.png");
}
