export const androidSizes = [48, 72, 96, 144, 192, 512];
const densities = ["mdpi", "hdpi", "xhdpi", "xxhdpi", "xxxhdpi"];

const appleSlots = {
  ios: [
    ...appleGroup("iphone", [[20, 2, 3], [29, 2, 3], [40, 2, 3], [60, 2, 3]]),
    ...appleGroup("ipad", [[20, 1, 2], [29, 1, 2], [40, 1, 2], [76, 1, 2], [83.5, 2]]),
    ...appleGroup("ios-marketing", [[1024, 1]]),
  ],
  mac: appleGroup("mac", [[16, 1, 2], [32, 1, 2], [128, 1, 2], [256, 1, 2], [512, 1, 2]]),
  watch: [{ idiom: "universal", platform: "watchos", size: "1024x1024", filename: "1024.png" }],
};

function appleGroup(idiom: string, groups: number[][]) {
  return groups.flatMap(([size, ...scales]) =>
    scales.map((scale) => ({ idiom, size: `${size}x${size}`, scale: `${scale}x`, filename: `${size * scale}.png` })),
  );
}

export type Platform = "ios" | "android" | "mac" | "watch";
export type Format = "png" | "jpeg" | "webp" | "ico";

export const platforms = [
  { id: "ios", name: "iOS & iPadOS", detail: "iPhone, iPad & App Store" },
  { id: "android", name: "Android", detail: "Launcher icons & Play Store" },
  { id: "mac", name: "macOS", detail: "Mac app icon catalog" },
  { id: "watch", name: "watchOS", detail: "Apple Watch app icon" },
] as const;

export function sizesFor(platform: Platform): number[] {
  if (platform === "android") return androidSizes;
  return [...new Set(appleSlots[platform].map(({ filename }) => Number.parseInt(filename)))].sort((a, b) => a - b);
}

function draw(image: HTMLImageElement, width: number, height: number, background?: string) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser could not create an image canvas.");
  if (background) {
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);
  }
  const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight);
  const drawnWidth = image.naturalWidth * scale;
  const drawnHeight = image.naturalHeight * scale;
  context.imageSmoothingQuality = "high";
  context.drawImage(image, (width - drawnWidth) / 2, (height - drawnHeight) / 2, drawnWidth, drawnHeight);
  return canvas;
}

function encode(canvas: HTMLCanvasElement, type: string, quality = 0.92) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob?.type === type) resolve(blob);
      else reject(new Error(`This browser could not export ${type.split("/")[1].toUpperCase()}.`));
    }, type, quality);
  });
}

export async function convert(image: HTMLImageElement, format: Format, quality: number) {
  if (format !== "ico") {
    return encode(draw(image, image.naturalWidth, image.naturalHeight, format === "jpeg" ? "#fff" : undefined), `image/${format}`, quality);
  }

  const sizes = [16, 32, 48, 256];
  const images = await Promise.all(sizes.map((size) => encode(draw(image, size, size), "image/png")));
  const header = new DataView(new ArrayBuffer(6 + 16 * sizes.length));
  header.setUint16(2, 1, true);
  header.setUint16(4, sizes.length, true);
  let offset = header.byteLength;
  sizes.forEach((size, index) => {
    const entry = 6 + 16 * index;
    header.setUint8(entry, size % 256);
    header.setUint8(entry + 1, size % 256);
    header.setUint16(entry + 4, 1, true);
    header.setUint16(entry + 6, 32, true);
    header.setUint32(entry + 8, images[index].size, true);
    header.setUint32(entry + 12, offset, true);
    offset += images[index].size;
  });
  return new Blob([header.buffer, ...images], { type: "image/x-icon" });
}

export async function generate(image: HTMLImageElement, selected: Platform[]) {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  for (const platform of selected) {
    const sizes = sizesFor(platform);
    const folder = { ios: "iOS", mac: "macOS", watch: "watchOS", android: "Android" }[platform];
    const output = platform === "android" ? folder : `${folder}/AppIcon.appiconset`;
    for (const [index, size] of sizes.entries()) {
      const name = platform === "android"
        ? (size === 512 ? "playstore.png" : `res/mipmap-${densities[index]}/ic_launcher.png`)
        : `${size}.png`;
      const background = platform === "ios" || platform === "watch" ? "#fff" : undefined;
      const png = await encode(draw(image, size, size, background), "image/png");
      zip.file(`${output}/${name}`, await png.arrayBuffer());
    }
    if (platform !== "android") {
      zip.file(`${output}/Contents.json`, JSON.stringify({ images: appleSlots[platform], info: { author: "xcode", version: 1 } }, null, 2));
    }
  }
  return zip.generateAsync({ type: "blob" });
}

export function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
