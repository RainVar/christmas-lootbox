import { type RefObject, useId, useState } from "react";
import { createPortal } from "react-dom";
import {
  accessoryOptions, avatarBackgrounds, eyewearGroups, eyewearOptions, faceDetailGroups, faceDetails, faceShapes, hairColors,
  hairStyleGroups, hairStyles, headwearOptions, outfitColors, outfitDesigns, skinTones, type AvatarLook,
} from "./avatar-options";
import AvatarPicker from "./avatar-picker";
import AvatarDrawingDialog from "./avatar-drawing-dialog";
import type { AvatarPickerPart } from "./pixel-art";

function paletteLabels<Key extends string>(colors: Record<Key, { label: string }>) {
  return Object.fromEntries((Object.keys(colors) as Key[]).map((key) => [key, colors[key].label])) as Record<Key, string>;
}

const outfitColorLabels = paletteLabels(outfitColors);
const skinToneLabels = paletteLabels(skinTones);
const hairColorLabels = paletteLabels(hairColors);

export default function AvatarFields({ look, preview, onChange }: {
  look: AvatarLook;
  preview: RefObject<HTMLDivElement | null>;
  onChange: (look: AvatarLook) => void;
}) {
  const [openPart, setOpenPart] = useState<AvatarPickerPart | null>(null);
  const [drawingOpen, setDrawingOpen] = useState(false);
  const cosmeticsHeadingId = useId();

  function update<Part extends keyof AvatarLook>(part: Part, value: AvatarLook[Part]) {
    onChange({ ...look, [part]: value });
  }

  function picker<Part extends AvatarPickerPart>(part: Part, label: string, options: Record<AvatarLook[Part], string>,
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
          {picker("outfit", "Outfit color", outfitColorLabels)}
        </div>
        <div className="avatar-field-pair avatar-appearance-pair">
          {picker("faceShape", "Face shape", faceShapes)}
          {picker("skin", "Skin tone", skinToneLabels)}
        </div>
        <div className="avatar-field-pair avatar-appearance-pair">
          {picker("hair", "Hairstyle", hairStyles, hairStyleGroups)}
          {picker("color", "Hair color", hairColorLabels)}
        </div>
        <div className="avatar-background-field">
          {picker("background", "Background", avatarBackgrounds)}
          <button className="avatar-drawing-trigger" type="button" aria-label="Draw background" aria-haspopup="dialog"
            onClick={() => {
              setOpenPart(null);
              setDrawingOpen(true);
            }}>
            Draw
          </button>
        </div>
      </div>
      {drawingOpen && createPortal(
        <AvatarDrawingDialog initialDrawing={look.backgroundPixels}
          onApply={(backgroundPixels) => onChange({ ...look, background: "custom", backgroundPixels })}
          onClose={() => setDrawingOpen(false)} />,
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
