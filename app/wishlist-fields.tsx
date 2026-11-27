import { useId, useState } from "react";
import { maxWishLength, maxWishLinkLength, maxWishlistItems, type WishlistItem } from "./guest-roster";
import { WishlistLinkIcon } from "./wishlist-controls";

const emptyItem: WishlistItem = { text: "", link: "" };

function WishlistRow({ item, index, onChange }: {
  item: WishlistItem;
  index: number;
  onChange: (item: WishlistItem) => void;
}) {
  const [linkOpen, setLinkOpen] = useState(false);
  const linkId = useId();
  const itemNumber = index + 1;
  const linkLabel = `${item.link.trim() ? "Edit" : "Add"} link for gift idea ${itemNumber}`;

  return (
    <div className="wishlist-input">
      <span className="wishlist-slot" aria-hidden="true">{itemNumber}</span>
      <div className="wishlist-text-field" data-text={item.text}>
        <div className="wishlist-text-preview" hidden aria-hidden="true">
          <span className="wishlist-two-lines">{item.text}</span>
        </div>
        <textarea
          rows={1}
          aria-label={`Gift idea ${itemNumber}`}
          maxLength={maxWishLength}
          autoComplete="off"
          value={item.text}
          onChange={(event) => onChange({ ...item, text: event.currentTarget.value })}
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
  const slots = Array.from({ length: Math.max(maxWishlistItems, items.length) }, (_, index) => items[index] ?? emptyItem);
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
          <WishlistRow key={index} item={item} index={index} onChange={(value) => updateItem(index, value)} />
        ))}
      </div>
    </>
  );
}
