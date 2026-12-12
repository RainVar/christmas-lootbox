import { type CSSProperties, type PointerEvent, useRef, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { aposExchangeName, exchangeGifts, exchangeIds, exchangePage, type ExchangeId } from "./exchange-id";

export default function WelcomeExchangeCarousel({ exchange }: { exchange: ExchangeId }) {
  const router = useRouter();
  const next = exchange === "main" ? "apos" : "main";
  const [pending, startTransition] = useTransition();
  const [offset, setOffset] = useState<number | null>(null);
  const track = useRef<HTMLDivElement>(null);
  const pointer = useRef<{ id: number; x: number; y: number } | null>(null);
  const suppressClick = useRef(false);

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
    }
    const towardNext = exchange === "main" ? dx < 0 : dx > 0;
    const limit = track.current ? track.current.scrollWidth - track.current.clientWidth : Math.abs(dx);
    setOffset(towardNext ? Math.sign(dx) * Math.min(Math.abs(dx), limit) : dx * 0.16);
  }

  function finish(event: PointerEvent<HTMLElement>) {
    if (event.type === "lostpointercapture" && event.target !== event.currentTarget) return;
    const origin = pointer.current;
    if (!origin || origin.id !== event.pointerId) return;
    pointer.current = null;
    setOffset(null);
    if (event.type !== "pointerup" || !suppressClick.current) return;
    const travel = (event.clientX - origin.x) * (exchange === "main" ? -1 : 1);
    if (travel >= 42) startTransition(() => router.push(exchangePage(next)));
  }

  return (
    <nav className="welcome-exchange-carousel" aria-label="Choose exchange"
      onPointerDown={start} onPointerMove={move} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}
      onDragStart={(event) => event.preventDefault()}
      onClickCapture={(event) => {
        if (event.detail && suppressClick.current) event.preventDefault();
      }}>
      <div ref={track} className="welcome-exchange-track" data-position={pending ? next : exchange} data-dragging={offset !== null}
        style={{ "--drag-x": `${offset ?? 0}px` } as CSSProperties}>
        {exchangeIds.map((id) => (
          <Link key={id} className="welcome-exchange-slide" data-exchange={id} href={exchangePage(id)}
            aria-label={id === "apos" ? aposExchangeName : "Main Exchange"}
            aria-current={id === exchange ? "page" : undefined} prefetch={false} draggable={false}>
            <span className="welcome-exchange-item">
              <Image src={exchangeGifts[id]} alt="" width={36} height={36} unoptimized draggable={false} />
              <span>{id === "apos" ? "Apos" : "Main"}</span>
            </span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
