import { useRef, useState } from "react";
import {
  maxWishLength, maxWishlistItems, wishlistPageSize,
} from "./guest-roster";
import { EditWishlistAttachments } from "./wishlist-attachment-dialog";
import { useWishlistTextFit, WishlistLinkIcon, wishlistMeasurement, WishlistPager } from "./wishlist-controls";
import type { WishlistDraftItem } from "./wishlist-image-client";
import { singleLineWishlistText, wishlistFont, wishlistTextFitBuffer } from "./wishlist-text";

const emptyItem: WishlistDraftItem = { text: "", link: "" };
const minimumInputFont = 12;

function measureGiftText(text: string) {
  const context = wishlistMeasurement();
  if (!context) return Array.from(text).length * minimumInputFont;
  context.font = wishlistFont(minimumInputFont);
  return context.measureText(text).width;
}

function WishlistRow({ item, index, onChange, onEditAttachments }: {
  item: WishlistDraftItem;
  index: number;
  onChange: (item: WishlistDraftItem) => void;
  onEditAttachments: () => void;
}) {
  const [compositionText, setCompositionText] = useState<string | null>(null);
  const composing = useRef(false);
  const itemNumber = index + 1;
  const text = compositionText ?? singleLineWishlistText(item.text);
  const fit = useWishlistTextFit<HTMLInputElement>(text, 16, minimumInputFont);
  const hasAttachments = Boolean(item.link.trim() || item.imageId || item.imageFile);
  const attachmentLabel = `${hasAttachments ? "Edit" : "Add"} attachments for gift idea ${itemNumber}`;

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
        data-linked={hasAttachments}
        aria-label={attachmentLabel}
        aria-haspopup="dialog"
        title={attachmentLabel}
        onClick={(event) => {
          event.currentTarget.focus();
          onEditAttachments();
        }}
      >
        <WishlistLinkIcon />
      </button>
    </div>
  );
}

export default function WishlistFields({ items, guestId, onChange }: {
  items: readonly WishlistDraftItem[];
  guestId?: string;
  onChange: (items: WishlistDraftItem[]) => void;
}) {
  const [requestedPage, setPage] = useState(0);
  const [attachmentIndex, setAttachmentIndex] = useState<number | null>(null);
  const slotCount = Math.max(maxWishlistItems, items.length);
  const pageCount = Math.ceil(slotCount / wishlistPageSize);
  const page = Math.min(requestedPage, pageCount - 1);
  const firstIndex = page * wishlistPageSize;
  const visibleSlots = Math.min(wishlistPageSize, slotCount - firstIndex);
  const needsReduction = items.filter((item) => item.text.trim()).length > maxWishlistItems;

  function updateItem(index: number, item: WishlistDraftItem) {
    const next = [...items];
    while (next.length <= index) next.push(emptyItem);
    next[index] = item;
    onChange(next);
  }

  return (
    <>
      {needsReduction && (
        <p className="screen-caption">Clear the gift ideas and attachments you don’t want to keep. You can save up to {maxWishlistItems}.</p>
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
              onEditAttachments={() => setAttachmentIndex(index)}
            />
          );
        })}
        <WishlistPager page={page} count={pageCount} onChange={setPage} />
      </div>
      {attachmentIndex !== null && (
        <EditWishlistAttachments
          itemNumber={attachmentIndex + 1}
          item={items[attachmentIndex] ?? emptyItem}
          guestId={guestId}
          onSave={(item) => updateItem(attachmentIndex, item)}
          onDismiss={() => setAttachmentIndex(null)}
        />
      )}
    </>
  );
}
