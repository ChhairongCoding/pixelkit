"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownToLine, Eye, QrCode } from "lucide-react";
import { Button } from "./ui/button";
import { download } from "../lib/icons";
import { encodeQr, maxQrBytes } from "../lib/qr";

function drawQr(canvas: HTMLCanvasElement, matrix: number[][], pixels: number) {
  canvas.width = canvas.height = pixels;
  const context = canvas.getContext("2d");
  if (!context) return false;

  // Leave at least four blank modules on every side and draw on whole pixels.
  const moduleSize = Math.floor(pixels / (matrix.length + 8));
  const inset = Math.floor((pixels - matrix.length * moduleSize) / 2);
  context.fillStyle = "#fff";
  context.fillRect(0, 0, pixels, pixels);
  context.fillStyle = "#000";
  matrix.forEach((row, y) => row.forEach((dark, x) => {
    if (dark) context.fillRect(inset + x * moduleSize, inset + y * moduleSize, moduleSize, moduleSize);
  }));
  return true;
}

export function QrTool() {
  const [text, setText] = useState("");
  const [size, setSize] = useState(1024);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [exportError, setExportError] = useState(false);
  const preview = useRef<HTMLCanvasElement>(null);
  const { matrix, bytes, limit, error } = useMemo(() => {
    const content = new TextEncoder().encode(text);
    const limit = maxQrBytes - Number(content.some((byte) => byte >= 128));
    const bytes = content.length;
    const error = bytes > limit ? "Shorten the content to fit in one QR code." : "";
    return { matrix: !error && text.trim() ? encodeQr(text) : undefined, bytes, limit, error };
  }, [text]);

  useEffect(() => {
    if (preview.current && matrix) drawQr(preview.current, matrix, 512);
  }, [matrix]);

  function changeText(value: string) {
    setText(value);
    setMessage("");
    setExportError(false);
  }

  function exportQr() {
    if (!matrix || busy) return;
    const canvas = document.createElement("canvas");
    if (!drawQr(canvas, matrix, size)) {
      setExportError(true);
      setMessage("This browser could not draw the QR code.");
      return;
    }

    setBusy(true);
    setMessage("");
    setExportError(false);
    canvas.toBlob((blob) => {
      setBusy(false);
      if (!blob) {
        setExportError(true);
        setMessage("PNG export failed. Try again.");
        return;
      }
      download(blob, "qr-code.png");
      setMessage("Download started.");
    }, "image/png");
  }

  return (
    <>
      <div className="controls qr-controls">
        <div className="upload-heading">
          <div>
            <label htmlFor="qr-content" className="field-label qr-label">Text or URL</label>
            <p>Enter the content people should get when they scan.</p>
          </div>
          {!text && <Button variant="ghost" className="sample-button" onClick={() => changeText("https://example.com")}>Use sample</Button>}
        </div>

        <textarea id="qr-content" className="qr-input" value={text} disabled={busy}
          placeholder="https://example.com" spellCheck={false} autoCapitalize="off"
          aria-describedby="qr-byte-count" aria-invalid={Boolean(error)}
          onChange={(event) => changeText(event.target.value)} />
        <p className="qr-byte-count" id="qr-byte-count">{bytes.toLocaleString("en-US")} / {limit.toLocaleString("en-US")} bytes</p>

        <div className="qr-size">
          <label className="field-label" htmlFor="qr-size">PNG size</label>
          <select id="qr-size" className="format-select" value={size} disabled={busy}
            onChange={(event) => { setSize(Number(event.target.value)); setMessage(""); setExportError(false); }}>
            {[512, 1024, 2048].map((pixels) => <option key={pixels} value={pixels}>{pixels} × {pixels} px</option>)}
          </select>
        </div>

        <div className="actions">
          <Button className="export" disabled={!matrix || busy} onClick={exportQr}>
            <ArrowDownToLine size={17} /> {busy ? "Preparing download…" : "Download QR PNG"}
          </Button>
          <p aria-live="polite" className={error || exportError ? "status error" : "status"}>
            {error || message || "Generated locally on your device."}
          </p>
        </div>
      </div>

      <aside className="preview">
        <div className="preview-top"><h2><Eye size={17} /> QR preview</h2></div>
        <div className="preview-stage qr-stage">
          {matrix ? <canvas ref={preview} className="qr-canvas" role="img" aria-label="Generated QR code" /> :
            <div className="qr-placeholder"><QrCode size={32} /><p>Enter text or a URL to preview</p></div>}
        </div>
      </aside>
    </>
  );
}
