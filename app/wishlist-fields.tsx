import { type ChangeEvent, useCallback, useEffect, useId, useRef, useState } from "react";
import { maxWishLength, maxWishLinkLength, maxWishlistItems, prepareWishlist, type WishlistItem } from "./guest-roster";
import { WishlistLinkIcon } from "./wishlist-controls";

const emptyItem: WishlistItem = { text: "", link: "" };
const fifthItemWidth = 120;
const fifthItemHint = "Item 5 needs to fit on one line.";
let measurement: CanvasRenderingContext2D | null | undefined;

function measureGiftText(text: string) {
  const visibleText = text.trim().replace(/[ \t\n\r\f]+/g, " ");
  measurement ??= document.createElement("canvas").getContext("2d");
  if (!measurement) return Array.from(visibleText).length * 16;
  measurement.font = "500 16px system-ui, sans-serif";
  return measurement.measureText(visibleText).width;
}

export function prepareWishlistDraft(items: readonly WishlistItem[], savedWishlist?: readonly string[]) {
  const result = prepareWishlist(items);
  const fifthItem = result.wishlist[maxWishlistItems - 1];
  if (fifthItem && fifthItem !== savedWishlist?.[maxWishlistItems - 1] && measureGiftText(fifthItem) > fifthItemWidth) {
    throw new Error(fifthItemHint);
  }
  return result;
}

function WishlistRow({ item, index, spare, usesSpare, onChange, onWrapChange }: {
  item: WishlistItem;
  index: number;
  spare: boolean;
  usesSpare: boolean;
  onChange: (item: WishlistItem) => void;
  onWrapChange: (index: number, wrapped: boolean) => void;
}) {
  const [linkOpen, setLinkOpen] = useState(false);
  const [showLimit, setShowLimit] = useState(false);
  const [compositionText, setCompositionText] = useState<string | null>(null);
  const composing = useRef(false);
  const linkId = useId();
  const limitId = useId();
  const previewText = useRef<HTMLSpanElement>(null);
  const itemNumber = index + 1;
  const singleLine = itemNumber === maxWishlistItems;
  const linkLabel = `${item.link.trim() ? "Edit" : "Add"} link for gift idea ${itemNumber}`;
  const textInput = {
    className: "wishlist-text-input",
    "aria-label": `Gift idea ${itemNumber}`,
    maxLength: maxWishLength,
    autoComplete: "off",
  };

  function changeFifthItem(text: string) {
    const width = measureGiftText(text);
    setShowLimit(width > fifthItemWidth);
    if (width <= fifthItemWidth || width < measureGiftText(item.text)) {
      onChange({ ...item, text });
    }
  }

  function changeText(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const text = event.currentTarget.value;
    if (composing.current) setCompositionText(text);
    else if (singleLine) changeFifthItem(text);
    else onChange({ ...item, text });
  }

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
    <div className="wishlist-input" data-spare={spare && !linkOpen} data-uses-spare={usesSpare} data-single-line={singleLine}>
      <span className="wishlist-slot" aria-hidden="true">{itemNumber}</span>
      <div className="wishlist-text-field" data-text={item.text}>
        <div className="wishlist-text-preview" hidden aria-hidden="true">
          <span className="wishlist-two-lines" ref={previewText}>{item.text}</span>
        </div>
        {singleLine
          ? (
            <input
              type="text"
              {...textInput}
              aria-describedby={showLimit ? limitId : undefined}
              value={compositionText ?? item.text.replace(/[\r\n]+/g, " ")}
              onChange={changeText}
              onCompositionStart={() => { composing.current = true; }}
              onCompositionEnd={(event) => {
                composing.current = false;
                setCompositionText(null);
                changeFifthItem(event.currentTarget.value);
              }}
            />
          )
          : <textarea rows={1} {...textInput} value={item.text} onChange={changeText} />}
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
      {singleLine && <p id={limitId} className="wishlist-limit-feedback" role="status">{showLimit ? fifthItemHint : null}</p>}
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
  const totalSlots = Math.max(maxWishlistItems, occupiedRows);
  const slots = Array.from({ length: totalSlots }, (_, index) => items[index] ?? emptyItem);
  const expandedRows = new Set([...wrappedRows].sort((a, b) => a - b).slice(0, totalSlots - slotCount));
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
          <WishlistRow key={index} item={item} index={index} spare={index >= slotCount} usesSpare={expandedRows.has(index)}
            onChange={(value) => updateItem(index, value)} onWrapChange={updateWrap} />
        ))}
      </div>
    </>
  );
}
