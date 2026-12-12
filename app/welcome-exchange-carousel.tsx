import { type CSSProperties, type PointerEvent, useLayoutEffect, useRef, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { aposExchangeName, exchangeGifts, exchangeIds, exchangePage, type ExchangeId } from "./exchange-id";

const giftSpacing = 82;
const dragHintKey = "manito:exchange-carousel-dragged";
let draggedThisVisit = false;

export default function WelcomeExchangeCarousel({ exchange }: { exchange: ExchangeId }) {
  const router = useRouter();
  const next = exchange === "main" ? "apos" : "main";
  const [pending, startTransition] = useTransition();
  const [offset, setOffset] = useState<number | null>(null);
  const [hideHint, setHideHint] = useState(false);
  const pointer = useRef<{ id: number; x: number; y: number } | null>(null);
  const suppressClick = useRef(false);
  const center = exchangeIds.indexOf(pending ? next : exchange);

  useLayoutEffect(() => {
    if (draggedThisVisit) {
      setHideHint(true);
      return;
    }
    try {
      draggedThisVisit = window.localStorage.getItem(dragHintKey) === "1";
      if (draggedThisVisit) setHideHint(true);
    } catch {
      // The hint still dismisses for this visit when browser storage is unavailable.
    }
  }, []);

  function start(event: PointerEvent<HTMLElement>) {
    if (!event.isPrimary || event.button !== 0 || pending) return;
    suppressClick.current = false;
    pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }

  function move(event: PointerEvent<HTMLElement>) {
    const origin = pointer.current;
    if (!origin || origin.id !== event.pointerId) return;
    const dx = event.clientX - origin.x;
    const dy = Math.abs(event.clientY - origin.y);
    if (!suppressClick.current) {
      if (dy > 8 && dy > Math.abs(dx)) {
        pointer.current = null;
        return;
      }
      if (Math.abs(dx) < 8 || Math.abs(dx) <= dy) return;
      suppressClick.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      if (!draggedThisVisit) {
        draggedThisVisit = true;
        setHideHint(true);
        try {
          window.localStorage.setItem(dragHintKey, "1");
        } catch {
          // Keep the in-memory dismissal when browser storage is unavailable.
        }
      }
    }
    const towardNext = exchange === "main" ? dx < 0 : dx > 0;
    setOffset(towardNext ? Math.sign(dx) * Math.min(Math.abs(dx), giftSpacing) : dx * 0.16);
  }

  function finish(event: PointerEvent<HTMLElement>) {
    if (event.type === "lostpointercapture" && event.target !== event.currentTarget) return;
    const origin = pointer.current;
    if (!origin || origin.id !== event.pointerId) return;
    pointer.current = null;
    setOffset(null);
    if (event.type !== "pointerup" || !suppressClick.current) return;
    const travel = (event.clientX - origin.x) * (exchange === "main" ? -1 : 1);
    if (travel >= giftSpacing / 2) startTransition(() => router.push(exchangePage(next)));
  }

  return (
    <nav className="welcome-exchange-carousel" aria-label="Choose exchange"
      onPointerDown={start} onPointerMove={move} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}
      onDragStart={(event) => event.preventDefault()}
      onClickCapture={(event) => {
        if (event.detail && suppressClick.current) event.preventDefault();
      }}>
      {!hideHint && <span className="welcome-exchange-hint" aria-hidden="true">Drag me</span>}
      <div className="welcome-exchange-track" data-dragging={offset !== null}>
        {exchangeIds.map((id, index) => {
          const distance = index - center + (offset ?? 0) / giftSpacing;
          const depth = Math.min(1, Math.abs(distance));
          const style = {
            "--gift-x": `${distance * giftSpacing}px`,
            "--gift-y": `${depth ** 2 * 10}px`,
            "--gift-angle": `${Math.max(-1, Math.min(1, distance)) * 13}deg`,
            "--gift-scale": 1 - depth * 0.2,
          } as CSSProperties;
          return (
            <Link key={id} className="welcome-exchange-gift" data-exchange={id} href={exchangePage(id)} style={style}
              aria-label={id === "apos" ? aposExchangeName : "Main Exchange"}
              aria-current={id === exchange ? "page" : undefined} prefetch={false} draggable={false}>
              <Image src={exchangeGifts[id]} alt="" width={54} height={54} unoptimized draggable={false} />
              <span>{id === "apos" ? "Apo" : "Main"}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
