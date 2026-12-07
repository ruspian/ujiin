"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

type QrImageProps = {
  value: string;
  /** Sisi gambar (CSS), mis. "17mm" atau "220px". */
  size: string;
  className?: string;
};

/** QR code sebagai gambar (data URL) supaya ikut tercetak dan tidak buram saat diperbesar. */
export default function QrImage({ value, size, className }: QrImageProps) {
  const [src, setSrc] = useState("");

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(value, {
      errorCorrectionLevel: "M",
      margin: 1,
      scale: 8,
    })
      .then((url) => {
        if (!cancelled) setSrc(url);
      })
      .catch(() => {
        if (!cancelled) setSrc("");
      });
    return () => {
      cancelled = true;
    };
  }, [value]);

  if (!src) return <div style={{ width: size, height: size }} className={className} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="QR code" style={{ width: size, height: size }} className={className} />;
}
