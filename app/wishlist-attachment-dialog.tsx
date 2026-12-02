import { type ClipboardEventHandler, type FormEvent, type ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { maxWishLinkLength, prepareWishlistLink, type WishlistItem } from "./guest-roster";
import { compressWishlistImage, type WishlistDraftItem } from "./wishlist-image-client";
import { wishlistImageUrl } from "./wishlist-images";

type DialogControls = {
  title: string;
  onDismiss: () => void;
};

function AttachmentDialog({ title, onDismiss, onPaste, children }: DialogControls & {
  onPaste?: ClipboardEventHandler<HTMLDialogElement>;
  children: (close: () => void) => ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (!element.open) element.showModal();
    const viewport = window.visualViewport;
    if (!viewport) return;
    const measure = () => {
      element.style.setProperty("--attachment-viewport", `${viewport.height}px`);
      element.style.setProperty("--attachment-center", `${viewport.offsetTop + viewport.height / 2}px`);
    };
    measure();
    viewport.addEventListener("resize", measure);
    viewport.addEventListener("scroll", measure, { passive: true });
    return () => {
      viewport.removeEventListener("resize", measure);
      viewport.removeEventListener("scroll", measure);
    };
  }, []);
  const close = () => dialog.current?.close();

  return createPortal(
    <dialog ref={dialog} className="wishlist-attachment-dialog" aria-labelledby={titleId} onClose={onDismiss} onPaste={onPaste}>
      <div className="wishlist-attachment-header">
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="game-button game-button--secondary wishlist-attachment-close"
          aria-label="Close attachments" onClick={close}>×</button>
      </div>
      {children(close)}
    </dialog>,
    document.body,
  );
}

function AttachmentPhoto({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <p className="wishlist-photo-feedback" role="status">Couldn’t load this photo.</p>;
  return (
    // The attachment is already compressed and is mounted only while the dialog is open.
    <img className="wishlist-attachment-photo" src={src} alt={alt} decoding="async" onError={() => setFailed(true)} />
  );
}

export function ViewWishlistAttachments({ item, itemNumber, guestId, onDismiss }: {
  item: WishlistItem;
  itemNumber: number;
  guestId?: string;
  onDismiss: () => void;
}) {
  return (
    <AttachmentDialog title={`Gift idea ${itemNumber}`} onDismiss={onDismiss}>
      {() => (
        <>
          <div className="wishlist-attachment-body">
            <p className="wishlist-attachment-caption">{item.text}</p>
            {item.imageId && guestId && <AttachmentPhoto src={wishlistImageUrl(guestId, item.imageId)} alt={`Photo for ${item.text}`} />}
          </div>
          {item.link && (
            <div className="wishlist-attachment-footer">
              <a className="game-button" href={item.link} target="_blank" rel="noopener noreferrer">Open link</a>
            </div>
          )}
        </>
      )}
    </AttachmentDialog>
  );
}

export function EditWishlistAttachments({ item, itemNumber, guestId, onSave, onDismiss }: {
  item: WishlistDraftItem;
  itemNumber: number;
  guestId?: string;
  onSave: (item: WishlistDraftItem) => void;
  onDismiss: () => void;
}) {
  const inputId = useId();
  const [link, setLink] = useState(item.link);
  const [photo, setPhoto] = useState({ imageId: item.imageId, imageFile: item.imageFile });
  const [preview, setPreview] = useState<string>();
  const [compressing, setCompressing] = useState(false);
  const [error, setError] = useState("");
  const processing = useRef(false);

  useEffect(() => {
    if (!photo.imageFile) return;
    const url = URL.createObjectURL(photo.imageFile);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo.imageFile]);

  const source = photo.imageFile ? preview : photo.imageId && guestId ? wishlistImageUrl(guestId, photo.imageId) : undefined;

  async function choosePhoto(file: File) {
    if (processing.current) return;
    processing.current = true;
    setCompressing(true);
    setError("");
    try {
      const imageFile = await compressWishlistImage(file);
      setPreview(undefined);
      setPhoto({ imageId: undefined, imageFile });
    } catch (error) {
      setError(error instanceof Error ? error.message : "Couldn’t prepare this photo.");
    } finally {
      processing.current = false;
      setCompressing(false);
    }
  }

  function save(event: FormEvent<HTMLFormElement>, close: () => void) {
    event.preventDefault();
    event.stopPropagation();
    if (processing.current) return;
    try {
      onSave({ ...item, ...photo, link: prepareWishlistLink(link, itemNumber) ?? "" });
      close();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Enter a valid link.");
    }
  }

  return (
    <AttachmentDialog title={`Attachments for gift idea ${itemNumber}`} onDismiss={onDismiss}
      onPaste={(event) => {
        const file = Array.from(event.clipboardData.files).find((file) => file.type.startsWith("image/"));
        if (guestId && file) {
          event.preventDefault();
          void choosePhoto(file);
        }
      }}>
      {(close) => (
        <form className="wishlist-attachment-form" onSubmit={(event) => save(event, close)} noValidate>
          <div className="wishlist-attachment-body">
            <label>
              Link
              <input type="url" placeholder="https://" autoComplete="off" maxLength={maxWishLinkLength}
                value={link} onChange={(event) => { setLink(event.currentTarget.value); setError(""); }} />
            </label>
            {guestId && (
              <div className="wishlist-photo-editor">
                {source && <AttachmentPhoto key={source} src={source} alt="Gift photo preview" />}
                <div className="wishlist-photo-actions">
                  <input className="wishlist-photo-file" id={inputId} type="file" accept="image/*" disabled={compressing}
                    aria-label={source ? "Replace photo" : "Choose photo"}
                    onChange={(event) => {
                      const file = event.currentTarget.files?.[0];
                      event.currentTarget.value = "";
                      if (file) void choosePhoto(file);
                    }} />
                  <label htmlFor={inputId} className="game-button game-button--secondary">{source ? "Replace photo" : "Choose photo"}</label>
                  {(photo.imageId || photo.imageFile) && (
                    <button type="button" className="game-button game-button--secondary" disabled={compressing}
                      onClick={() => { setPhoto({ imageId: undefined, imageFile: undefined }); setError(""); }}>Remove photo</button>
                  )}
                </div>
                {compressing ? <p className="wishlist-photo-feedback" role="status">Preparing photo…</p>
                  : !source && <p className="wishlist-photo-feedback">Or paste an image here.</p>}
              </div>
            )}
            {error && <p className="customization-error" role="alert">{error}</p>}
          </div>
          <div className="wishlist-attachment-footer">
            <button className="game-button game-button--secondary" type="button" onClick={close}>Cancel</button>
            <button className="game-button" type="submit" disabled={compressing}>Done</button>
          </div>
        </form>
      )}
    </AttachmentDialog>
  );
}
