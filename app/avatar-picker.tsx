import { type KeyboardEvent, type RefObject, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { AvatarLook } from "./avatar-options";
import { avatarThumbnail, avatarThumbnailKey, copyAvatarSprite, paintAvatarWhenNear, spriteSize } from "./avatar-sprites";
import type { AvatarPickerPart } from "./pixel-art";

const maxMenuHeight = 420;
const viewportInset = 8;
const menuGap = 4;

function isColorPart(part: AvatarPickerPart) {
  return part === "outfit" || part === "skin" || part === "color";
}

function AvatarThumbnail({ look, part, option, menu }: {
  look: AvatarLook;
  part: AvatarPickerPart;
  option: AvatarLook[AvatarPickerPart];
  menu?: RefObject<HTMLDivElement | null>;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const paintedKey = useRef<string | null>(null);

  useEffect(() => {
    const output = canvas.current;
    if (!output) return;
    const preview = { ...look, [part]: option };
    const key = avatarThumbnailKey(preview, part);
    if (paintedKey.current === key) return;

    const paint = () => {
      if (copyAvatarSprite(output, avatarThumbnail(preview, part, key))) paintedKey.current = key;
    };

    if (menu?.current) return paintAvatarWhenNear(output, paint, menu.current);
    paint();
  }, [look, menu, option, part]);

  if (option === "none" || (part === "background" && option === "default")) {
    return <span className="avatar-thumbnail avatar-thumbnail--none" aria-hidden="true" />;
  }
  return <canvas className="avatar-thumbnail" data-color={isColorPart(part) || undefined}
    ref={canvas} width={spriteSize} height={spriteSize} aria-hidden="true" />;
}

export default function AvatarPicker<Part extends AvatarPickerPart>({ label, part, look, options, groups, preview, open, onOpenChange, onChange }: {
  label: string;
  part: Part;
  look: AvatarLook;
  options: Record<AvatarLook[Part], string>;
  groups?: readonly { label: string; keys: readonly AvatarLook[Part][] }[];
  preview: RefObject<HTMLDivElement | null>;
  open: boolean;
  onOpenChange: (part: AvatarPickerPart | null) => void;
  onChange: (value: AvatarLook[Part]) => void;
}) {
  const fieldId = useId();
  const valueId = useId();
  const listId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const value = look[part];
  const isColor = isColorPart(part);
  const keys = groups?.flatMap(({ keys }) => keys) ?? (Object.keys(options) as AvatarLook[Part][])
    .filter((key) => part !== "background" || key !== "custom" || look.backgroundPixels !== undefined);
  const selectedGroup = part === "hair" ? groups?.find(({ keys }) => keys.includes(value))?.label : undefined;
  const selectedLabel = options[value];

  useLayoutEffect(() => {
    const button = trigger.current;
    const list = menu.current;
    if (!open || !button || !list) return;

    const viewport = window.visualViewport;
    let frame: number | null = null;
    let measuredWidth = 0;
    let preferredHeight = 0;

    const updatePosition = () => {
      frame = null;
      const bounds = button.getBoundingClientRect();
      const viewportTop = viewport?.offsetTop ?? 0;
      const viewportLeft = viewport?.offsetLeft ?? 0;
      const viewportBottom = viewportTop + (viewport?.height ?? window.innerHeight);
      const viewportWidth = viewport?.width ?? document.documentElement.clientWidth;
      if (bounds.bottom <= viewportTop || bounds.top >= viewportBottom) {
        onOpenChange(null);
        return;
      }

      const width = Math.min(Math.max(bounds.width, 208), viewportWidth - 2 * viewportInset);
      const anchor = isColor ? bounds.right - width : bounds.left;
      const left = Math.max(viewportLeft + viewportInset, Math.min(anchor, viewportLeft + viewportWidth - viewportInset - width));
      const below = viewportBottom - bounds.bottom - menuGap - viewportInset;
      const previewBottom = preview.current?.getBoundingClientRect().bottom ?? viewportTop;
      const topLimit = Math.max(viewportTop + viewportInset, previewBottom + menuGap);
      const above = bounds.top - menuGap - topLimit;
      if (width !== measuredWidth) {
        measuredWidth = width;
        list.style.width = `${width}px`;
        preferredHeight = Math.min(maxMenuHeight, list.scrollHeight + list.offsetHeight - list.clientHeight);
      }
      const opensBelow = below >= preferredHeight || below >= above;
      const height = Math.max(0, Math.min(preferredHeight, opensBelow ? below : above));
      list.style.left = `${left}px`;
      list.style.maxHeight = `${height}px`;
      list.style.top = `${opensBelow ? bounds.bottom + menuGap : bounds.top - menuGap - height}px`;
    };

    const schedulePosition = (event: Event) => {
      if (frame !== null || (event.target instanceof Node && list.contains(event.target))) return;
      frame = window.requestAnimationFrame(updatePosition);
    };

    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !button?.contains(event.target) && !list?.contains(event.target)) {
        onOpenChange(null);
      }
    }

    updatePosition();
    window.addEventListener("resize", schedulePosition);
    window.addEventListener("scroll", schedulePosition, { capture: true, passive: true });
    viewport?.addEventListener("resize", schedulePosition);
    viewport?.addEventListener("scroll", schedulePosition, { passive: true });
    document.addEventListener("pointerdown", dismissOutside, true);
    return () => {
      if (frame !== null) window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", schedulePosition);
      window.removeEventListener("scroll", schedulePosition, true);
      viewport?.removeEventListener("resize", schedulePosition);
      viewport?.removeEventListener("scroll", schedulePosition);
      document.removeEventListener("pointerdown", dismissOutside, true);
    };
  }, [isColor, open, onOpenChange, preview]);

  useLayoutEffect(() => {
    const list = menu.current;
    const row = list?.querySelector('[data-active="true"]');
    if (!open || !list || !row) return;
    const bounds = list.getBoundingClientRect();
    const item = row.getBoundingClientRect();
    if (item.top < bounds.top) list.scrollTop += item.top - bounds.top;
    else if (item.bottom > bounds.bottom) list.scrollTop += item.bottom - bounds.bottom;
  }, [activeIndex, open]);

  function openList() {
    setActiveIndex(Math.max(0, keys.indexOf(value)));
    onOpenChange(part);
  }

  function select(index: number) {
    setActiveIndex(index);
    onChange(keys[index]);
    trigger.current?.focus({ preventScroll: true });
  }

  function keyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const { key } = event;
    if (key === "ArrowDown" || key === "ArrowUp") {
      event.preventDefault();
      if (open) setActiveIndex((index) => Math.max(0, Math.min(keys.length - 1, index + (key === "ArrowDown" ? 1 : -1))));
      else openList();
    } else if (open && (key === "Home" || key === "End")) {
      event.preventDefault();
      setActiveIndex(key === "Home" ? 0 : keys.length - 1);
    } else if (open && (key === "Enter" || key === " ")) {
      event.preventDefault();
      select(activeIndex);
    } else if (open && key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onOpenChange(null);
    }
  }

  function renderOptions(groupKeys: readonly AvatarLook[Part][]) {
    return groupKeys.map((option) => {
      const index = keys.indexOf(option);
      return (
        <div
          className="avatar-picker-option"
          id={`${listId}-${index}`}
          key={option}
          role="option"
          aria-selected={option === value}
          data-active={index === activeIndex}
          onClick={() => select(index)}
        >
          <AvatarThumbnail look={look} part={part} option={option} menu={menu} />
          <span>{options[option]}</span>
        </div>
      );
    });
  }

  return (
    <div className="avatar-field" data-color={isColor ? "true" : undefined}>
      <div className="avatar-field-label">
        <span id={fieldId} className={isColor ? "avatar-visually-hidden" : undefined}>{label}</span>
        {selectedGroup && <span className="field-value">{selectedGroup}</span>}
      </div>
      <button
        className="avatar-picker-trigger"
        type="button"
        ref={trigger}
        role="combobox"
        aria-labelledby={fieldId}
        aria-describedby={valueId}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${listId}-${activeIndex}` : undefined}
        title={isColor ? `${label} · ${selectedLabel}` : undefined}
        onClick={(event) => {
          if (open) onOpenChange(null);
          else {
            event.currentTarget.focus({ preventScroll: true });
            openList();
          }
        }}
        onKeyDown={keyDown}
        onBlur={() => { if (open) onOpenChange(null); }}
      >
        <AvatarThumbnail look={look} part={part} option={value} />
        <span className={isColor ? "avatar-visually-hidden" : undefined} id={valueId} title={selectedLabel}>{selectedLabel}</span>
      </button>
      {open && createPortal(
        <div
          className="avatar-picker-menu"
          role="listbox"
          id={listId}
          aria-labelledby={fieldId}
          ref={menu}
          onMouseDown={(event) => event.preventDefault()}
        >
          {groups ? groups.map((group) => (
            <div key={group.label} role="group" aria-label={group.label}>
              <div className="avatar-picker-group" aria-hidden="true">{group.label}</div>
              {renderOptions(group.keys)}
            </div>
          )) : renderOptions(keys)}
        </div>,
        document.body,
      )}
    </div>
  );
}
