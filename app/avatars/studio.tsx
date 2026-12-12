"use client";

import Link from "next/link";
import { type ChangeEvent, type FormEvent, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useExchangeId } from "../exchange-context";
import { exchangePage, organizerPage } from "../exchange-id";
import { logOut } from "../admin/actions";
import { bodyTypes, defaultAvatar, getDefaultAvatar, type AvatarLook } from "../avatar-options";
import { checkDrawAssignments, manageDraw, type DrawIntent } from "../draw/start/actions";
import DrawControls from "../draw/start/draw-start-form";
import { parseGiftBudgetInput } from "../gift-budget";
import { GuestProgressFeedback, GuestProgressToolbar, useGuestProgress } from "../guest-progress-controls";
import { formatGuestReminder, useGuestReminderCopy } from "../guest-reminder";
import {
  getWishlistMinimum, guestsWithPendingProgress, isWishlistMinimum, maxEventNameLength, maxGuestNameLength, maxWishlistItems,
  parseGuestRoster, serializeGuests,
  type Guest, type GuestEdit, type GuestRoster, type SharedGuestRoster,
} from "../guest-roster";
import GuestTile from "../guest-tile";
import { allowDrawView, clearImportedBrowserRoster, loadRoster, readBrowserRoster, updateRoster } from "../roster-client";
import StudioActionDialog from "./studio-action-dialog";

type Notice = { text: string; error?: boolean; undo?: Guest };
type EventDraft = { eventName: string; min: string; wishlistMinimum: string };

function GuestEditor({ guest, notice, busy, onSave, onRemove, onClose, onEdit, onAllowView }: {
  guest: Guest | null;
  notice: Notice | null;
  busy: boolean;
  onSave: (guest: Guest, changes?: GuestEdit) => Promise<boolean>;
  onRemove: (guest: Guest) => Promise<boolean>;
  onClose: () => void;
  onEdit: () => void;
  onAllowView: (guest: Guest) => void;
}) {
  const [name, setName] = useState(guest?.name ?? "");
  const savedBody = guest?.avatar?.body ?? defaultAvatar.body;
  const [body, setBody] = useState(savedBody);
  const [removeArmed, setRemoveArmed] = useState(false);
  const trimmedName = name.trim();
  const canSave = Boolean(trimmedName) && (!guest || trimmedName !== guest.name || body !== savedBody);
  const title = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);

  useLayoutEffect(() => {
    if (!dialog.current || dialog.current.open) return;
    dialog.current.showModal();
    if (!guest) nameInput.current?.focus();
  }, [guest]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !canSave) return;
    const id = guest?.id ?? Array.from(crypto.getRandomValues(new Uint32Array(4)), (part) => part.toString(36)).join("-");
    const changes: GuestEdit = {};
    if (guest && trimmedName !== guest.name) changes.name = trimmedName;
    if (body !== savedBody) changes.body = body;
    if (await onSave(guest ?? { id, name: trimmedName, avatar: getDefaultAvatar(body, id) }, guest ? changes : undefined)) {
      dialog.current?.close();
    }
  }

  return (
    <dialog className="studio-dialog studio-panel" ref={dialog} aria-labelledby={title}
      onClose={onClose} onCancel={(event) => { if (busy) event.preventDefault(); }}>
      <div className="studio-guest-header">
        <h2 id={title}>{guest ? "Edit guest" : "Add guest"}</h2>
        <button className="studio-guest-close" type="button" aria-label="Close" disabled={busy}
          onClick={() => dialog.current?.close()}>
          <span aria-hidden="true">×</span>
        </button>
      </div>
      <form onSubmit={submit}>
        <fieldset className="studio-controls" disabled={busy}>
          <div className="studio-guest-fields">
            <label className="avatar-field">
              Guest name
              <input
                ref={nameInput}
                type="text"
                value={name}
                maxLength={maxGuestNameLength}
                autoComplete="off"
                onChange={(event) => {
                  setName(event.target.value);
                  onEdit();
                }}
                required
              />
            </label>

            <fieldset className="avatar-field">
              <legend>Gender</legend>
              <div className="avatar-segment studio-gender-picker">
                {(Object.keys(bodyTypes) as AvatarLook["body"][]).map((option) => (
                  <label key={option} title={bodyTypes[option]}>
                    <input type="radio" name="gender" value={option} aria-label={bodyTypes[option]}
                      checked={body === option} onChange={() => {
                        setBody(option);
                        onEdit();
                      }} />
                    <span className="studio-gender-mark" aria-hidden="true" />
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
          <button className="game-button studio-guest-save" type="submit" disabled={!canSave}>{guest ? "Save guest" : "Add guest"}</button>
          {notice && !notice.undo && (
            <p className="studio-notice" role={notice.error ? "alert" : "status"} data-error={notice.error}>{notice.text}</p>
          )}
          {guest && (
            <div className="studio-guest-actions">
              <button className="game-button game-button--secondary" type="button" aria-haspopup="dialog" onClick={(event) => {
                event.currentTarget.focus();
                onAllowView(guest);
              }}>
                Allow one view
              </button>
              <button className="game-button game-button--danger studio-guest-remove" type="button" data-armed={removeArmed}
                aria-label={removeArmed ? "Confirm removal" : "Remove guest"} title="Remove guest"
                onBlur={() => setRemoveArmed(false)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && event.repeat) event.preventDefault();
                }}
                onClick={async (event) => {
                  if (!removeArmed) {
                    event.currentTarget.focus();
                    setRemoveArmed(true);
                    return;
                  }
                  setRemoveArmed(false);
                  if (await onRemove(guest)) dialog.current?.close();
                }}>
                <span className="studio-guest-remove-icon" aria-hidden="true" />
              </button>
              <p className="studio-remove-feedback" role="status">{removeArmed ? "Press again to remove." : ""}</p>
            </div>
          )}
        </fieldset>
      </form>
    </dialog>
  );
}

