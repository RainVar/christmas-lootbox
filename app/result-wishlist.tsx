import { useState } from "react";
import { wishlistPageSize, type WishlistItem } from "./guest-roster";
import { ViewWishlistAttachments } from "./wishlist-attachment-dialog";
import { useWishlistTextFit, WishlistLinkIcon, WishlistPager } from "./wishlist-controls";
import { wishlistImageUrl } from "./wishlist-images";
import { singleLineWishlistText } from "./wishlist-text";

function GiftText({ text }: { text: string }) {
  const line = singleLineWishlistText(text);
  const fit = useWishlistTextFit<HTMLSpanElement>(line, 15);
  return <span className="wishlist-item-text" title={text} {...fit}>{line}</span>;
}

export default function ResultWishlist({ items, labelledBy, guestId }: {
  items: readonly WishlistItem[];
  labelledBy?: string;
  guestId?: string;
}) {
  const [requestedPage, setPage] = useState(0);
  const [attachmentIndex, setAttachmentIndex] = useState<number | null>(null);
  const pageCount = Math.ceil(items.length / wishlistPageSize);
  const page = Math.min(requestedPage, Math.max(0, pageCount - 1));
  const startIndex = page * wishlistPageSize;
  const pageItems = items.slice(startIndex, startIndex + wishlistPageSize);
  const attachmentItem = attachmentIndex === null ? undefined : items[attachmentIndex];

  return (
    <section className="wishlist-paper result-wishlist" data-paged={pageCount > 1} aria-labelledby={labelledBy ?? "result-wishlist-title"}>
      {!labelledBy && <h2 id="result-wishlist-title">Wishlist</h2>}
      {items.length ? (
        <ol role="list" aria-label="Gift ideas" start={startIndex + 1}>
          {pageItems.map(({ text, link, imageId }, index) => {
            const number = startIndex + index + 1;
            const label = `Open attachments for gift idea ${number}`;
            return (
              <li key={number}>
                <div className="wishlist-row">
                  <span className="wishlist-slot" aria-hidden="true">{number}</span>
                  <span className="wishlist-item"><GiftText text={text} /></span>
                  {imageId && guestId ? (
                    <button className="wishlist-link-control" type="button" aria-haspopup="dialog"
                      title={label} aria-label={label} onClick={() => setAttachmentIndex(number - 1)}>
                      <WishlistLinkIcon />
                    </button>
                  ) : link && (
                    <a className="wishlist-link-control" href={link} target="_blank" rel="noopener noreferrer"
                      title={`Open link for gift idea ${number}`} aria-label={`Open link for gift idea ${number}`}>
                      <WishlistLinkIcon />
                    </a>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      ) : <p>No gift ideas yet.</p>}
      <WishlistPager page={page} count={pageCount} onChange={setPage} />
      {attachmentItem?.imageId && guestId && (
        <ViewWishlistAttachments title={attachmentItem.text} link={attachmentItem.link} src={wishlistImageUrl(guestId, attachmentItem.imageId)}
          onDismiss={() => setAttachmentIndex(null)} />
      )}
    </section>
  );
}
