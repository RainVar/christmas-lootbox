import { type FormEvent, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  maxWishLength, maxWishLinkLength, maxWishlistItems, prepareWishlistLink, wishlistPageSize, type WishlistItem,
} from "./guest-roster";
import { useWishlistTextFit, WishlistLinkIcon, wishlistMeasurement, WishlistPager } from "./wishlist-controls";
import { singleLineWishlistText, wishlistFont, wishlistTextFitBuffer } from "./wishlist-text";

const emptyItem: WishlistItem = { text: "", link: "" };
const minimumInputFont = 12;

function measureGiftText(text: string) {
  const context = wishlistMeasurement();
  if (!context) return Array.from(text).length * minimumInputFont;
  context.font = wishlistFont(minimumInputFont);
  return context.measureText(text).width;
}

function WishlistLinkDialog({ itemNumber, link, onSave, onDismiss }: {
  itemNumber: number;
  link: string;
  onSave: (link: string) => void;
  onDismiss: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const feedback = useId();
  const [draft, setDraft] = useState(link);
  const [error, setError] = useState("");

  useLayoutEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();
    try {
      onSave(prepareWishlistLink(draft, itemNumber) ?? "");
      dialog.current?.close();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Enter a valid link.");
    }
  }

  return createPortal(
    <dialog ref={dialog} className="wishlist-link-dialog" aria-labelledby={title} onClose={onDismiss}>
      <form onSubmit={save} noValidate>
        <h2 id={title}>Link for gift idea {itemNumber}</h2>
        <label>
          URL
          <input
            type="url"
            placeholder="https://"
            autoComplete="off"
            maxLength={maxWishLinkLength}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? feedback : undefined}
            value={draft}
            onChange={(event) => {
              setDraft(event.currentTarget.value);
              setError("");
            }}
          />
        </label>
        {error && <p id={feedback} className="customization-error" role="alert">{error}</p>}
        <div className="wishlist-link-actions">
          <button className="game-button game-button--secondary" type="button" onClick={() => dialog.current?.close()}>Cancel</button>
          <button className="game-button" type="submit">Done</button>
        </div>
      </form>
    </dialog>,
    document.body,
  );
}

function WishlistRow({ item, index, onChange, onEditLink }: {
  item: WishlistItem;
  index: number;
  onChange: (item: WishlistItem) => void;
  onEditLink: () => void;
}) {
  const [compositionText, setCompositionText] = useState<string | null>(null);
  const composing = useRef(false);
  const itemNumber = index + 1;
  const text = compositionText ?? singleLineWishlistText(item.text);
  const fit = useWishlistTextFit<HTMLInputElement>(text, 16, minimumInputFont);
  const linkLabel = `${item.link.trim() ? "Edit" : "Add"} link for gift idea ${itemNumber}`;

  function changeText(input: HTMLInputElement) {
    const value = input.value;
    const width = measureGiftText(value);
    const availableWidth = input.clientWidth - wishlistTextFitBuffer;
    // A saved value from a wider screen can still be shortened one character at a time.
    if (value.length <= maxWishLength &&
        (width <= availableWidth || width < measureGiftText(singleLineWishlistText(item.text)))) {
      onChange({ ...item, text: value });
    }
  }

  return (
    <div className="wishlist-input">
      <span className="wishlist-slot" aria-hidden="true">{itemNumber}</span>
      <div className="wishlist-text-field">
        <input
          type="text"
          className="wishlist-text-input"
          aria-label={`Gift idea ${itemNumber}`}
          autoComplete="off"
          {...fit}
          value={text}
          onChange={(event) => {
            if (composing.current) setCompositionText(event.currentTarget.value);
            else changeText(event.currentTarget);
          }}
          onCompositionStart={() => { composing.current = true; }}
          onCompositionEnd={(event) => {
            composing.current = false;
            setCompositionText(null);
            changeText(event.currentTarget);
          }}
        />
      </div>
      <button
        className="wishlist-link-control"
        type="button"
        data-linked={Boolean(item.link.trim())}
        aria-label={linkLabel}
        aria-haspopup="dialog"
        title={linkLabel}
        onClick={(event) => {
          event.currentTarget.focus();
          onEditLink();
        }}
      >
        <WishlistLinkIcon />
      </button>
    </div>
  );
}

export default function WishlistFields({ items, onChange }: {
  items: readonly WishlistItem[];
  onChange: (items: WishlistItem[]) => void;
}) {
  const [requestedPage, setPage] = useState(0);
  const [linkIndex, setLinkIndex] = useState<number | null>(null);
  const slotCount = Math.max(maxWishlistItems, items.length);
  const pageCount = Math.ceil(slotCount / wishlistPageSize);
  const page = Math.min(requestedPage, pageCount - 1);
  const firstIndex = page * wishlistPageSize;
  const visibleSlots = Math.min(wishlistPageSize, slotCount - firstIndex);
  const needsReduction = items.filter((item) => item.text.trim()).length > maxWishlistItems;

  function updateItem(index: number, item: WishlistItem) {
    const next = [...items];
    while (next.length <= index) next.push(emptyItem);
    next[index] = item;
    onChange(next);
  }

  return (
    <>
      {needsReduction && (
        <p className="screen-caption">Clear the gift ideas and links you don’t want to keep. You can save up to {maxWishlistItems}.</p>
      )}
      <div className="wishlist-paper wishlist-inputs">
        {Array.from({ length: visibleSlots }, (_, offset) => {
          const index = firstIndex + offset;
          return (
            <WishlistRow
              key={index}
              item={items[index] ?? emptyItem}
              index={index}
              onChange={(value) => updateItem(index, value)}
              onEditLink={() => setLinkIndex(index)}
            />
          );
        })}
        <WishlistPager page={page} count={pageCount} onChange={setPage} />
      </div>
      {linkIndex !== null && (
        <WishlistLinkDialog
          itemNumber={linkIndex + 1}
          link={items[linkIndex]?.link ?? ""}
          onSave={(link) => updateItem(linkIndex, { ...(items[linkIndex] ?? emptyItem), link })}
          onDismiss={() => setLinkIndex(null)}
        />
      )}
    </>
  );
}
