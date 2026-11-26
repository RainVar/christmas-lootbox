export function WishlistLinkIcon() {
  return <span className="wishlist-link-icon" aria-hidden="true" />;
}

export function WishlistPager({ page, hasNext, onChange }: {
  page: number;
  hasNext: boolean;
  onChange: (page: number) => void;
}) {
  if (page === 0 && !hasNext) return null;
  return (
    <nav className="wishlist-pages" aria-label="Wishlist pages">
      <button className="game-button game-button--secondary" type="button" disabled={page === 0}
        onClick={() => onChange(page - 1)}>Previous</button>
      <span aria-live="polite">Page {page + 1}</span>
      <button className="game-button game-button--secondary" type="button" disabled={!hasNext}
        onClick={() => onChange(page + 1)}>Next</button>
    </nav>
  );
}
