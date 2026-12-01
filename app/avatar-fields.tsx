import { type RefObject, useId, useState } from "react";
import { createPortal } from "react-dom";
import {
  accessoryOptions, avatarBackgrounds, eyewearGroups, eyewearOptions, faceDetailGroups, faceDetails, faceShapes, hairColors,
  hairStyleGroups, hairStyles, headwearOptions, outfitColors, outfitDesigns, skinTones,
  type AvatarLook, type AvatarPaletteColor,
} from "./avatar-options";
import AvatarPicker from "./avatar-picker";
import type BackgroundEditor from "./avatar-drawing-dialog";
import type { AvatarPickerPart } from "./pixel-art";

export default function AvatarFields({ look, preview, onChange }: {
  look: AvatarLook;
  preview: RefObject<HTMLDivElement | null>;
  onChange: (look: AvatarLook) => void;
}) {
  const [openPart, setOpenPart] = useState<AvatarPickerPart | null>(null);
  const [DrawingDialog, setDrawingDialog] = useState<typeof BackgroundEditor | null>(null);
  const [drawingError, setDrawingError] = useState("");
  const cosmeticsHeadingId = useId();

  function update<Part extends keyof AvatarLook>(part: Part, value: AvatarLook[Part]) {
    onChange({ ...look, [part]: value });
  }

  async function openDrawing() {
    setOpenPart(null);
    setDrawingError("");
    try {
      const { default: Dialog } = await import("./avatar-drawing-dialog");
      setDrawingDialog(() => Dialog);
    } catch {
      setDrawingError("Couldn’t load the drawing editor. Try again.");
    }
  }

  function picker<Part extends AvatarPickerPart>(part: Part, label: string,
    options: Record<AvatarLook[Part], string | AvatarPaletteColor>,
    groups?: readonly { label: string; keys: readonly AvatarLook[Part][] }[],
  ) {
    return (
      <AvatarPicker part={part} label={label} look={look} options={options} groups={groups} preview={preview}
        open={openPart === part} onOpenChange={setOpenPart} onChange={(value) => update(part, value)} />
    );
  }

  return (
    <div className="avatar-fields">
      <div className="avatar-option-group" role="group" aria-label="Appearance">
        <div className="avatar-field-pair avatar-appearance-pair">
          {picker("outfitDesign", "Outfit design", outfitDesigns)}
          {picker("outfit", "Outfit color", outfitColors)}
        </div>
        <div className="avatar-field-pair avatar-appearance-pair">
          {picker("faceShape", "Face shape", faceShapes)}
          {picker("skin", "Skin tone", skinTones)}
        </div>
        <div className="avatar-field-pair avatar-appearance-pair">
          {picker("hair", "Hairstyle", hairStyles, hairStyleGroups)}
          {picker("color", "Hair color", hairColors)}
        </div>
        <div className="avatar-background-field">
          {picker("background", "Background", avatarBackgrounds)}
          <button className="avatar-drawing-trigger" type="button" aria-label="Draw background" aria-haspopup="dialog"
            onClick={() => void openDrawing()}>
            Draw
          </button>
        </div>
        {drawingError && <p className="customization-error" role="alert">{drawingError}</p>}
      </div>
      {DrawingDialog && createPortal(
        <DrawingDialog initialDrawing={look.backgroundPixels}
          onApply={(backgroundPixels) => onChange({ ...look, background: "custom", backgroundPixels })}
          onClose={() => setDrawingDialog(null)} />,
        document.body,
      )}
      <div className="avatar-option-group avatar-cosmetic-options" role="group" aria-labelledby={cosmeticsHeadingId}>
        <h2 id={cosmeticsHeadingId} className="avatar-section-heading">Cosmetics</h2>
        <div className="avatar-field-pair">
          {picker("eyewear", "Glasses", eyewearOptions, eyewearGroups)}
          {picker("headwear", "Headwear", headwearOptions)}
        </div>
        <div className="avatar-field-pair">
          {picker("accessory", "Accessory", accessoryOptions)}
          {picker("detail", "Face detail", faceDetails, faceDetailGroups)}
        </div>
      </div>
    </div>
  );
}
