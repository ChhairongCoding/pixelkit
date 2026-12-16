# PixelKit

PixelKit generates app icons, converts images, and creates QR codes. It uses Next.js and shadcn/ui components and processes files in the browser.

## Run locally

Use Node.js 22 or newer. From this folder, run:

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Run `npm run build` to generate a static site in `out/`. Serve that folder from the root of any static web host.

## Export options

- **Icon generator** creates PNGs with Xcode asset catalogs for iOS, iPadOS, macOS, and watchOS. The Android export includes launcher density folders and a 512 × 512 Play Store icon.
- **File converter** accepts PNG, JPG, WebP, and ICO. Choose one of those formats as output. ICO exports contain 16, 32, 48, and 256 px frames.
- **QR code** turns text or a URL into a scannable PNG at 512, 1024, or 2048 px. The encoder selects a [QR version](https://www.qrcode.com/en/about/version.html) based on the input length.
- A 1024 × 1024 square image works well as a source. Rectangular images are centered and padded for square exports.

The workflows are inspired by the [App Icon Sizer](https://www.appicon.co/app-icon-sizer) and [CloudConvert](https://cloudconvert.com/).
