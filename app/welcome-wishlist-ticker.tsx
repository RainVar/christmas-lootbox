import { useLayoutEffect, useRef, useState } from "react";
import { formatGuestReminder, useGuestReminderCopy } from "./guest-reminder";
import type { Guest } from "./guest-roster";

export default function WelcomeGuestTicker({ drawOpen, eventName, guests }: {
  drawOpen: boolean;
  eventName?: string;
  guests: readonly Guest[];
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [scrollWidth, setScrollWidth] = useState(0);
  const message = formatGuestReminder(guests, drawOpen, eventName);
  const { copied, copyReminder, fallback } = useGuestReminderCopy(message, 1800);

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
    <>
      <section className="welcome-wishlists" aria-labelledby="welcome-wishlists-title" onClick={copyReminder}>
        <h2 id="welcome-wishlists-title">{drawOpen ? "Haven’t Pulled" : "No wishlist"}</h2>
        <div className="welcome-wishlist-scroll" ref={viewport} data-scrolling={scrolling}
          tabIndex={scrolling ? 0 : undefined} onBlur={(event) => { event.currentTarget.scrollLeft = 0; }}>
          <div className="welcome-wishlist-track" style={scrolling ? { animationDuration: `${Math.max(5, scrollWidth / 30)}s` } : undefined}>
            <ul ref={list} role="list">{names}</ul>
            {scrolling && <ul className="welcome-wishlist-repeat" aria-hidden="true">{names}</ul>}
          </div>
        </div>
        <button className="welcome-copy-button" type="button" aria-label="Copy reminder" title="Copy reminder" data-copied={copied === true}>
          <span aria-hidden="true" />
        </button>
        <span className="welcome-copy-status" role="status">{copied === true ? "Reminder copied." : ""}</span>
      </section>
      {copied === false && (
        <label className="avatar-field welcome-copy-fallback">
          Copy this reminder
          <textarea className="reminder-copy-text" ref={fallback} readOnly value={message} rows={4}
            onFocus={(event) => event.currentTarget.select()} />
        </label>
      )}
    </>
  );
}
