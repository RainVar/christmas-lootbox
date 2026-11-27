import { type ChangeEvent, useCallback, useEffect, useId, useRef, useState } from "react";
import { maxWishLength, maxWishLinkLength, maxWishlistItems, type WishlistItem } from "./guest-roster";
import { WishlistLinkIcon } from "./wishlist-controls";

const emptyItem: WishlistItem = { text: "", link: "" };

function WishlistRow({ item, index, spare, onChange, onWrapChange }: {
  item: WishlistItem;
  index: number;
  spare: boolean;
  onChange: (item: WishlistItem) => void;
  onWrapChange: (index: number, wrapped: boolean) => void;
}) {
  const [linkOpen, setLinkOpen] = useState(false);
  const linkId = useId();
  const previewText = useRef<HTMLSpanElement>(null);
  const itemNumber = index + 1;
  const singleLine = itemNumber === maxWishlistItems;
  const linkLabel = `${item.link.trim() ? "Edit" : "Add"} link for gift idea ${itemNumber}`;
  const textInput = {
    className: "wishlist-text-input",
    "aria-label": `Gift idea ${itemNumber}`,
    maxLength: maxWishLength,
    autoComplete: "off",
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      onChange({ ...item, text: event.currentTarget.value }),
  };

  useEffect(() => {
    const text = previewText.current;
    if (!text || singleLine) return;
    const observer = new ResizeObserver(() => {
      onWrapChange(index, text.offsetHeight > Number.parseFloat(getComputedStyle(text).lineHeight));
    });
    observer.observe(text);
    return () => observer.disconnect();
  }, [index, onWrapChange, singleLine]);

  return (
    <div className="wishlist-input" data-spare={spare && !linkOpen} data-single-line={singleLine}>
      <span className="wishlist-slot" aria-hidden="true">{itemNumber}</span>
      <div className="wishlist-text-field" data-text={item.text}>
        <div className="wishlist-text-preview" hidden aria-hidden="true">
          <span className="wishlist-two-lines" ref={previewText}>{item.text}</span>
        </div>
        {singleLine
          ? <input type="text" {...textInput} value={item.text.replace(/[\r\n]+/g, " ")} />
          : <textarea rows={1} {...textInput} value={item.text} />}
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
  const [wrappedRows, setWrappedRows] = useState<ReadonlySet<number>>(() => new Set());
  const updateWrap = useCallback((index: number, wrapped: boolean) => {
    setWrappedRows((current) => {
      if (current.has(index) === wrapped) return current;
      const next = new Set(current);
      if (wrapped) next.add(index);
      else next.delete(index);
      return next;
    });
  }, []);
  const occupiedRows = items.reduce((last, item, index) => item.text || item.link ? index + 1 : last, 0);
  const slotCount = Math.max(maxWishlistItems - wrappedRows.size, occupiedRows);
  const slots = Array.from({ length: Math.max(maxWishlistItems, occupiedRows) }, (_, index) => items[index] ?? emptyItem);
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
        {slots.map((item, index) => (
          <WishlistRow key={index} item={item} index={index} spare={index >= slotCount}
            onChange={(value) => updateItem(index, value)} onWrapChange={updateWrap} />
        ))}
      </div>
    </>
  );
}