export default function Studio() {
  const exchange = useExchangeId();
  const [roster, setRoster] = useState<SharedGuestRoster | null>(null);
  const guestProgress = useGuestProgress(roster, setRoster);
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [hasBrowserRoster, setHasBrowserRoster] = useState(false);
  const [editing, setEditing] = useState<Guest | null>();
  const [confirmView, setConfirmView] = useState<Guest | null>(null);
  const [confirmWishlistReset, setConfirmWishlistReset] = useState(false);
  const addGuest = useRef<HTMLButtonElement>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [rosterToolsNotice, setRosterToolsNotice] = useState<Notice | null>(null);
  const [drawFeedback, setDrawFeedback] = useState<{ text: string; failedIntent?: DrawIntent } | null>(null);
  const [reminderRefresh, setReminderRefresh] = useState<"pending" | "complete" | { error: string } | null>(null);
  const [eventDraft, setEventDraft] = useState<EventDraft | null>(null);
  const [eventNotice, setEventNotice] = useState<Notice | null>(null);
  const savedEventName = roster?.eventName ?? "";
  const savedMin = roster?.giftBudget ? String(roster.giftBudget.min) : "";
  const savedWishlistMinimum = String(getWishlistMinimum(roster));
  const eventSettings = eventDraft ?? { eventName: savedEventName, min: savedMin, wishlistMinimum: savedWishlistMinimum };
  const eventChanged = eventSettings.eventName !== savedEventName || eventSettings.min !== savedMin ||
    eventSettings.wishlistMinimum !== savedWishlistMinimum;
  const guests = roster?.guests ?? [];
  const hasWishlists = guests.some(({ wishlist }) => wishlist?.length);
  const disabled = busy || !roster;
  const drawOpen = roster?.drawStatus === "open";
  const reminderGuests = roster ? guestsWithPendingProgress(roster) : [];
  const reminderMessage = formatGuestReminder(reminderGuests, drawOpen, savedEventName);
  const { copied: reminderCopied, copyReminder, fallback: copyFallback } = useGuestReminderCopy(reminderMessage);
  const showCopyFallback = reminderGuests.length > 0 && reminderCopied === false;

  useEffect(() => {
    const controller = new AbortController();
    loadRoster(exchange, controller.signal).then((loaded) => {
      if (controller.signal.aborted) return;
      setRoster(loaded);
      setHasBrowserRoster(exchange === "main" && Boolean(readBrowserRoster()));
      if (!loaded) setLoadError("Shared roster storage hasn’t been configured.");
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) {
        setLoadError(error instanceof Error ? error.message : "Couldn’t load the guest roster.");
      }
    });
    return () => controller.abort();
  }, [exchange, loadAttempt]);

  function chooseGuest(guest: Guest | null) {
    setEditing(guest);
    setNotice(null);
  }

  async function changeDraw(intent: DrawIntent) {
    setBusy(true);
    setDrawFeedback(null);
    try {
      const result = await manageDraw(exchange, intent);
      if (result.roster) {
        setRoster(result.roster);
        setRosterToolsNotice(null);
        setDrawFeedback({ text: intent === "open" ? "Guests can now pull a name." : "Previous matches and draw codes cleared." });
      } else {
        setDrawFeedback({ text: result.message, failedIntent: intent });
      }
    } catch {
      setDrawFeedback({ text: "Try again in a moment.", failedIntent: intent });
    } finally {
      setBusy(false);
    }
  }

  async function refreshGuestProgress() {
    if (disabled) return;
    setBusy(true);
    setReminderRefresh("pending");
    try {
      const latest = await loadRoster(exchange);
      if (!latest) throw new Error("The shared roster is unavailable.");
      setRoster(latest);
      setRosterToolsNotice(null);
      setReminderRefresh("complete");
    } catch (error) {
      setReminderRefresh({ error: error instanceof Error ? error.message : "Couldn’t refresh guest progress." });
    } finally {
      setBusy(false);
    }
  }

  function updateEventDraft(field: keyof EventDraft, value: string) {
    setEventDraft({ ...eventSettings, [field]: value });
    setEventNotice(null);
  }

  async function saveEventSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled || !eventChanged) return;
    setBusy(true);
    setEventNotice(null);
    try {
      const giftBudget = parseGiftBudgetInput(eventSettings.min);
      const minimumText = eventSettings.wishlistMinimum.trim();
      const wishlistMinimum = Number(minimumText);
      if (!/^\d+$/.test(minimumText) || !isWishlistMinimum(wishlistMinimum)) {
        throw new Error(`Set a wishlist minimum from 1 to ${maxWishlistItems} gift ideas.`);
      }
      const updated = await updateRoster(exchange, {
        action: "set-event-settings", eventName: eventSettings.eventName, giftBudget, wishlistMinimum,
      });
      setRoster(updated);
      setEventDraft(null);
      setEventNotice({ text: "Event settings saved." });
    } catch (error) {
      setEventNotice({ text: error instanceof Error ? error.message : "Couldn’t save the event settings.", error: true });
    } finally {
      setBusy(false);
    }
  }

  async function commitGuest(guest: Guest, changes?: GuestEdit) {
    setBusy(true);
    setNotice(null);
    try {
      setRoster(await updateRoster(exchange, changes
        ? { action: "edit", id: guest.id, changes }
        : { action: "add", guest }));
      setNotice({ text: "Guest saved." });
      return true;
    } catch (error) {
      setNotice({ text: (error as Error).message, error: true });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function deleteGuest(guest: Guest) {
    setBusy(true);
    setNotice(null);
    try {
      setRoster(await updateRoster(exchange, { action: "remove", id: guest.id }));
      setNotice({ text: `Removed ${guest.name}.`, undo: guest });
      return true;
    } catch (error) {
      setNotice({ text: (error as Error).message, error: true });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function allowGuestView(guest: Guest) {
    setBusy(true);
    setNotice(null);
    try {
      await allowDrawView(exchange, guest.id);
      setNotice({ text: `${guest.name} can open their draw once without a code and get a draw code to save.` });
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : "Couldn’t allow a one-time view.", error: true });
    } finally {
      setBusy(false);
    }
  }

  function exportRoster() {
    const file = new Blob([serializeGuests(guests)], { type: "application/json" });
    const url = URL.createObjectURL(file);
    const download = document.createElement("a");
    download.href = url;
    download.download = exchange === "apos" ? "apos-guest-presets.json" : "guest-presets.json";
    download.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function saveImport(incoming: GuestRoster) {
    setRoster(await updateRoster(exchange, { action: "import", roster: incoming }));
    setNotice(null);
    setRosterToolsNotice({ text: `Imported ${incoming.guests.length} ${incoming.guests.length === 1 ? "guest" : "guests"}.` });
  }

  async function importRoster(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file || disabled) return;

    setBusy(true);
    setRosterToolsNotice(null);
    try {
      if (file.size > 256_000) throw new Error("Choose a roster file smaller than 256 KB.");
      const content = JSON.parse(await file.text()) as unknown;
      await saveImport(parseGuestRoster(content));
    } catch (error) {
      setRosterToolsNotice({
        text: error instanceof SyntaxError ? "That file isn’t valid JSON." : (error as Error).message,
        error: true,
      });
    } finally {
      setBusy(false);
    }
  }

  async function importBrowserRoster() {
    if (exchange !== "main") return;
    const saved = readBrowserRoster();
    if (!saved) {
      setHasBrowserRoster(false);
      setRosterToolsNotice({ text: "There’s no saved roster in this browser.", error: true });
      return;
    }
    setBusy(true);
    setRosterToolsNotice(null);
    try {
      await saveImport(saved.roster);
      clearImportedBrowserRoster(saved.raw);
      setHasBrowserRoster(exchange === "main" && Boolean(readBrowserRoster()));
    } catch (error) {
      setRosterToolsNotice({ text: (error as Error).message, error: true });
    } finally {
      setBusy(false);
    }
  }

  async function resetWishlists() {
    if (disabled) return;
    setBusy(true);
    setRosterToolsNotice(null);
    try {
      setRoster(await updateRoster(exchange, { action: "reset-wishlists" }));
      setRosterToolsNotice({ text: "All wishlists cleared." });
    } catch (error) {
      setRosterToolsNotice({ text: error instanceof Error ? error.message : "Couldn’t reset wishlists.", error: true });
    } finally {
      setBusy(false);
    }
  }

  async function checkDraw() {
    if (busy) return;
    setBusy(true);
    setRosterToolsNotice(null);
    try {
      const result = await checkDrawAssignments(exchange);
      setRosterToolsNotice({ text: result.message, error: !result.ok });
    } catch {
      setRosterToolsNotice({ text: "Couldn’t check the draw. Try again.", error: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="studio">
      <header className="studio-header">
        <div className="studio-header-actions">
          <Link className="game-button game-button--secondary" href={exchangePage(exchange)}>← {exchange === "apos" ? "Apos" : "Manito Manita"}</Link>
          <Link className="game-button game-button--secondary" href={organizerPage(exchange === "apos" ? "main" : "apos")}>
            {exchange === "apos" ? "Main Organizer" : "Manage Apos"}
          </Link>
          <form action={logOut.bind(null, exchange)}>
            <button className="game-button game-button--secondary" type="submit">Sign out</button>
          </form>
        </div>
        <h1>{exchange === "apos" ? "Apos Organizer" : "Organizer"}</h1>
      </header>

      <form className="studio-panel studio-event" onSubmit={saveEventSettings}>
        <label className="avatar-field studio-event-name">
          Event name
          <input type="text" value={eventSettings.eventName} maxLength={maxEventNameLength} autoComplete="off" disabled={disabled}
            onChange={(event) => updateEventDraft("eventName", event.currentTarget.value)} />
        </label>
        <label className="avatar-field">
          Min. gift price (₱)
          <input type="text" inputMode="numeric" value={eventSettings.min} autoComplete="off" disabled={disabled}
            onChange={(event) => updateEventDraft("min", event.currentTarget.value)} />
        </label>
        <label className="avatar-field">
          Min. wishlist items
          <input type="text" inputMode="numeric" value={eventSettings.wishlistMinimum} autoComplete="off" disabled={disabled}
            onChange={(event) => updateEventDraft("wishlistMinimum", event.currentTarget.value)} />
        </label>
        <button className="game-button" type="submit" disabled={disabled || !eventChanged}>Save</button>
        {eventNotice && (
          <p className="studio-notice" role={eventNotice.error ? "alert" : "status"} data-error={eventNotice.error}>
            {eventNotice.text}
          </p>
        )}
      </form>

      <DrawControls roster={roster} loading={!roster && !loadError} disabled={disabled}
        feedback={drawFeedback} onDismissFeedback={() => setDrawFeedback(null)} onChange={changeDraw} />

      <section className="studio-roster studio-panel" aria-labelledby="studio-roster-title">
        <div className="studio-roster-title">
          <div className="studio-roster-heading">
            <h2 id="studio-roster-title">Guests</h2>
            <span aria-label={`${guests.length} guests`}>{guests.length}</span>
          </div>
          {roster && (
            <div className="studio-roster-actions">
              <button className="game-button game-button--secondary" type="button" disabled={disabled} onClick={refreshGuestProgress}>
                {reminderRefresh === "pending" ? "Refreshing…" : "Refresh"}
              </button>
              {reminderGuests.length > 0 && (
                <button className="game-button" type="button" disabled={disabled} onClick={copyReminder}>
                  Copy reminder
                </button>
              )}
            </div>
          )}
          <GuestProgressToolbar progress={guestProgress} disabled={disabled} />
        </div>
        <GuestProgressFeedback progress={guestProgress} disabled={disabled} />
        <p className="studio-live-status" role="status">{reminderRefresh === "complete" ? "Guest progress refreshed." : ""}</p>
        {reminderRefresh && typeof reminderRefresh === "object" && (
          <p className="studio-notice" role="alert" data-error>{reminderRefresh.error}</p>
        )}
        {drawOpen && !roster?.pendingDrawGuestIds && <p className="studio-notice">Refresh to check who still needs to pull.</p>}
        {reminderGuests.length > 0 && reminderCopied && <p className="studio-notice" role="status">Reminder copied.</p>}
        {showCopyFallback && (
          <label className="avatar-field">
            Copy this reminder
            <textarea className="reminder-copy-text" ref={copyFallback} readOnly value={reminderMessage} rows={4}
              onFocus={(event) => event.currentTarget.select()} />
          </label>
        )}

        {guests.length > 0 && (
          <ul className="guest-list studio-guest-list" role="list">
            {guests.map((guest) => {
              const badge = guestProgress.badges?.get(guest.id);
              return (
                <li key={guest.id} className="guest-option">
                  <button
                    className="studio-guest-button"
                    type="button"
                    aria-haspopup="dialog"
                    disabled={busy}
                    onClick={(event) => {
                      event.currentTarget.focus();
                      chooseGuest(guest);
                    }}
                  >
                    <GuestTile name={guest.name} avatar={guest.avatar}
                      status={badge} complete={guestProgress.badges !== null && !badge} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <button className="game-button game-button--secondary studio-add" type="button" ref={addGuest}
          aria-haspopup="dialog" onClick={(event) => {
            event.currentTarget.focus();
            chooseGuest(null);
          }} disabled={disabled}>
          <span aria-hidden="true">+</span> Add guest
        </button>

        {editing === undefined && notice && (
          <div className="studio-notice" data-error={notice.error}>
            <span role={notice.error ? "alert" : "status"}>{notice.text}</span>
            {notice.undo && (
              <button className="game-button game-button--secondary" type="button" disabled={disabled} onClick={() => {
                if (notice.undo) void commitGuest(notice.undo);
              }}>Undo</button>
            )}
          </div>
        )}

        <details className="studio-roster-tools">
          <summary>Roster tools</summary>
          <div className="studio-roster-tool-actions">
            <button className="game-button game-button--secondary" type="button" onClick={exportRoster} disabled={disabled || guests.length === 0}>Export JSON</button>
            <label className="game-button game-button--secondary studio-import" aria-disabled={disabled}>
              Import JSON
              <input type="file" accept=".json,application/json" onChange={importRoster} disabled={disabled} />
            </label>
            {hasBrowserRoster && (
              <button className="game-button game-button--secondary" type="button" onClick={importBrowserRoster} disabled={disabled}>
                Import this browser’s roster
              </button>
            )}
            <button className="game-button game-button--secondary" type="button" disabled={busy} onClick={checkDraw}>
              Check draw
            </button>
            <button className="game-button game-button--danger" type="button" aria-haspopup="dialog"
              disabled={disabled || !hasWishlists} onClick={(event) => {
                event.currentTarget.focus();
                setConfirmWishlistReset(true);
              }}>
              Reset wishlists
            </button>
          </div>
          {rosterToolsNotice && (
            <p className="studio-notice" role={rosterToolsNotice.error ? "alert" : "status"} data-error={rosterToolsNotice.error}>
              {rosterToolsNotice.text}
            </p>
          )}
        </details>
        {loadError ? (
          <>
            <p className="studio-notice" role="alert" data-error>{loadError}</p>
            <button className="game-button game-button--secondary" type="button" onClick={() => {
              setLoadError("");
              setLoadAttempt((attempt) => attempt + 1);
            }}>Try again</button>
          </>
        ) : !roster && <p className="studio-notice" role="status">Loading guests…</p>}
      </section>

      {editing !== undefined && (
        <GuestEditor
          guest={editing}
          notice={notice}
          busy={busy}
          onSave={commitGuest}
          onRemove={deleteGuest}
          onClose={() => {
            setEditing(undefined);
            if (notice?.undo) addGuest.current?.focus();
          }}
          onEdit={() => setNotice(null)}
          onAllowView={setConfirmView}
        />
      )}
      {confirmView && (
        <StudioActionDialog title="Allow one view?"
          message={`${confirmView.name} can view their draw once without a code. They’ll receive a draw code to save.`}
          onDismiss={() => setConfirmView(null)}
          confirm={{ label: "Allow one view", onConfirm: () => allowGuestView(confirmView) }} />
      )}
      {confirmWishlistReset && (
        <StudioActionDialog title="Reset all wishlists?"
          message="This clears every guest’s gift ideas and links. Guests can add new ideas anytime."
          onDismiss={() => setConfirmWishlistReset(false)}
          confirm={{ label: "Reset wishlists", onConfirm: resetWishlists, danger: true }} />
      )}
    </div>
  );
}
