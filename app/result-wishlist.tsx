import { useState } from "react";
import { wishlistPageSize, type WishlistItem } from "./guest-roster";
import { useWishlistTextFit, WishlistLinkIcon, WishlistPager } from "./wishlist-controls";
import { singleLineWishlistText } from "./wishlist-text";

function GiftText({ text }: { text: string }) {
  const line = singleLineWishlistText(text);
  const fit = useWishlistTextFit<HTMLSpanElement>(line, 15);
  return <span className="wishlist-item-text" title={text} {...fit}>{line}</span>;
}

export default function ResultWishlist({ items, labelledBy }: { items: readonly WishlistItem[]; labelledBy?: string }) {
  const [requestedPage, setPage] = useState(0);
  const pageCount = Math.ceil(items.length / wishlistPageSize);
  const page = Math.min(requestedPage, Math.max(0, pageCount - 1));
  const startIndex = page * wishlistPageSize;
  const pageItems = items.slice(startIndex, startIndex + wishlistPageSize);

  return (
    <section className="wishlist-paper result-wishlist" data-paged={pageCount > 1} aria-labelledby={labelledBy ?? "result-wishlist-title"}>
      {!labelledBy && <h2 id="result-wishlist-title">Wishlist</h2>}
      {items.length ? (
        <ol role="list" aria-label="Gift ideas" start={startIndex + 1}>
          {pageItems.map(({ text, link }, index) => {
            const number = startIndex + index + 1;
            const content = (
              <>
                <span className="wishlist-slot" aria-hidden="true">{number}</span>
                <span className="wishlist-item">
                  <GiftText text={text} />
                </span>
                {link && (
                  <span className="wishlist-link-control" aria-hidden="true">
                    <WishlistLinkIcon />
                  </span>
                )}
              </>
            );
            return (
              <li key={number}>
                {link ? (
                  <a className="wishlist-row" href={link} target="_blank" rel="noopener noreferrer" title="Open gift link in a new tab">
                    {content}
                  </a>
                ) : <div className="wishlist-row">{content}</div>}
              </li>
            );
          })}
        </ol>
      ) : <p>No gift ideas yet.</p>}
      <WishlistPager page={page} count={pageCount} onChange={setPage} />
    </section>
  );
}
