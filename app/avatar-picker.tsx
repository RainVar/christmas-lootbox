import { type KeyboardEvent, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { AvatarLook } from "./avatar-options";
import { paintAvatarItem, type AvatarPickerPart } from "./pixel-art";

const spriteSize = 32;
const maxMenuHeight = 420;
const viewportInset = 8;
const menuGap = 4;

function isColorPart(part: AvatarPickerPart) {
  return part === "outfit" || part === "skin" || part === "color";
}

function AvatarThumbnail({ look, part, option }: {
  look: AvatarLook;
  part: AvatarPickerPart;
  option: AvatarLook[AvatarPickerPart];
}) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const output = canvas.current?.getContext("2d");
    if (!output) return;

    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = spriteSize;
    const source = sprite.getContext("2d");
    if (!source) return;
    paintAvatarItem(source, { ...look, [part]: option }, part);
    output.clearRect(0, 0, spriteSize, spriteSize);

    const { data } = source.getImageData(0, 0, spriteSize, spriteSize);
    let left = spriteSize;
    let top = spriteSize;
    let right = -1;
    let bottom = -1;
    for (let y = 0; y < spriteSize; y++) {
      for (let x = 0; x < spriteSize; x++) {
        if (data[(y * spriteSize + x) * 4 + 3] === 0) continue;
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
    }
    if (right < left) return;

    const width = right - left + 1;
    const height = bottom - top + 1;
    const scale = Math.min(5, 28 / Math.max(width, height));
    const outputWidth = Math.round(width * scale);
    const outputHeight = Math.round(height * scale);
    output.imageSmoothingEnabled = false;
    output.drawImage(
      sprite, left, top, width, height,
      Math.floor((spriteSize - outputWidth) / 2), Math.floor((spriteSize - outputHeight) / 2),
      outputWidth, outputHeight,
    );
  }, [look, option, part]);

  if (option === "none" || option === "bald") return null;
  return <canvas className="avatar-thumbnail" data-color={isColorPart(part) || undefined}
    ref={canvas} width={spriteSize} height={spriteSize} aria-hidden="true" />;
}

export default function AvatarPicker<Part extends AvatarPickerPart>({ label, part, look, options, groups, open, onOpenChange, onChange }: {
  label: string;
  part: Part;
  look: AvatarLook;
  options: Record<AvatarLook[Part], string>;
  groups?: readonly { label: string; keys: readonly AvatarLook[Part][] }[];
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
  const keys = groups?.flatMap(({ keys }) => keys) ?? Object.keys(options) as AvatarLook[Part][];
  const selectedGroup = groups?.find(({ keys }) => keys.includes(value))?.label;
  const optionLabel = (key: AvatarLook[Part]) => key === "bald" ? "Bald" : options[key];

  useLayoutEffect(() => {
    const button = trigger.current;
    const list = menu.current;
    if (!open || !button || !list) return;

    const viewport = window.visualViewport;
    function updatePosition(event?: Event) {
      if (!button || !list || event?.target === list) return;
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
      const above = bounds.top - viewportTop - menuGap - viewportInset;
      const preferredHeight = Math.min(maxMenuHeight, list.scrollHeight + list.offsetHeight - list.clientHeight);
      const opensBelow = below >= preferredHeight || below >= above;
      list.style.width = `${width}px`;
      list.style.left = `${left}px`;
      list.style.maxHeight = `${Math.max(0, Math.min(maxMenuHeight, opensBelow ? below : above))}px`;
      list.style.top = `${opensBelow ? bounds.bottom + menuGap : bounds.top - menuGap - list.offsetHeight}px`;
    }

    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !button?.contains(event.target) && !list?.contains(event.target)) {
        onOpenChange(null);
      }
    }

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    viewport?.addEventListener("resize", updatePosition);
    viewport?.addEventListener("scroll", updatePosition);
    document.addEventListener("pointerdown", dismissOutside, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      viewport?.removeEventListener("resize", updatePosition);
      viewport?.removeEventListener("scroll", updatePosition);
      document.removeEventListener("pointerdown", dismissOutside, true);
    };
  }, [isColor, open, onOpenChange]);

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

  function select(option: AvatarLook[Part]) {
    onChange(option);
    onOpenChange(null);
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
      select(keys[activeIndex]);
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
          onClick={() => select(option)}
        >
          <AvatarThumbnail look={look} part={part} option={option} />
          <span>{optionLabel(option)}</span>
        </div>
      );
    });
  }

  return (
    <div className="avatar-field" data-color={isColor ? "true" : undefined}>
      <div className="avatar-field-label">
        <span className="avatar-field-name" title={isColor ? label : undefined}>
          <span className="avatar-field-icon" data-part={isColor ? "palette" : part} aria-hidden="true" />
          <span id={fieldId} className={isColor ? "avatar-visually-hidden" : undefined}>{label}</span>
        </span>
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
        title={isColor ? `${label} · ${optionLabel(value)}` : undefined}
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
        <span className={isColor ? "avatar-visually-hidden" : undefined} id={valueId} title={optionLabel(value)}>{optionLabel(value)}</span>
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
