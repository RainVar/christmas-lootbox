import { maxWishlistItems, type WishlistItem } from "./guest-roster";
import { WishlistLinkIcon } from "./wishlist-controls";

export default function ResultWishlist({ items, labelledBy }: { items: readonly WishlistItem[]; labelledBy?: string }) {
  return (
    <section className="wishlist-paper result-wishlist" aria-labelledby={labelledBy ?? "result-wishlist-title"}>
      {!labelledBy && <h2 id="result-wishlist-title">Wishlist</h2>}
      {items.length ? (
        <ol role="list" aria-label="Gift ideas">
          {items.map(({ text, link }, index) => {
            const number = index + 1;
            return (
              <li key={number} data-linked={Boolean(link)} data-single-line={number === maxWishlistItems}>
                <span className="wishlist-slot" aria-hidden="true">{number}</span>
                <div className="wishlist-item">
                  <span className="wishlist-two-lines" title={text}>{text}</span>
                </div>
                {link && (
                  <a className="wishlist-link-control" href={link} target="_blank" rel="noopener noreferrer"
                    aria-label={`Open link for gift idea ${number}`} title="Open gift link">
                    <WishlistLinkIcon />
                  </a>
                )}
              </li>
            );
          })}
        </ol>
      ) : <p>No gift ideas yet.</p>}
    </section>
  );
}
