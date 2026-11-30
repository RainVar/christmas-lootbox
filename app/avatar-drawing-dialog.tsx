import { type KeyboardEvent, type PointerEvent, useId, useLayoutEffect, useRef, useState } from "react";
import {
  avatarBackgroundHeight as height, avatarBackgroundWidth as width,
  blankBackgroundDrawing, drawingColorRadix, drawingPalette, drawingPaletteOrder, paintBackgroundPixels,
} from "./avatar-drawing";

type Point = { x: number; y: number };
type Stroke = { pointerId: number; before: string; last: Point; color: number };
type DrawingTool = "Pencil" | "Eraser" | "Fill";
const drawingTools: readonly DrawingTool[] = ["Pencil", "Eraser", "Fill"];
const undoLimit = 32;

function boundedPoint(x: number, y: number): Point {
  return { x: Math.max(0, Math.min(width - 1, x)), y: Math.max(0, Math.min(height - 1, y)) };
}

function pointerCell(event: PointerEvent<HTMLCanvasElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  return boundedPoint(
    Math.floor((event.clientX - rect.left) * width / rect.width),
    Math.floor((event.clientY - rect.top) * height / rect.height),
  );
}

function paintLine(context: CanvasRenderingContext2D, pixels: string[], from: Point, to: Point, color: number) {
  context.fillStyle = drawingPalette[color].color;
  const code = color.toString(drawingColorRadix);
  let { x, y } = from;
  const dx = Math.abs(to.x - x);
  const dy = -Math.abs(to.y - y);
  const stepX = x < to.x ? 1 : -1;
  const stepY = y < to.y ? 1 : -1;
  let error = dx + dy;
  while (true) {
    pixels[y * width + x] = code;
    context.fillRect(x, y, 1, 1);
    if (x === to.x && y === to.y) break;
    const difference = 2 * error;
    if (difference >= dy) {
      error += dy;
      x += stepX;
    }
    if (difference <= dx) {
      error += dx;
      y += stepY;
    }
  }
}

function repaint(canvas: HTMLCanvasElement | null, pixels: readonly string[]) {
  const context = canvas?.getContext("2d");
  if (context) paintBackgroundPixels(context, pixels);
}

function fillRegion(pixels: string[], { x, y }: Point, color: number) {
  const start = y * width + x;
  const target = pixels[start];
  const replacement = color.toString(drawingColorRadix);
  if (target === replacement) return false;

  const region = [start];
  pixels[start] = replacement;

  function addNeighbor(index: number) {
    if (pixels[index] !== target) return;
    pixels[index] = replacement;
    region.push(index);
  }

  for (let i = 0; i < region.length; i++) {
    const index = region[i];
    const column = index % width;
    if (column > 0) addNeighbor(index - 1);
    if (column < width - 1) addNeighbor(index + 1);
    if (index >= width) addNeighbor(index - width);
    if (index < pixels.length - width) addNeighbor(index + width);
  }
  return true;
}

const keyboardMoves: Record<string, Point> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

