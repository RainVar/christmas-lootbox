import { type KeyboardEvent, useId, useState } from "react";
import {
  accessoryOptions, bodyTypes, eyewearOptions, faceDetails, hairColors,
  hairStyleGroups, hairStyles, headwearOptions, outfitColors, skinTones, type AvatarLook,
} from "./avatar-options";
import AvatarPicker from "./avatar-picker";
import type { AvatarPickerPart } from "./pixel-art";

const avatarTabs = ["Appearance", "Cosmetics"] as const;
type AvatarTab = (typeof avatarTabs)[number];

function SwatchField<Key extends string>({ label, name, options, value, onChange }: {
  label: string;
  name: string;
  options: Record<Key, { label: string; base: string }>;
  value: Key;
  onChange: (value: Key) => void;
}) {
  return (
    <fieldset className="avatar-field">
      <legend>{label} <span className="field-value">{options[value].label}</span></legend>
      <div className="avatar-swatches">
        {(Object.keys(options) as Key[]).map((key) => (
          <label className="swatch-option" key={key} title={options[key].label}>
            <input
              type="radio"
              name={name}
              aria-label={options[key].label}
              value={key}
              checked={value === key}
              onChange={() => onChange(key)}
            />
            <span style={{ backgroundColor: options[key].base }} />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function AvatarFields({ look, onChange, tabbed = false }: {
  look: AvatarLook;
  onChange: (look: AvatarLook) => void;
  tabbed?: boolean;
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
      <SwatchField label="Outfit color" name="outfit-color" options={outfitColors} value={look.outfit} onChange={(value) => update("outfit", value)} />
      <SwatchField label="Skin tone" name="skin" options={skinTones} value={look.skin} onChange={(value) => update("skin", value)} />
      {picker("hair", "Hairstyle", hairStyles, hairStyleGroups)}
      <SwatchField label="Hair color" name="hair-color" options={hairColors} value={look.color} onChange={(value) => update("color", value)} />
    </>
  );

  if (!tabbed) {
    return (
      <div className="avatar-fields">
        <fieldset className="cosmetic-fields">
          <legend>Cosmetics</legend>
          {glassesAndHeadwear}
          {accessory}
        </fieldset>
        <fieldset className="avatar-field">
          <legend>Body type</legend>
          <div className="avatar-segment">
            {(Object.keys(bodyTypes) as AvatarLook["body"][]).map((body) => (
              <label key={body}>
                <input
                  type="radio"
                  name="body"
                  value={body}
                  checked={look.body === body}
                  onChange={() => update("body", body)}
                />
                <span>{bodyTypes[body]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {appearance}
        {faceDetail}
      </div>
    );
  }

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
