import { useState } from "react";
import { wishlistPageSize, type WishlistItem } from "./guest-roster";
import { WishlistLinkIcon, WishlistPager } from "./wishlist-controls";

export default function ResultWishlist({ items }: { items: readonly WishlistItem[] }) {
  const [page, setPage] = useState(0);
  const start = page * wishlistPageSize;
  const visible = items.slice(start, start + wishlistPageSize);

  return (
    <>
      <section className="wishlist-paper result-wishlist" aria-labelledby="result-wishlist-title">
        <h2 id="result-wishlist-title">Wishlist</h2>
        {visible.length ? (
          <ol role="list" start={start + 1} aria-label="Gift ideas">
            {visible.map(({ text, link }, index) => {
              const number = start + index + 1;
              return (
                <li key={number} data-linked={Boolean(link)}>
                  <span className="wishlist-slot" aria-hidden="true">{number}</span>
                  <span className="wishlist-item">{text}</span>
                  {link && (
                    <a className="wishlist-link-control wishlist-open-link" href={link} target="_blank" rel="noopener noreferrer"
                      aria-label={`Open link for gift idea ${number}`} title="Open gift link">
                      <WishlistLinkIcon />
                      <span>Open link</span>
                    </a>
                  )}
                </li>
              );
            })}
          </ol>
        ) : <p>No gift ideas yet.</p>}
      </section>
      <WishlistPager page={page} hasNext={start + wishlistPageSize < items.length} onChange={setPage} />
    </>
  );
}
