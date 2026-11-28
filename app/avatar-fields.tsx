import { useState } from "react";
import {
  accessoryOptions, bodyTypes, eyewearOptions, faceDetails, hairColors,
  hairStyleGroups, hairStyles, headwearOptions, outfitColors, skinTones, type AvatarLook,
} from "./avatar-options";
import AvatarPicker from "./avatar-picker";
import type { AvatarPickerPart } from "./pixel-art";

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

export default function AvatarFields({ look, onChange }: {
  look: AvatarLook;
  onChange: (look: AvatarLook) => void;
}) {
  const [openPart, setOpenPart] = useState<AvatarPickerPart | null>(null);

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

  return (
    <div className="avatar-fields">
      <fieldset className="cosmetic-fields">
        <legend>Cosmetics</legend>
        <div className="avatar-field-pair">
          {picker("eyewear", "Glasses", eyewearOptions)}
          {picker("headwear", "Headwear", headwearOptions)}
        </div>
        {picker("accessory", "Accessory", accessoryOptions)}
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

      <SwatchField label="Outfit color" name="outfit-color" options={outfitColors} value={look.outfit} onChange={(value) => update("outfit", value)} />
      <SwatchField label="Skin tone" name="skin" options={skinTones} value={look.skin} onChange={(value) => update("skin", value)} />
      {picker("hair", "Hairstyle", hairStyles, hairStyleGroups)}
      <SwatchField label="Hair color" name="hair-color" options={hairColors} value={look.color} onChange={(value) => update("color", value)} />
      {picker("detail", "Face detail", faceDetails)}
    </div>
  );
}
