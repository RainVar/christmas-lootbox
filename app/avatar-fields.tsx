import { type KeyboardEvent, useId, useState } from "react";
import {
  accessoryOptions, eyewearOptions, faceDetails, faceShapes, hairColors,
  hairStyleGroups, hairStyles, headwearOptions, outfitColors, outfitDesigns, skinTones, type AvatarLook,
} from "./avatar-options";
import AvatarPicker from "./avatar-picker";
import type { AvatarPickerPart } from "./pixel-art";

const avatarTabs = ["Appearance", "Cosmetics"] as const;
type AvatarTab = (typeof avatarTabs)[number];

function paletteLabels<Key extends string>(colors: Record<Key, { label: string }>) {
  return Object.fromEntries((Object.keys(colors) as Key[]).map((key) => [key, colors[key].label])) as Record<Key, string>;
}

const outfitColorLabels = paletteLabels(outfitColors);
const skinToneLabels = paletteLabels(skinTones);
const hairColorLabels = paletteLabels(hairColors);

export default function AvatarFields({ look, onChange }: {
  look: AvatarLook;
  onChange: (look: AvatarLook) => void;
}) {
  const [openPart, setOpenPart] = useState<AvatarPickerPart | null>(null);
  const [tab, setTab] = useState<AvatarTab>("Appearance");
  const tabsId = useId();

  function update<Part extends keyof AvatarLook>(part: Part, value: AvatarLook[Part]) {
    onChange({ ...look, [part]: value });
  }

  function picker<Part extends AvatarPickerPart>(part: Part, label: string, options: Record<AvatarLook[Part], string>,
    groups?: readonly { label: string; keys: readonly AvatarLook[Part][] }[],
  ) {
    return (
      <AvatarPicker part={part} label={label} look={look} options={options} groups={groups}
        open={openPart === part} onOpenChange={setOpenPart} onChange={(value) => update(part, value)} />
    );
  }

  const glassesAndHeadwear = (
    <div className="avatar-field-pair">
      {picker("eyewear", "Glasses", eyewearOptions)}
      {picker("headwear", "Headwear", headwearOptions)}
    </div>
  );
  const accessory = picker("accessory", "Accessory", accessoryOptions);
  const faceDetail = picker("detail", "Face detail", faceDetails);
  const appearance = (
    <>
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
    </>
  );

  function selectTab(next: AvatarTab) {
    setOpenPart(null);
    setTab(next);
  }

  function moveTab(event: KeyboardEvent<HTMLButtonElement>) {
    let next: AvatarTab;
    switch (event.key) {
      case "ArrowLeft":
      case "ArrowRight":
        next = tab === "Appearance" ? "Cosmetics" : "Appearance";
        break;
      case "Home":
        next = "Appearance";
        break;
      case "End":
        next = "Cosmetics";
        break;
      default:
        return;
    }
    event.preventDefault();
    selectTab(next);
    document.getElementById(`${tabsId}-${next}-tab`)?.focus();
  }

  return (
    <div className="avatar-fields avatar-fields--tabbed">
      <div className="avatar-tabs" role="tablist" aria-label="Avatar options">
        {avatarTabs.map((name) => (
          <button
            key={name}
            type="button"
            role="tab"
            id={`${tabsId}-${name}-tab`}
            aria-controls={`${tabsId}-${name}-panel`}
            aria-selected={tab === name}
            tabIndex={tab === name ? 0 : -1}
            onClick={() => selectTab(name)}
            onKeyDown={moveTab}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="avatar-tab-panel" role="tabpanel" id={`${tabsId}-Appearance-panel`}
        aria-labelledby={`${tabsId}-Appearance-tab`} hidden={tab !== "Appearance"}>
        {appearance}
      </div>
      <div className="avatar-tab-panel" role="tabpanel" id={`${tabsId}-Cosmetics-panel`}
        aria-labelledby={`${tabsId}-Cosmetics-tab`} hidden={tab !== "Cosmetics"}>
        {glassesAndHeadwear}
        <div className="avatar-field-pair">
          {accessory}
          {faceDetail}
        </div>
      </div>
    </div>
  );
}