export default function AvatarDrawingDialog({ initialDrawing, onApply, onClose }: {
  initialDrawing?: string;
  onApply: (pixels: string) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLSpanElement>(null);
  const pixels = useRef<string[]>(null);
  pixels.current ??= (initialDrawing ?? blankBackgroundDrawing).split("");
  const history = useRef<string[]>([]);
  const stroke = useRef<Stroke | null>(null);
  const [hasUndo, setHasUndo] = useState(false);
  const [color, setColor] = useState(7);
  const [tool, setTool] = useState<DrawingTool>("Pencil");
  const [zoom, setZoom] = useState(false);
  const [pan, setPan] = useState(false);
  const [cell, setCell] = useState<Point>({ x: width / 2, y: height / 2 });
  const titleId = useId();
  const tipsId = useId();

  useLayoutEffect(() => {
    if (pixels.current) repaint(canvas.current, pixels.current);
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  useLayoutEffect(() => {
    if (zoom && canvas.current === document.activeElement) cursor.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [cell, zoom]);

  function remember(before: string) {
    if (pixels.current?.join("") === before) return;
    if (history.current.length === undoLimit) history.current.shift();
    history.current.push(before);
    setHasUndo(true);
  }

  function endStroke(pointerId?: number) {
    const active = stroke.current;
    if (!active || (pointerId !== undefined && active.pointerId !== pointerId)) return;
    stroke.current = null;
    remember(active.before);
  }

  function fillAt(point: Point) {
    if (!pixels.current) return;
    const before = pixels.current.join("");
    if (!fillRegion(pixels.current, point, color)) return;
    repaint(canvas.current, pixels.current);
    remember(before);
  }

  function startStroke(event: PointerEvent<HTMLCanvasElement>) {
    if (pan || event.button !== 0 || stroke.current || !pixels.current) return;
    const point = pointerCell(event);
    if (tool === "Fill") {
      fillAt(point);
      return;
    }
    const context = event.currentTarget.getContext("2d");
    if (!context) return;
    const paintColor = tool === "Eraser" ? 0 : color;
    stroke.current = { pointerId: event.pointerId, before: pixels.current.join(""), last: point, color: paintColor };
    event.currentTarget.setPointerCapture(event.pointerId);
    paintLine(context, pixels.current, point, point, paintColor);
  }

  function continueStroke(event: PointerEvent<HTMLCanvasElement>) {
    const active = stroke.current;
    if (!active || active.pointerId !== event.pointerId || !pixels.current) return;
    const context = event.currentTarget.getContext("2d");
    if (!context) return;
    const point = pointerCell(event);
    if (point.x === active.last.x && point.y === active.last.y) return;
    paintLine(context, pixels.current, active.last, point, active.color);
    active.last = point;
  }

  function replacePixels(next: string) {
    pixels.current = next.split("");
    repaint(canvas.current, pixels.current);
  }

  function undo() {
    endStroke();
    const last = history.current.pop();
    if (last !== undefined) replacePixels(last);
    setHasUndo(history.current.length > 0);
  }

  function clear() {
    endStroke();
    const before = pixels.current?.join("") ?? blankBackgroundDrawing;
    replacePixels(blankBackgroundDrawing);
    remember(before);
  }

  function keyboardPaint(event: KeyboardEvent<HTMLCanvasElement>) {
    if (pan || !pixels.current) return;
    const move = keyboardMoves[event.key];
    if (move) {
      event.preventDefault();
      setCell((current) => boundedPoint(current.x + move.x, current.y + move.y));
    } else if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      if (tool === "Fill") {
        fillAt(cell);
        return;
      }
      const context = event.currentTarget.getContext("2d");
      if (!context) return;
      const before = pixels.current.join("");
      paintLine(context, pixels.current, cell, cell, tool === "Eraser" ? 0 : color);
      remember(before);
    }
  }

  function apply() {
    onApply(pixels.current?.join("") ?? blankBackgroundDrawing);
    dialog.current?.close();
  }

  return (
    <dialog ref={dialog} className="background-drawing-dialog" aria-labelledby={titleId} onClose={onClose}>
      <h2 id={titleId}>Draw background</h2>
      <div className="background-drawing-viewport" ref={viewport} data-zoom={zoom} data-pan={pan}>
        <div className="background-drawing-board">
          <canvas
            ref={canvas}
            width={width}
            height={height}
            tabIndex={0}
            aria-label="Pixel canvas"
            aria-describedby={tipsId}
            onKeyDown={keyboardPaint}
            onPointerDown={startStroke}
            onPointerMove={continueStroke}
            onPointerUp={(event) => {
              continueStroke(event);
              endStroke(event.pointerId);
            }}
            onPointerCancel={(event) => endStroke(event.pointerId)}
            onLostPointerCapture={(event) => endStroke(event.pointerId)}
          />
          <span ref={cursor} className="background-drawing-cursor" aria-hidden="true"
            style={{ left: `${cell.x / width * 100}%`, top: `${cell.y / height * 100}%` }} />
        </div>
      </div>
      <span id={tipsId} className="avatar-visually-hidden">Use arrow keys to move and Space to paint.</span>
      <div className="background-drawing-palette" role="group" aria-label="Colors">
        {drawingPaletteOrder.map((index) => {
          const { name, color: swatch } = drawingPalette[index];
          return (
            <button key={name} className="color-swatch" type="button" aria-label={name} title={name}
              aria-pressed={tool !== "Eraser" && color === index} style={{ backgroundColor: swatch }} onClick={() => {
                setColor(index);
                if (tool === "Eraser") setTool("Pencil");
                setPan(false);
              }} />
          );
        })}
      </div>
      <div className="background-drawing-tools" role="group" aria-label="Drawing tools">
        {drawingTools.map((name) => (
          <button key={name} className="game-button game-button--secondary" type="button"
            data-tool={name.toLowerCase()} aria-pressed={tool === name && !pan} onClick={() => {
            setTool(name);
            setPan(false);
          }}>{name}</button>
        ))}
      </div>
      <div className="background-drawing-controls" role="group" aria-label="Canvas controls">
        <button className="game-button game-button--secondary" type="button" disabled={!hasUndo} onClick={undo}>Undo</button>
        <button className="game-button game-button--secondary" type="button" onClick={clear}>Clear</button>
        <button className="game-button game-button--secondary" type="button" aria-pressed={zoom} onClick={() => {
          setZoom(!zoom);
          setPan(false);
          if (zoom) viewport.current?.scrollTo(0, 0);
        }}>2× zoom</button>
        <button className="game-button game-button--secondary" type="button" aria-pressed={pan}
          disabled={!zoom} onClick={() => setPan(!pan)}>Pan</button>
      </div>
      <div className="background-drawing-actions">
        <button className="game-button game-button--secondary" type="button" onClick={() => dialog.current?.close()}>Cancel</button>
        <button className="game-button" type="button" onClick={apply}>Use drawing</button>
      </div>
    </dialog>
  );
}
