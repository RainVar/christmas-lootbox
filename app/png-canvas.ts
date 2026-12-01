export function wrapText(context: CanvasRenderingContext2D, text: string, width: number) {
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

export function fillStepped(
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

export async function downloadCanvasPng(canvas: HTMLCanvasElement, filename: string) {
  let blob: Blob;
  try {
    blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((image) => {
        if (image) resolve(image);
        else reject(new Error("PNG encoding failed."));
      }, "image/png");
    });
  } finally {
    canvas.width = canvas.height = 0;
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
