import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { formatGuestReminder, useGuestReminderCopy } from "./guest-reminder";
import type { GuestProgressView } from "./guest-progress";
import { guestsWithNoWishlist, guestsWithPendingProgress, type SharedGuestRoster } from "./guest-roster";

export default function WelcomeGuestTicker({ roster }: { roster: SharedGuestRoster }) {
  const viewport = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [scrollWidth, setScrollWidth] = useState(0);
  const [selectedView, setSelectedView] = useState<GuestProgressView>();
  const drawOpen = roster.drawStatus === "open";
  const missingWishlists = useMemo(() => guestsWithNoWishlist(roster), [roster]);
  const pendingDraws = useMemo(() => drawOpen ? guestsWithPendingProgress(roster) : [], [drawOpen, roster]);
  const hasPending = missingWishlists.length > 0 || pendingDraws.length > 0;
  const view = selectedView ?? (pendingDraws.length ? "draw" : "wishlist");
  const nextView = view === "draw" ? "wishlist" : "draw";
  const guests = view === "draw" ? pendingDraws : missingWishlists;
  const canCopy = guests.length > 0;
  const emptyText = view === "wishlist" || drawOpen ? "All set" : "Draw not started";
  const cycleLabel = nextView === "wishlist" ? "Show guests with no wishlist" : "Show guests who haven’t drawn";
  const message = formatGuestReminder(guests, view === "draw", roster.eventName);
  const { copied, copyReminder, fallback } = useGuestReminderCopy(message, 1800);

  useLayoutEffect(() => {
    const frame = viewport.current;
    const names = list.current;
    if (!frame || !names) return;
    frame.scrollLeft = 0;
    const measure = () => {
      const width = names.offsetWidth;
      setScrollWidth(width > frame.clientWidth ? width : 0);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    observer.observe(names);
    return () => observer.disconnect();
  }, [hasPending, view]);

  if (!hasPending) return null;

  const scrolling = scrollWidth > 0;
  const names = canCopy ? guests.map(({ id, name }) => <li key={id}>{name}</li>) : <li>{emptyText}</li>;

  return (
    <>
      <div className="welcome-wishlist-row">
        <section className="welcome-wishlists" aria-labelledby="welcome-wishlists-title" onClick={canCopy ? copyReminder : undefined}>
          <h2 id="welcome-wishlists-title" aria-live="polite">{view === "draw" ? "Haven’t drawn" : "No wishlist"}</h2>
          <div id="welcome-wishlist-names" className="welcome-wishlist-scroll" ref={viewport} data-scrolling={scrolling}
            tabIndex={scrolling ? 0 : undefined} onBlur={(event) => { event.currentTarget.scrollLeft = 0; }}>
            <div key={view} className="welcome-wishlist-track" style={scrolling ? { animationDuration: `${Math.max(5, scrollWidth / 30)}s` } : undefined}>
              <ul ref={list} role="list">{names}</ul>
              {scrolling && <ul className="welcome-wishlist-repeat" aria-hidden="true">{names}</ul>}
            </div>
          </div>
          <button className="welcome-copy-button" type="button" aria-label="Copy reminder" title="Copy reminder"
            disabled={!canCopy} data-copied={copied === true}>
            <span aria-hidden="true" />
          </button>
          <span className="welcome-copy-status" role="status">{copied === true ? "Reminder copied." : ""}</span>
        </section>
        <button className="welcome-cycle-button" type="button" aria-label={cycleLabel} title={cycleLabel}
          aria-controls="welcome-wishlist-names" onClick={() => setSelectedView(nextView)}>
          <span aria-hidden="true" />
        </button>
      </div>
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
