import { useId, useState } from "react";
import { maxWishLength, maxWishLinkLength, maxWishlistItems, wishlistPageSize, type WishlistItem } from "./guest-roster";
import { WishlistLinkIcon, WishlistPager } from "./wishlist-controls";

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
  const [page, setPage] = useState(0);
  const start = page * wishlistPageSize;
  const slots = Array.from({ length: wishlistPageSize }, (_, offset) => items[start + offset] ?? emptyItem);
  const nextStart = start + wishlistPageSize;
  const hasNext = nextStart < maxWishlistItems &&
    (items.length > nextStart || slots.every((item) => item.text.trim()));

  function updateItem(index: number, item: WishlistItem) {
    const next = [...items];
    while (next.length <= index) next.push(emptyItem);
    next[index] = item;
    onChange(next);
  }

  return (
    <>
      <div className="wishlist-paper wishlist-inputs">
        {slots.map((item, offset) => {
          const index = start + offset;
          return <WishlistRow key={index} item={item} index={index} onChange={(value) => updateItem(index, value)} />;
        })}
      </div>
      <WishlistPager page={page} hasNext={hasNext} onChange={setPage} />
    </>
  );
}
