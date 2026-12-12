import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { exchangeGifts, kiddieExchangeLabel, kiddieExchangeName } from "../exchange-id";

export const alt = `${kiddieExchangeName} with a purple pixel-art gift`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function KiddieShareImage() {
  const [gift, font] = await Promise.all([
    readFile(join(process.cwd(), "public", exchangeGifts.apos)),
    readFile(join(process.cwd(), "app", "public-pixel.ttf")),
  ]);

  return new ImageResponse(
    (
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", height: "100%",
        padding: 74, border: "26px solid #292143", color: "#fff4e7", backgroundColor: "#453361", fontFamily: "Public Pixel",
      }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 26, fontSize: 52 }}>
          <span style={{ fontSize: 28, color: "#f8bde4" }}>{kiddieExchangeLabel.toUpperCase()}</span>
          <span style={{ color: "#ffd18b" }}>MANITO</span>
          <span>MANITA</span>
        </div>
        {/* ImageResponse embeds the same SVG used by the gift scene and favicon. */}
        <img alt="" src={`data:image/svg+xml;base64,${gift.toString("base64")}`} width={354} height={354} />
      </div>
    ),
    { ...size, fonts: [{ name: "Public Pixel", data: font, weight: 400 }] },
  );
}
