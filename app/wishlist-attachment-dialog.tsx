import { type ClipboardEventHandler, type FormEvent, type ReactNode, type ReactEventHandler, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { maxWishLinkLength, prepareWishlistLink } from "./guest-roster";
import { compressWishlistImage, type WishlistDraftItem } from "./wishlist-image-client";
import { useExchangeId } from "./exchange-context";
import { wishlistImageUrl } from "./wishlist-images";
import photoStyles from "./wishlist-photo-viewer.module.css";

type DialogControls = {
  title: string;
  onDismiss: () => void;
};

function AttachmentDialog({ title, onDismiss, onPaste, photoViewer, children }: DialogControls & {
  onPaste?: ClipboardEventHandler<HTMLDialogElement>;
  photoViewer?: boolean;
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
    <dialog ref={dialog} className={photoViewer ? `wishlist-attachment-dialog ${photoStyles.viewer}` : "wishlist-attachment-dialog"}
      aria-labelledby={titleId} onClose={onDismiss} onPaste={onPaste}>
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

function AttachmentPhoto({ src, alt, width, onLoad }: {
  src: string; alt: string; width?: number; onLoad?: ReactEventHandler<HTMLImageElement>;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) return <p className="wishlist-photo-feedback" role="status">Couldn’t load this photo.</p>;
  return (
    // The attachment is already compressed and is mounted only while the dialog is open.
    <img className="wishlist-attachment-photo" src={src} alt={alt} decoding="async" width={width}
      onLoad={onLoad} onError={() => setFailed(true)} />
  );
}

const photoZoomLevels = [1, 1.5, 2, 3] as const;

export function ViewWishlistAttachments({ title, link, src, onDismiss }: DialogControls & {
  link: string;
  src?: string;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const scrollCenter = useRef<{ x: number; y: number } | null>(null);
  const [frame, setFrame] = useState({ width: 0, height: 0 });
  const [aspectRatio, setAspectRatio] = useState(0);
  const [zoomIndex, setZoomIndex] = useState(0);
  const zoom = photoZoomLevels[zoomIndex];
  const fittedWidth = Math.floor(Math.min(frame.width, frame.height * aspectRatio) * zoom);
  const imageWidth = fittedWidth > 0 ? fittedWidth : undefined;

  useLayoutEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      const width = element.offsetWidth;
      const height = element.offsetHeight;
      setFrame((previous) => previous.width === width && previous.height === height ? previous : { width, height });
    });
    observer.observe(element, { box: "border-box" });
    return () => observer.disconnect();
  }, [src]);

  useLayoutEffect(() => {
    const element = viewport.current;
    const center = scrollCenter.current;
    if (!element || !center) return;
    scrollCenter.current = null;
    element.scrollLeft = center.x * element.scrollWidth - element.clientWidth / 2;
    element.scrollTop = center.y * element.scrollHeight - element.clientHeight / 2;
  }, [zoomIndex]);

  function changeZoom(next: number) {
    const element = viewport.current;
    if (!element || next === zoomIndex) return;
    scrollCenter.current = {
      x: (element.scrollLeft + element.clientWidth / 2) / element.scrollWidth,
      y: (element.scrollTop + element.clientHeight / 2) / element.scrollHeight,
    };
    setZoomIndex(next);
  }

  return (
    <AttachmentDialog title={title} onDismiss={onDismiss} photoViewer={Boolean(src)}>
      {() => (
        <>
          {src && (
            <div className={photoStyles.frame} ref={viewport} role="region" aria-label="Wishlist photo"
              style={{ aspectRatio: aspectRatio || undefined }}
              tabIndex={zoomIndex > 0 ? 0 : undefined}>
              <div className={photoStyles.content}>
                <AttachmentPhoto src={src} alt={`Photo for ${title}`} width={imageWidth}
                  onLoad={({ currentTarget }) => setAspectRatio(currentTarget.naturalWidth / currentTarget.naturalHeight)} />
              </div>
            </div>
          )}
          <div className={src ? `wishlist-attachment-footer ${photoStyles.footer}` : "wishlist-attachment-footer"}>
            {src && (
              <div className={photoStyles.zoom} role="group" aria-label="Photo zoom">
                <button type="button" className="game-button game-button--secondary" aria-label="Zoom out"
                  disabled={zoomIndex === 0} onClick={() => changeZoom(zoomIndex - 1)}>−</button>
                <button type="button" className="game-button game-button--secondary" aria-label={`Fit photo, current zoom ${zoom}×`}
                  disabled={zoomIndex === 0} onClick={() => changeZoom(0)}>{zoom}×</button>
                <button type="button" className="game-button game-button--secondary" aria-label="Zoom in"
                  disabled={!imageWidth || zoomIndex === photoZoomLevels.length - 1} onClick={() => changeZoom(zoomIndex + 1)}>+</button>
              </div>
            )}
            {link && (
              <a className={src ? `game-button ${photoStyles.openLink}` : "game-button"}
                href={link} target="_blank" rel="noopener noreferrer">Open link</a>
            )}
          </div>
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
  const exchange = useExchangeId();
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

  const source = photo.imageFile ? preview : photo.imageId && guestId ? wishlistImageUrl(exchange, guestId, photo.imageId) : undefined;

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
