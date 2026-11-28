import { useId, useRef, useState } from "react";
import {
  maxWishLength, maxWishLinkLength, maxWishlistItems, prepareWishlist, wishlistPageSize, type WishlistItem,
} from "./guest-roster";
import { useWishlistTextFit, WishlistLinkIcon, wishlistMeasurement, WishlistPager } from "./wishlist-controls";
import { singleLineWishlistText, wishlistFont } from "./wishlist-text";

const emptyItem: WishlistItem = { text: "", link: "" };
// Reserve room for the row number and link button on a 320px screen.
const minimumGiftWidth = 120;
const minimumGiftFont = 12;
const limitHint = "Shorten this gift idea to fit on one line.";

function measureGiftText(text: string) {
  const context = wishlistMeasurement();
  if (!context) return Array.from(text).length * minimumGiftFont;
  context.font = wishlistFont(minimumGiftFont);
  return context.measureText(text).width;
}

export function prepareWishlistDraft(items: readonly WishlistItem[], savedWishlist?: readonly string[]) {
  const result = prepareWishlist(items);
  items.forEach(({ text }, index) => {
    const trimmed = text.trim();
    if (trimmed !== savedWishlist?.[index] && measureGiftText(singleLineWishlistText(trimmed)) > minimumGiftWidth) {
      throw new Error(`Shorten gift idea ${index + 1} to fit on one line.`);
    }
  });
  return result;
}

function WishlistRow({ item, index, onChange }: {
  item: WishlistItem;
  index: number;
  onChange: (item: WishlistItem) => void;
}) {
  const [linkOpen, setLinkOpen] = useState(false);
  const [showLimit, setShowLimit] = useState(false);
  const [compositionText, setCompositionText] = useState<string | null>(null);
  const composing = useRef(false);
  const linkId = useId();
  const limitId = useId();
  const itemNumber = index + 1;
  const text = compositionText ?? singleLineWishlistText(item.text);
  const fit = useWishlistTextFit<HTMLInputElement>(text, 16, minimumGiftWidth);
  const linkLabel = `${item.link.trim() ? "Edit" : "Add"} link for gift idea ${itemNumber}`;

  function changeText(value: string) {
    const width = measureGiftText(value);
    const tooWide = width > minimumGiftWidth;
    const tooLong = value.length > maxWishLength;
    setShowLimit(tooWide || tooLong);
    // A legacy value can be shortened in steps until it fits the current limit.
    if (!tooLong && (!tooWide || width < measureGiftText(singleLineWishlistText(item.text)))) {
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
          aria-describedby={showLimit ? limitId : undefined}
          autoComplete="off"
          {...fit}
          value={text}
          onChange={(event) => {
            if (composing.current) setCompositionText(event.currentTarget.value);
            else changeText(event.currentTarget.value);
          }}
          onCompositionStart={() => { composing.current = true; }}
          onCompositionEnd={(event) => {
            composing.current = false;
            setCompositionText(null);
            changeText(event.currentTarget.value);
          }}
        />
      </div>
      <button
        className="wishlist-link-control"
        type="button"
        data-linked={Boolean(item.link.trim())}
        aria-label={linkLabel}
        aria-expanded={linkOpen}
        aria-controls={linkId}
        title={linkLabel}
        onClick={() => setLinkOpen((open) => !open)}
      >
        <WishlistLinkIcon />
      </button>
      <p id={limitId} className="wishlist-limit-feedback" role="status">{showLimit ? limitHint : null}</p>
      <label className="wishlist-link-entry" id={linkId} hidden={!linkOpen}>
        Link
        <input
          type="url"
          aria-label={`Link for gift idea ${itemNumber}`}
          placeholder="https://"
          autoComplete="off"
          maxLength={maxWishLinkLength}
          value={item.link}
          disabled={!linkOpen}
          onChange={(event) => onChange({ ...item, link: event.currentTarget.value })}
        />
      </label>
    </div>
  );
}

export default function WishlistFields({ items, onChange }: {
  items: readonly WishlistItem[];
  onChange: (items: WishlistItem[]) => void;
}) {
  const [requestedPage, setPage] = useState(0);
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
          return <WishlistRow key={index} item={items[index] ?? emptyItem} index={index} onChange={(value) => updateItem(index, value)} />;
        })}
        <WishlistPager page={page} count={pageCount} onChange={setPage} />
      </div>
    </>
  );
}
