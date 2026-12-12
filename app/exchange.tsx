"use client";

import { type FormEvent, type PointerEvent, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type AvatarEditor from "./avatar-fields";
import { defaultAvatar, getRandomAvatarPreset, type AvatarLook } from "./avatar-options";
import { useExchangeId } from "./exchange-context";
import { aposExchangeName, exchangePage, organizerPage } from "./exchange-id";
import CardSurface from "./card-surface";
import { createDraw, demoGuests } from "./draw";
import { formatGiftBudget } from "./gift-budget";
import { GuestProgressFeedback, GuestProgressToolbar, useGuestProgress } from "./guest-progress-controls";
import {
  getWishlistItems, getWishlistMinimum, isDrawCode, prepareWishlist,
  type DrawStatus, type Guest, type GuestCustomization, type SharedGuestRoster,
} from "./guest-roster";
import { loadQuestionStatus } from "./question-client";
import type Messages from "./question-dialog";
import ResultDownload from "./result-download";
import ResultWishlist from "./result-wishlist";
import { drawRecipient, loadGuestRoster, loadRoster, RosterRequestError, updateRoster, viewDraw, viewDrawOnce } from "./roster-client";
import WishlistFields from "./wishlist-fields";
import { prepareWishlistWithPhotos, type WishlistDraftItem } from "./wishlist-image-client";
import WelcomeGuestTicker from "./welcome-wishlist-ticker";

type Screen = "welcome" | "guests" | "pull" | "drawing" | "avatar" | "wishlist" | "wishlist-edit" | "draw-code" | "result";
type Direction = "forward" | "back";

async function loadAvatarComponents() {
  const [cards, portraits] = await Promise.all([import("./guest-tile"), import("./pixel-avatar")]);
  return { GuestTile: cards.default, PixelAvatar: portraits.default };
}

const drawRefreshInterval = 10_000;
const questionRefreshInterval = 30_000;
const pullMessages = [
  { text: "Loading the algorithm…", duration: 800 },
  { text: "Definitely not rigging the results…", duration: 1500 },
  { text: "One last shake…", duration: 750 },
] as const;
const lastPullStep = pullMessages.length - 1;
const recipientCaptions = {
  man: "Your manito",
  woman: "Your manita",
} satisfies Record<AvatarLook["body"], string>;
const drawStatusMessages = {
  closed: "The organizer hasn’t opened the draw yet.",
  "needs-guests": "The draw needs at least two guests.",
} satisfies Record<Exclude<DrawStatus, "open">, string>;

function GiftScene({ opened = false, animateOpening = false, shake }: {
  opened?: boolean;
  animateOpening?: boolean;
  shake?: "soft" | "fast";
}) {
  return (
    <div className="gift-scene" data-opened={opened} data-animate-opening={opened && animateOpening} data-shake={shake} aria-hidden="true">
      <span className="sparkle sparkle-left" />
      <span className="sparkle sparkle-right" />
      <span className="sparkle sparkle-small" />
      <span className="gift" />
    </div>
  );
}

export default function Exchange({ demoDrawOpen, initialRoster, pendingRoster }: {
  demoDrawOpen: boolean;
  initialRoster?: SharedGuestRoster | null;
  pendingRoster?: Promise<SharedGuestRoster | null | undefined>;
}) {
  const [{ screen, direction }, setNavigation] = useState<{ screen: Screen; direction: Direction }>({
    screen: "welcome",
    direction: "forward",
  });
  const controlRequest = useRef(0);
  const setScreen = useCallback((screen: Screen, direction: Direction = "forward") => {
    controlRequest.current++;
    setNavigation({ screen, direction });
  }, []);
  const exchange = useExchangeId();
  const router = useRouter();
  const otherExchange = exchange === "main" ? "apos" : "main";
  const otherLanding = exchangePage(otherExchange);
  const swipeStart = useRef<{ id: number; x: number; y: number } | null>(null);
  const [guests, setGuests] = useState<readonly Guest[]>(exchange === "main" ? demoGuests : []);
  const [avatarComponents, setAvatarComponents] = useState<Awaited<ReturnType<typeof loadAvatarComponents>>>();
  const [sharedDrawStatus, setSharedDrawStatus] = useState<DrawStatus>("closed");
  const [guestId, setGuestId] = useState<string | null>(null);
  const [sharedHasPulled, setSharedHasPulled] = useState(false);
  const [sharedCanViewOnce, setSharedCanViewOnce] = useState(false);
  const [demoDraw, setDemoDraw] = useState<ReadonlyMap<string, string> | null>(null);
  const [demoCodes, setDemoCodes] = useState<ReadonlyMap<string, string>>(() => new Map());
  const [recipient, setRecipient] = useState<Guest | null>(null);
  const [revealCode, setRevealCode] = useState<string | null>(null);
  const [pullStep, setPullStep] = useState(0);
  const [pullAnimationDone, setPullAnimationDone] = useState(false);
  const [demoCustomizations, setDemoCustomizations] = useState<Record<string, GuestCustomization>>({});
  const [draftAvatar, setDraftAvatar] = useState<AvatarLook>(defaultAvatar);
  const [draftWishlist, setDraftWishlist] = useState<WishlistDraftItem[]>([]);
  const [AvatarFields, setAvatarFields] = useState<typeof AvatarEditor | null>(null);
  const [QuestionDialog, setQuestionDialog] = useState<typeof Messages | null>(null);
  const [messageView, setMessageView] = useState<"inbox" | "ask" | null>(null);
  const [unanswered, setUnanswered] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [welcomeRoster, setWelcomeRoster] = useState(initialRoster);
  const [welcomeLoading, setWelcomeLoading] = useState(Boolean(pendingRoster));
  const [guestListRoster, setGuestListRoster] = useState<SharedGuestRoster | null>(initialRoster ?? null);
  const applyRoster = useCallback((roster: SharedGuestRoster) => {
    setWelcomeRoster(roster);
    setGuestListRoster(roster);
    setGuests(roster.guests);
    setSharedDrawStatus(roster.drawStatus);
  }, []);
  const guestProgress = useGuestProgress(guestListRoster, applyRoster, screen === "guests");
  const welcomeRosterRequest = useRef(pendingRoster);
  const title = useRef<HTMLHeadingElement>(null);
  const avatarProfile = useRef<HTMLDivElement>(null);
  const previousScreen = useRef<Screen>("welcome");
  const guest = guests.find(({ id }) => id === guestId);
  const guestPossessive = guest ? `${guest.name}’s ` : "";
  const isDemo = guests === demoGuests;
  const drawStatus = isDemo ? (demoDrawOpen ? "open" : "closed") : sharedDrawStatus;
  const alreadyPulled = isDemo ? guest !== undefined && demoCodes.has(guest.id) : sharedHasPulled;
  const canPull = drawStatus === "open" && !alreadyPulled;
  const guestCaption = isDemo ? "Demo guest list" : guests.length === 0 ? "The organizer hasn’t added any guests yet." : undefined;

  function customizationFor(entry: Guest): GuestCustomization {
    return isDemo ? demoCustomizations[entry.id] ?? entry : entry;
  }

  const guestCustomization = guest && customizationFor(guest);
  const recipientCustomization = recipient && customizationFor(recipient);
  const guestAvatar = guestCustomization?.avatar;
  const recipientAvatar = recipientCustomization?.avatar;
  const recipientCaption = recipientAvatar ? recipientCaptions[recipientAvatar.body] : "Your gift recipient";
  const recipientWishlist = getWishlistItems(recipientCustomization);

  const returnToGuests = useCallback(() => {
    setError("");
    setGuestId(null);
    setSharedHasPulled(false);
    setSharedCanViewOnce(false);
    setRecipient(null);
    setRevealCode(null);
    setUnanswered(0);
    setScreen("guests", "back");
  }, [setScreen]);

  const applyGuestRoster = useCallback((roster: SharedGuestRoster, id: string) => {
    applyRoster(roster);
    if (!roster.guests.some((entry) => entry.id === id)) {
      returnToGuests();
      setError("This guest is no longer on the roster. Choose your name again.");
      return false;
    }
    setSharedHasPulled(roster.hasPulled ?? false);
    setSharedCanViewOnce(roster.canViewOnce ?? false);
    return true;
  }, [applyRoster, returnToGuests]);

  useEffect(() => {
    if (screen !== "welcome") return;
    const request = welcomeRosterRequest.current;
    if (!request) return;
    let active = true;
    function finish(roster?: SharedGuestRoster | null) {
      if (!active) return;
      if (roster !== undefined) {
        setWelcomeRoster(roster);
        setGuestListRoster(roster);
      }
      welcomeRosterRequest.current = undefined;
      setWelcomeLoading(false);
    }
    void request.then(finish, () => finish());
    return () => { active = false; };
  }, [screen]);

  useEffect(() => {
    if (screen !== "pull" || isDemo || !guestId || drawStatus === "open" || busy) return;
    const controller = new AbortController();
    const refresh = async () => {
      try {
        if (document.hidden) return;
        const roster = await loadGuestRoster(exchange, guestId, controller.signal);
        if (roster && !controller.signal.aborted) applyGuestRoster(roster, guestId);
      } catch {
        // Retry background refreshes without interrupting the guest.
      } finally {
        if (!controller.signal.aborted) timer = window.setTimeout(refresh, drawRefreshInterval);
      }
    };
    let timer = window.setTimeout(refresh, drawRefreshInterval);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [applyGuestRoster, busy, drawStatus, exchange, guestId, isDemo, screen]);

  useEffect(() => {
    if (previousScreen.current !== screen) {
      title.current?.focus();
      previousScreen.current = screen;
    }
  }, [screen]);

  useEffect(() => {
    const profileGuestId = guestId;
    if (screen !== "pull" || isDemo || drawStatus !== "open" || !profileGuestId || messageView) return;
    const controller = new AbortController();
    let refreshing = false;

    const refresh = async () => {
      if (document.hidden || refreshing || controller.signal.aborted) return;
      refreshing = true;
      try {
        const { unanswered } = await loadQuestionStatus(exchange, profileGuestId, controller.signal);
        if (!controller.signal.aborted) setUnanswered(unanswered);
      } catch {
        // The inbox can still be opened when the badge request fails.
      } finally {
        refreshing = false;
      }
    };

    void refresh();
    const timer = window.setInterval(refresh, questionRefreshInterval);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [screen, isDemo, drawStatus, exchange, guestId, messageView]);

  useEffect(() => {
    if (screen !== "drawing" || pullAnimationDone) return;

    const timer = window.setTimeout(() => {
      if (pullStep === lastPullStep) {
        setPullAnimationDone(true);
      } else {
        setPullStep(pullStep + 1);
      }
    }, pullMessages[pullStep].duration);

    return () => window.clearTimeout(timer);
  }, [screen, pullStep, pullAnimationDone]);

  useEffect(() => {
    if (screen === "drawing" && pullAnimationDone && recipient && revealCode) setScreen("result");
  }, [screen, pullAnimationDone, recipient, revealCode, setScreen]);

  async function enterExchange() {
    setError("");
    setBusy(true);
    try {
      const roster = welcomeRoster === undefined ? welcomeRosterRequest.current : welcomeRoster;
      const [latest, components] = await Promise.all([
        Promise.resolve(roster).then((value) => value === undefined || (exchange === "apos" && !value?.guests.length)
          ? loadRoster(exchange) : value),
        avatarComponents ?? loadAvatarComponents(),
      ]);
      setAvatarComponents(components);
      setWelcomeRoster(latest);
      setGuestListRoster(latest);
      setGuests(exchange === "main" && !latest?.guests.length ? demoGuests : latest?.guests ?? []);
      setSharedDrawStatus(latest?.drawStatus ?? "closed");
      setGuestId(null);
      setScreen("guests");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Couldn’t load the guest roster.");
    } finally {
      welcomeRosterRequest.current = undefined;
      setWelcomeLoading(false);
      setBusy(false);
    }
  }

  async function confirmGuest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!guest || busy) return;
    if (isDemo) {
      setScreen("pull");
      return;
    }

    setError("");
    setBusy(true);
    try {
      const roster = await loadGuestRoster(exchange, guest.id);
      if (!roster) throw new Error("The shared roster is unavailable. Try again.");
      if (applyGuestRoster(roster, guest.id)) setScreen("pull");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Couldn’t check the draw status.");
    } finally {
      setBusy(false);
    }
  }

  async function pullMatch() {
    if (!guest || busy || !canPull) return;
    controlRequest.current++;
    setError("");
    setBusy(true);
    const animate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setRecipient(null);
    setRevealCode(null);
    if (animate) {
      setPullStep(0);
      setPullAnimationDone(false);
      setScreen("drawing");
    }
    try {
      if (isDemo) {
        const draw = demoDraw ?? createDraw(demoGuests);
        const code = String(Math.floor(Math.random() * 10_000)).padStart(4, "0");
        setDemoDraw(draw);
        setRecipient(demoGuests.find(({ id }) => id === draw.get(guest.id))!);
        setRevealCode(code);
        setDemoCodes((codes) => new Map(codes).set(guest.id, code));
      } else {
        const { revealCode: code, ...match } = await drawRecipient(exchange, guest.id);
        setRecipient(match);
        setRevealCode(code);
        setSharedHasPulled(true);
        if (guestListRoster?.pendingDrawGuestIds?.includes(guest.id)) {
          applyRoster({ ...guestListRoster, pendingDrawGuestIds: guestListRoster.pendingDrawGuestIds.filter((id) => id !== guest.id) });
        }
      }
      if (!animate) setScreen("result");
    } catch (error) {
      if (animate) setScreen("pull", "back");
      if (error instanceof RosterRequestError && error.code === "already-pulled") {
        setSharedHasPulled(true);
        return;
      }
      setError(error instanceof Error ? error.message : "Couldn’t pull a name. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function openSavedDraw() {
    if (!guest || busy) return;
    controlRequest.current++;
    setError("");
    if (isDemo) {
      setScreen("draw-code");
      return;
    }
    setBusy(true);
    try {
      const roster = await loadGuestRoster(exchange, guest.id);
      if (!roster) throw new Error("The shared roster is unavailable. Try again.");
      if (applyGuestRoster(roster, guest.id) && roster.hasPulled) setScreen("draw-code");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Couldn’t check your saved draw. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function viewMatchOnce() {
    if (!guest || busy || !sharedCanViewOnce) return;
    setError("");
    setBusy(true);
    try {
      const { revealCode: code, ...match } = await viewDrawOnce(exchange, guest.id);
      setRecipient(match);
      setRevealCode(code);
      setSharedCanViewOnce(false);
      setScreen("result");
    } catch (error) {
      if (error instanceof RosterRequestError && error.code === "view-unavailable") setSharedCanViewOnce(false);
      setError(error instanceof Error ? error.message : "Couldn’t open your draw. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function viewMatch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!guest || busy) return;
    const code = new FormData(event.currentTarget).get("code");
    if (!isDrawCode(code)) {
      setError("Enter a four-digit draw code.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      if (isDemo) {
        const match = demoGuests.find(({ id }) => id === demoDraw?.get(guest.id));
        if (!match || demoCodes.get(guest.id) !== code) throw new Error("That draw code is incorrect.");
        setRecipient(match);
      } else {
        setRecipient(await viewDraw(exchange, guest.id, code));
      }
      setRevealCode(code);
      setScreen("result");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Couldn’t open your draw. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function editWishlist() {
    setDraftWishlist(getWishlistItems(guestCustomization));
    setError("");
    setScreen("wishlist-edit");
  }

  async function editAvatar() {
    const request = ++controlRequest.current;
    try {
      if (!AvatarFields) {
        const { default: Fields } = await import("./avatar-fields");
        if (request !== controlRequest.current) return;
        setAvatarFields(() => Fields);
      }
      setDraftAvatar(guestAvatar ?? defaultAvatar);
      setError("");
      setScreen("avatar");
    } catch {
      if (request === controlRequest.current) setError("Couldn’t load the avatar editor. Try again.");
    }
  }

  async function openMessages(kind: "inbox" | "ask") {
    const request = ++controlRequest.current;
    setError("");
    try {
      if (!QuestionDialog) {
        const { default: Dialog } = await import("./question-dialog");
        if (request !== controlRequest.current) return;
        setQuestionDialog(() => Dialog);
      }
      setMessageView(kind);
    } catch {
      if (request === controlRequest.current) setError("Couldn’t open messages. Try again.");
    }
  }

  async function saveCustomization(
    changes: GuestCustomization | (() => Promise<GuestCustomization>),
    returnScreen: "pull" | "wishlist" = "pull",
  ) {
    if (!guest || busy) return;

    setError("");
    setBusy(true);
    try {
      const customization = typeof changes === "function" ? await changes() : changes;
      if (isDemo) {
        setDemoCustomizations((current) => ({
          ...current,
          [guest.id]: { ...current[guest.id], ...customization },
        }));
      } else {
        const roster = await updateRoster(exchange, { action: "edit", id: guest.id, changes: customization });
        applyRoster(roster);
      }
      if (returnScreen === "wishlist") setDraftWishlist([]);
      setScreen(returnScreen);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Couldn’t save your changes.");
    } finally {
      setBusy(false);
    }
  }

  function returnToPull() {
    setError("");
    setScreen("pull", "back");
  }

  function returnToWishlist() {
    setError("");
    setDraftWishlist([]);
    setScreen("wishlist", "back");
  }

  const showGuestProfile = screen === "pull" || screen === "wishlist" || screen === "wishlist-edit" || screen === "avatar";
  const eventName = welcomeRoster?.eventName;
  const GuestTile = avatarComponents?.GuestTile;
  const PixelAvatar = avatarComponents?.PixelAvatar;
  const giftBudget = guestListRoster?.giftBudget;
  const wishlistMinimum = getWishlistMinimum(guestListRoster);
  const wishlistRequirements = !isDemo && (
    <p className="wishlist-budget">
      {giftBudget && <>Min. <strong>{formatGiftBudget(giftBudget)}</strong> · </>}
      <strong>{wishlistMinimum}</strong> {wishlistMinimum === 1 ? "idea required" : "ideas required"}
    </p>
  );
  function startWelcomeSwipe(event: PointerEvent<HTMLDivElement>) {
    if (screen !== "welcome" || event.pointerType !== "touch") return;
    swipeStart.current = null;
    if (!event.isPrimary || !(event.target instanceof Element)) return;
    if (!event.target.closest(".card-surface") || event.target.closest("a, button, input, select, textarea")) return;
    swipeStart.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }

  function finishWelcomeSwipe(event: PointerEvent<HTMLDivElement>) {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (screen !== "welcome" || !start || start.id !== event.pointerId || busy) return;
    const horizontal = (event.clientX - start.x) * (exchange === "main" ? -1 : 1);
    const vertical = Math.abs(event.clientY - start.y);
    if (horizontal >= 56 && horizontal > vertical * 1.4) router.push(otherLanding);
  }

  const card = (
    <div key={screen} className="card-frame" data-screen={screen} data-direction={direction}
      onPointerDown={screen === "welcome" ? startWelcomeSwipe : undefined}
      onPointerUp={screen === "welcome" ? finishWelcomeSwipe : undefined}
      onPointerCancel={screen === "welcome" ? () => { swipeStart.current = null; } : undefined}>
      {screen === "welcome" && eventName && (exchange !== "apos" || eventName !== aposExchangeName) && (
        <div className="welcome-event-shadow"><p className="welcome-event">{eventName}</p></div>
      )}
      {screen === "welcome" && welcomeLoading && (
        <div className="welcome-event-shadow welcome-roster-placeholder" aria-hidden="true">
          <p className="welcome-event">&nbsp;</p>
        </div>
      )}
      {showGuestProfile && guest && PixelAvatar && (
        <div className="guest-profile" ref={avatarProfile}>
          <PixelAvatar look={screen === "avatar" ? draftAvatar : guestAvatar ?? defaultAvatar} placement="profile"
            label={screen === "avatar" ? "Live avatar preview" : undefined} />
        </div>
      )}
      <CardSurface labelledBy="exchange-title">
        {screen === "welcome" && (
          <>
            <GiftScene />
            <h1 id="exchange-title" className="welcome-title" ref={title} tabIndex={-1}>
              {exchange === "apos" && <small className="apos-title-tag">Apos</small>}
              <span>Manito</span>{" "}
              <span>Manita</span>
            </h1>
            <p className="welcome-caption"><Link href={organizerPage(exchange)} prefetch={false}>Secret Santa</Link></p>
            <button className="game-button" onClick={enterExchange} disabled={busy}>
              {busy ? "Loading guests…" : "Enter"}<span className="button-arrow" aria-hidden="true" />
            </button>
            <Link className="welcome-exchange-arrow" data-destination={otherExchange} href={otherLanding} prefetch={false}
              aria-label={otherExchange === "apos" ? `Go to ${aposExchangeName}` : "Go to Main Exchange"}>
              <span aria-hidden="true" />
            </Link>
            {error && <p className="customization-error" role="alert">{error}</p>}
          </>
        )}

        {screen === "guests" && GuestTile && (
          <>
            <div className="guest-selection-heading">
              <h1 id="exchange-title" ref={title} tabIndex={-1}>Who are you?</h1>
              {!isDemo && <GuestProgressToolbar progress={guestProgress} disabled={busy} />}
            </div>
            <GuestProgressFeedback progress={guestProgress} disabled={busy} />
            {guestCaption && <p className="screen-caption" id="guest-caption">{guestCaption}</p>}
            <form className="guest-form" onSubmit={confirmGuest}>
              <div
                className="guest-list"
                role="radiogroup"
                aria-labelledby="exchange-title"
                aria-describedby={guestCaption ? "guest-caption" : undefined}
              >
                {guests.map((entry) => {
                  const { id, name } = entry;
                  const { avatar } = customizationFor(entry);
                  const badge = guestProgress.badges?.get(id);
                  return (
                    <label className="guest-option" key={id}>
                      <input
                        type="radio"
                        name="guest"
                        value={id}
                        checked={guestId === id}
                        disabled={busy}
                        onChange={() => setGuestId(id)}
                      />
                      <GuestTile name={name} avatar={avatar ?? null}
                        status={badge} complete={guestProgress.badges !== null && !badge} />
                    </label>
                  );
                })}
              </div>
              {error && <p className="customization-error" role="alert">{error}</p>}
              <button className="game-button" type="submit" disabled={!guest || busy}>
                {busy ? "Checking draw…" : "Continue"}<span className="button-arrow" aria-hidden="true" />
              </button>
              <button className="game-button game-button--secondary" type="button" onClick={() => setScreen("welcome", "back")} disabled={busy}>
                Back
              </button>
            </form>
          </>
        )}

        {screen === "pull" && (
          <>
            <GiftScene opened={alreadyPulled} />
            <h1 id="exchange-title" ref={title} tabIndex={-1}>
              {alreadyPulled ? <>Draw complete, {guest?.name}!</> : <>Ready, {guest?.name}?</>}
            </h1>
            {alreadyPulled ? (
              <div className="draw-actions">
                <button className="game-button draw-button" type="button" disabled>
                  Already pulled
                  <span className="button-lock" aria-hidden="true" />
                </button>
                <button
                  className="game-button draw-view-button"
                  type="button"
                  aria-label="View my draw"
                  title="View my draw"
                  disabled={busy}
                  onClick={openSavedDraw}
                >
                  <span className="button-eye" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <button
                className="game-button draw-button"
                onClick={pullMatch}
                disabled={!canPull || busy}
                aria-describedby={drawStatus === "open" ? undefined : "draw-status"}
              >
                {canPull && busy ? "Getting your match…" : "Pull a name"}
                {!canPull && <span className="button-lock" aria-hidden="true" />}
              </button>
            )}
            {drawStatus !== "open" && (
              <p id="draw-status" className="screen-caption">
                {drawStatusMessages[drawStatus]}
              </p>
            )}
            {error && <p className="customization-error" role="alert">{error}</p>}
            <button className="game-button wishlist-button" type="button" onClick={() => setScreen("wishlist")} disabled={busy}>
              Wishlist
            </button>
            <div className="guest-action-row">
              <button className="game-button game-button--secondary profile-edit-button" type="button" onClick={editAvatar} disabled={busy}>
                {PixelAvatar && <PixelAvatar look={guestAvatar ?? defaultAvatar} />}
                <span>Edit avatar</span>
              </button>
              {!isDemo && (
                <button className="game-button game-button--secondary message-button" type="button" disabled={busy}
                  aria-label={unanswered ? `Inbox, ${unanswered} unanswered ${unanswered === 1 ? "question" : "questions"}` : undefined}
                  aria-haspopup="dialog" onClick={() => void openMessages("inbox")}>
                  <svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor" shapeRendering="crispEdges" aria-hidden="true">
                    <path fillRule="evenodd" d="M2 1H14V2H15V11H14V12H7V13H6V14H5V15H3V12H2V11H1V2H2ZM3 3V10H5V12L7 10H13V3Z" />
                    <path d="M4 6H6V8H4ZM7 6H9V8H7ZM10 6H12V8H10Z" />
                  </svg>
                  <span>Inbox</span>
                  {unanswered > 0 && <span className="message-badge" aria-hidden="true">{unanswered}</span>}
                </button>
              )}
            </div>
            <button className="game-button game-button--secondary" onClick={returnToGuests} disabled={busy}>
              Back
            </button>
          </>
        )}

        {screen === "drawing" && (
          <>
            <h1 id="exchange-title" className="pull-heading" ref={title} tabIndex={-1}>Pulling a name</h1>
            <div className="pull-dialog" role="status" aria-atomic="true">
              <span className="pull-message" key={pullStep}>{pullMessages[pullStep].text}</span>
            </div>
            <GiftScene shake={pullStep === lastPullStep ? "fast" : "soft"} />
          </>
        )}

        {screen === "avatar" && AvatarFields && (
          <>
            <div className="avatar-editor-heading">
              <h1 id="exchange-title" ref={title} tabIndex={-1}>{guestPossessive}avatar</h1>
              <button className="avatar-reset-button" type="button" aria-label="Reset avatar" title="Reset to a random default avatar"
                disabled={busy} onClick={() => {
                  setDraftAvatar(getRandomAvatarPreset(draftAvatar));
                  setError("");
                }}>
                <span className="avatar-reset-icon" aria-hidden="true" />
                Reset
              </button>
            </div>
            <form className="guest-avatar-form" onSubmit={(event) => {
              event.preventDefault();
              saveCustomization({ avatar: draftAvatar });
            }}>
              <fieldset className="customization-fields" disabled={busy}>
                <AvatarFields look={draftAvatar} preview={avatarProfile} onChange={setDraftAvatar} />
              </fieldset>
              <div className="guest-avatar-actions">
                {error && <p className="customization-error" role="alert">{error}</p>}
                <button className="game-button game-button--secondary" type="button" onClick={returnToPull} disabled={busy}>Back</button>
                <button className="game-button" type="submit" disabled={busy}>{busy ? "Saving…" : "Save avatar"}</button>
              </div>
            </form>
          </>
        )}

        {screen === "wishlist" && (
          <>
            <h1 id="exchange-title" ref={title} tabIndex={-1}>{guestPossessive}wishlist</h1>
            {wishlistRequirements}
            <ResultWishlist items={getWishlistItems(guestCustomization)} labelledBy="exchange-title" guestId={guest?.id} />
            <button className="game-button" type="button" onClick={editWishlist}>Edit wishlist</button>
            <button className="game-button game-button--secondary" type="button" onClick={returnToPull}>Back</button>
          </>
        )}

        {screen === "wishlist-edit" && (
          <>
            <h1 id="exchange-title" ref={title} tabIndex={-1}>Edit {guestPossessive}wishlist</h1>
            {wishlistRequirements}
            <form className="exchange-wishlist" onSubmit={(event) => {
              event.preventDefault();
              if (!guest) return;
              void saveCustomization(
                () => isDemo ? Promise.resolve(prepareWishlist(draftWishlist)) : prepareWishlistWithPhotos(exchange, guest.id, draftWishlist),
                "wishlist",
              );
            }}>
              <fieldset className="customization-fields" disabled={busy}>
                <WishlistFields items={draftWishlist} guestId={isDemo ? undefined : guest?.id} onChange={setDraftWishlist} />
              </fieldset>
              {error && <p className="customization-error" role="alert">{error}</p>}
              <button className="game-button" type="submit" disabled={busy}>{busy ? "Saving…" : "Save wishlist"}</button>
              <button className="game-button game-button--secondary" type="button" onClick={returnToWishlist} disabled={busy}>Back</button>
            </form>
          </>
        )}

        {screen === "draw-code" && (
          <>
            <h1 id="exchange-title" ref={title} tabIndex={-1}>View my draw</h1>
            {sharedCanViewOnce ? (
              <>
                <p className="screen-caption">The organizer allowed one extra view.</p>
                <button className="game-button" type="button" onClick={viewMatchOnce} disabled={busy}>
                  View once
                </button>
              </>
            ) : (
              <>
                <p className="screen-caption">No code? Ask the organizer.</p>
                <form className="draw-start-form" onSubmit={viewMatch}>
                  <label className="avatar-field draw-code-field">
                    Draw code
                    <input type="password" name="code" inputMode="numeric" autoComplete="off"
                      pattern="[0-9]{4}" maxLength={4} required disabled={busy} />
                  </label>
                  <button className="game-button" type="submit" disabled={busy}>
                    {busy ? "Opening your draw…" : "View draw"}
                  </button>
                </form>
              </>
            )}
            {error && <p className="customization-error" role="alert">{error}</p>}
            <button className="game-button game-button--secondary" type="button" onClick={returnToPull} disabled={busy}>Back</button>
          </>
        )}

        {screen === "result" && (
          <>
            <GiftScene opened animateOpening />
            <div className="match-ticket">
              {recipientAvatar && PixelAvatar && (
                <div className="match-avatar"><PixelAvatar look={recipientAvatar} /></div>
              )}
              <h1 id="exchange-title" ref={title} tabIndex={-1}>
                <span className="match-caption">
                  {recipientCaption}
                </span>
                <span className="match-name">{recipient?.name}</span>
              </h1>
            </div>
            <ResultWishlist items={recipientWishlist} guestId={recipient?.id} />
            {revealCode && (
              <p className="result-code">Draw code <strong>{revealCode}</strong></p>
            )}
          </>
        )}
      </CardSurface>
      {screen === "welcome" && welcomeRoster && (
        <WelcomeGuestTicker roster={welcomeRoster} />
      )}
      {screen === "welcome" && welcomeLoading && <div className="welcome-wishlists welcome-roster-placeholder" aria-hidden="true" />}
    </div>
  );

  if (screen !== "result") {
    return (
      <>
        {card}
        {messageView === "inbox" && guest && QuestionDialog && (
          <QuestionDialog kind="inbox" guest={guest} onCountChange={setUnanswered} onClose={() => setMessageView(null)} />
        )}
      </>
    );
  }

  return (
    <div className="result-layout">
      {card}
      <div className="result-actions">
        {recipient && (
          <ResultDownload
            name={recipient.name}
            caption={recipientCaption}
            avatar={recipientAvatar}
            wishlist={recipientWishlist}
            revealCode={revealCode}
          />
        )}
        <button className="game-button game-button--secondary" type="button" onClick={returnToGuests}>Back</button>
        {!isDemo && guest && recipient && revealCode && (
          <button className="game-button game-button--secondary result-question-button" type="button"
            onClick={() => void openMessages("ask")}>Ask a question</button>
        )}
        {error && <p className="customization-error" role="alert">{error}</p>}
      </div>
      {messageView === "ask" && guest && recipient && revealCode && QuestionDialog && (
        <QuestionDialog kind="ask" guest={guest} recipient={recipient} code={revealCode}
          onClose={() => setMessageView(null)} />
      )}
    </div>
  );
}
