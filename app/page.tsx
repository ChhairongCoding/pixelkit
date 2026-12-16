"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";
import {
  Apple, ArrowDownToLine, ArrowLeftRight, ArrowUpRight, Check, CloudUpload, Eye, FileImage,
  Grid2X2, Image as ImageIcon, Layers3, LoaderCircle, LockKeyhole, Monitor, QrCode, Smartphone, Watch, X,
} from "lucide-react";
import { Checkbox } from "radix-ui";
import { Button } from "../components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { QrTool } from "../components/qr-tool";
import { convert, download, generate, platforms, sizesFor, type Format, type Platform } from "../lib/icons";

const platformIcons = { ios: Apple, android: Smartphone, mac: Monitor, watch: Watch };
const formats = [
  { id: "png", label: "PNG", description: "Lossless image" },
  { id: "jpeg", label: "JPG", description: "Compressed image" },
  { id: "webp", label: "WebP", description: "Web-optimized image" },
  { id: "ico", label: "ICO", description: "Multi-size icon" },
] as const;
const previewSizes = [128, 64, 32, 16];
type Source = { name: string; image: HTMLImageElement; url: string };

export default function Home() {
  const [tab, setTab] = useState("generator");
  const [selected, setSelected] = useState<Platform[]>(["ios", "android"]);
  const [format, setFormat] = useState<Format>("ico");
  const [quality, setQuality] = useState(92);
  const [source, setSource] = useState<Source>();
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [hasError, setHasError] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const loadId = useRef(0);
  const iconCount = selected.reduce((sum, platform) => sum + sizesFor(platform).length, 0);
  const isGenerator = tab === "generator";
  const preview = source?.url ?? "/sample-icon.png";

  useEffect(() => () => {
    if (source?.url.startsWith("blob:")) URL.revokeObjectURL(source.url);
  }, [source]);

  async function loadImage(name: string, url: string) {
    const requestId = ++loadId.current;
    setLoading(true);
    setMessage("");
    setHasError(false);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      if (image.naturalWidth * image.naturalHeight > 36_000_000 ||
        Math.max(image.naturalWidth, image.naturalHeight) > 8192) {
        throw new Error("Choose an image up to 8,192 px per side and 36 megapixels.");
      }
      if (requestId === loadId.current) setSource({ name, image, url });
      else if (url.startsWith("blob:")) URL.revokeObjectURL(url);
    } catch (error) {
      if (url.startsWith("blob:")) URL.revokeObjectURL(url);
      if (requestId === loadId.current) {
        setHasError(true);
        setMessage(error instanceof DOMException ? "Choose a readable PNG, JPG, WebP, or ICO image." :
          error instanceof Error ? error.message : "The image could not be opened.");
      }
    } finally {
      if (requestId === loadId.current) setLoading(false);
    }
  }

  function selectFile(file?: File) {
    if (!file || busy) return;
    if (file.size > 20 * 1024 * 1024 || !/\.(png|jpe?g|webp|ico)$/i.test(file.name)) {
      ++loadId.current;
      setLoading(false);
      setHasError(true);
      setMessage("Choose a PNG, JPG, WebP, or ICO file up to 20 MB.");
      return;
    }
    void loadImage(file.name, URL.createObjectURL(file));
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    selectFile(event.dataTransfer.files[0]);
  }

  async function exportFile() {
    if (!source || busy || loading) return;
    setBusy(true);
    setMessage("");
    setHasError(false);
    const filename = source.name.replace(/\.[^.]+$/, "");
    try {
      const blob = isGenerator ? await generate(source.image, selected) :
        await convert(source.image, format, quality / 100);
      download(blob, isGenerator ? `${filename}-icons.zip` : `${filename}.${format === "jpeg" ? "jpg" : format}`);
      setMessage("Download started.");
    } catch (error) {
      setHasError(true);
      setMessage(error instanceof Error ? error.message : "Export failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <header className="site-header">
        <div className="shell header-inner">
          <a className="wordmark" href="./"><span className="brand-icon"><Layers3 size={20} /></span> Pixel<span>Kit</span></a>
          <span className="privacy"><LockKeyhole size={13} /> Local processing</span>
        </div>
      </header>

      <main className="shell">
        <section className="hero" aria-labelledby="title">
          <h1 id="title">App icon <span>studio.</span></h1>
          <p>Generate app icons, convert images, and create QR codes.<br className="hero-break" /> Your files stay on your device.</p>
        </section>

        <Tabs value={tab} onValueChange={(value) => { setTab(value); setMessage(""); setHasError(false); }}
          className="studio" data-tool={tab}>
          <div className="studio-bar">
            <TabsList aria-label="Icon tools">
              <TabsTrigger value="generator" disabled={busy}><Grid2X2 size={16} /> Icon generator</TabsTrigger>
              <TabsTrigger value="converter" disabled={busy}><ArrowLeftRight size={16} /> File converter</TabsTrigger>
              <TabsTrigger value="qr" disabled={busy}><QrCode size={16} /> QR code</TabsTrigger>
            </TabsList>
          </div>

          <div className="studio-body" hidden={tab === "qr"}>
            <div className="controls">
              <div className="upload-heading">
                <div><h2>{isGenerator ? "Source icon" : "Source image"}</h2>
                  <p>{isGenerator ? "A square 1024 × 1024 image works best." : "Choose an image or icon to convert."}</p>
                </div>
                {!source && <Button variant="ghost" className="sample-button" disabled={loading}
                  onClick={() => void loadImage("sample-icon.png", "/sample-icon.png")}>Use sample <ArrowUpRight size={13} /></Button>}
              </div>

              <input ref={input} type="file" accept=".png,.jpg,.jpeg,.webp,.ico" className="sr-only" tabIndex={-1}
                onChange={(event) => { selectFile(event.target.files?.[0]); event.target.value = ""; }} />
              <div className={`dropzone${dragging ? " drag-active" : ""}`}
                onDragOver={(event) => { event.preventDefault(); if (!busy) setDragging(true); }}
                onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false); }}
                onDrop={onDrop}>
                <button type="button" className="drop-target" onClick={() => input.current?.click()} disabled={busy}>
                  <span className="upload-icon" key={loading ? "loading" : source ? "ready" : "empty"}>
                    {loading ? <LoaderCircle className="spinner" size={21} /> :
                    source ? <FileImage size={21} /> : <CloudUpload size={21} />}</span>
                  <span className="upload-primary">{loading ? "Opening image…" : source ? source.name :
                    <><strong>Click to upload</strong> or drag and drop</>}</span>
                  <span className="upload-meta">{source ? `${source.image.naturalWidth} × ${source.image.naturalHeight} px · Click to replace` :
                    "PNG, JPG, WebP or ICO · Up to 20 MB"}</span>
                </button>
                {source && <Button variant="ghost" className="remove" aria-label="Remove source image" disabled={busy || loading}
                  onClick={() => { setSource(undefined); setMessage(""); setHasError(false); }}><X size={16} /></Button>}
              </div>

              <TabsContent value="generator" className="tool-options">
                <h2>Export platforms</h2>
                <div className="platform-grid">
                  {platforms.map(({ id, name, detail }) => {
                    const Icon = platformIcons[id];
                    const checked = selected.includes(id);
                    return (
                      <label className={`platform${checked ? " selected" : ""}`} key={id}>
                        <Icon size={17} />
                        <span><strong>{name}</strong><small>{detail}</small></span>
                        <Checkbox.Root className="platform-check" checked={checked} disabled={busy}
                          onCheckedChange={(value) => setSelected((current) => value === true ? [...current, id] : current.filter((item) => item !== id))}>
                          <Checkbox.Indicator><Check size={12} strokeWidth={2.8} /></Checkbox.Indicator>
                        </Checkbox.Root>
                      </label>
                    );
                  })}
                </div>
              </TabsContent>

              <TabsContent value="converter" className="tool-options">
                <label className="field-label" htmlFor="format">Output format</label>
                <select id="format" className="format-select" disabled={busy} value={format}
                  onChange={(event) => setFormat(event.target.value as Format)}>
                  {formats.map(({ id, label, description }) => <option key={id} value={id}>{label} — {description}</option>)}
                </select>
                {format === "jpeg" || format === "webp" ? (
                  <label className="quality">Quality <span>{quality}%</span>
                    <input type="range" min="1" max="100" value={quality} disabled={busy}
                      onChange={(event) => setQuality(Number(event.target.value))} />
                  </label>
                ) : <p className="format-note">{format === "ico" ? "Includes 16, 32, 48 and 256 px. Rectangular images are centered with transparent padding." :
                  "Keeps the original dimensions and any transparency."}</p>}
              </TabsContent>

              <div className="actions">
                <Button className="export" onClick={() => void exportFile()}
                  disabled={busy || loading || !source || (isGenerator && !selected.length)}>
                  {busy ? <LoaderCircle className="spinner" size={17} /> : <ArrowDownToLine size={17} />}
                  {busy ? "Preparing download…" : isGenerator ? "Download icon ZIP" : `Convert to ${formats.find(({ id }) => id === format)?.label}`}
                </Button>
                <p aria-live="polite" className={hasError ? "status error" : "status"}>{message || (isGenerator ?
                  `${iconCount} PNG icons · ${selected.length} platform${selected.length === 1 ? "" : "s"}` :
                  "Conversion runs in this browser.")}</p>
              </div>
            </div>

            <aside className="preview">
              <div className="preview-top"><h2><Eye size={17} /> Icon preview</h2><span>{source ? "SOURCE IMAGE" : "SAMPLE IMAGE"}</span></div>
              <div className="preview-stage">
                <div className="alignment"><img key={preview} src={preview}
                  alt={source ? "Selected image" : "Sample icon with three purple layers"} /></div>
              </div>
              <div className="preview-bottom">
                <h3>Scale preview</h3>
                <div className="scale-row" key={preview}>
                  {previewSizes.map((size) => <div className="scale-item" key={size}>
                    <img src={preview} alt="" style={{ width: size / 2, height: size / 2 }} />
                    <span>{size} px</span>
                  </div>)}
                </div>
              </div>
            </aside>
          </div>
          <TabsContent value="qr" forceMount hidden={tab !== "qr"} className="studio-body qr-body">
            <QrTool />
          </TabsContent>
        </Tabs>

        <footer className="footer">
          <span><Layers3 size={15} /> PixelKit</span>
          <span><ImageIcon size={14} /> Built for app icons</span>
        </footer>
      </main>
    </>
  );
}
