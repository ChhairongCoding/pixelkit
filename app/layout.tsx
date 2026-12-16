import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PixelKit — App icons, image conversion, and QR codes",
  description: "Generate app icons, convert images, and create QR codes locally in your browser.",
  icons: { icon: "/sample-icon.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
