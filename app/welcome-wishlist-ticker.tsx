import { useLayoutEffect, useRef, useState } from "react";
import type { Guest } from "./guest-roster";

export default function WelcomeGuestTicker({ label, guests }: { label: string; guests: readonly Guest[] }) {
  const viewport = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [scrollWidth, setScrollWidth] = useState(0);

  useLayoutEffect(() => {
    const frame = viewport.current;
    const names = list.current;
    if (!frame || !names) return;
    const measure = () => {
      const width = names.offsetWidth;
      setScrollWidth(width > frame.clientWidth ? width : 0);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    observer.observe(names);
    return () => observer.disconnect();
  }, []);

  const scrolling = scrollWidth > 0;
  const names = guests.map(({ id, name }) => <li key={id}>{name}</li>);

  return (
    <section className="welcome-wishlists" aria-labelledby="welcome-wishlists-title">
      <h2 id="welcome-wishlists-title">{label}</h2>
      <div className="welcome-wishlist-scroll" ref={viewport} data-scrolling={scrolling}
        tabIndex={scrolling ? 0 : undefined} onBlur={(event) => { event.currentTarget.scrollLeft = 0; }}>
        <div className="welcome-wishlist-track" style={scrolling ? { animationDuration: `${Math.max(5, scrollWidth / 30)}s` } : undefined}>
          <ul ref={list} role="list">{names}</ul>
          {scrolling && <ul className="welcome-wishlist-repeat" aria-hidden="true">{names}</ul>}
        </div>
      </div>
    </section>
  );
}
