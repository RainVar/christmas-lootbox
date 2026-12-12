"use client";

import { useState } from "react";
import { useExchangeId } from "./exchange-context";
import type { ResultImage } from "./result-png";

export default function ResultDownload(result: ResultImage) {
  const exchange = useExchangeId();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  async function download() {
    setSaving(true);
    setError(false);
    try {
      const { downloadResultPng } = await import("./result-png");
      await downloadResultPng(result, exchange);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button className="game-button" type="button" onClick={download} disabled={saving}>
        {saving ? "Preparing PNG…" : "Download PNG"}
      </button>
      {error && <p className="customization-error" role="alert">Couldn’t download the PNG. Try again.</p>}
    </>
  );
}
