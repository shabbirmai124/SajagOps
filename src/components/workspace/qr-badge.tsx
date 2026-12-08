"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Download } from "lucide-react";
import { downloadFile } from "./ui-primitives";

export function QrCodeCard({
  value,
  assetCode,
  assetName,
  siteName,
  size = 136,
}: {
  value: string;
  assetCode: string;
  assetName: string;
  siteName: string;
  size?: number;
}) {
  const [dataUrl, setDataUrl] = useState<string>("");
  const [svgMarkup, setSvgMarkup] = useState<string>("");

  useEffect(() => {
    let active = true;
    const origin = typeof window !== "undefined" ? window.location.origin : "https://sajagops.app";
    const qrTarget = `${origin}/?asset=${encodeURIComponent(assetCode)}`;

    Promise.all([
      QRCode.toDataURL(qrTarget, { width: size * 2, margin: 1, color: { dark: "#0f172a", light: "#ffffff" } }),
      QRCode.toString(qrTarget, { type: "svg", margin: 1, color: { dark: "#0f172a", light: "#ffffff" } }),
    ])
      .then(([pngUrl, svg]) => {
        if (!active) return;
        setDataUrl(pngUrl);
        setSvgMarkup(svg);
      })
      .catch(() => {
        /* Fallback silently to code label if QR generation fails */
      });

    return () => {
      active = false;
    };
  }, [value, assetCode, size]);

  return (
    <div className="qr-tag-card">
      <div className="qr-graphic" style={{ width: size, height: size }}>
        {dataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={dataUrl} alt={`QR code for ${assetCode}`} width={size} height={size} />
        ) : (
          <span className="mono-meta">{assetCode}</span>
        )}
      </div>
      <div className="qr-tag-meta">
        <span className="panel-kicker">Asset QR tag</span>
        <strong className="mono-meta">{assetCode}</strong>
        <small>{assetName}</small>
        <small>{siteName}</small>
        {svgMarkup && (
          <button
            type="button"
            className="button button-secondary button-small"
            onClick={() => downloadFile(`${assetCode.toLowerCase()}-qr-tag.svg`, svgMarkup, "image/svg+xml")}
          >
            <Download size={13} /> Download QR SVG
          </button>
        )}
      </div>
    </div>
  );
}
