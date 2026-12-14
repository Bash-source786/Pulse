import type { Metadata, Viewport } from "next";
import "./globals.css";
import PwaRegister from "./pwa-register";

export const metadata: Metadata = {
  title: "Tether | Your personal operator",
  description: "A private AI operator that works across your digital life.",
  manifest: "/manifest.webmanifest",
  applicationName: "Tether",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Tether" },
  formatDetection: { telephone: false },
  icons: { icon: "/icon.svg", shortcut: "/icon.svg" },
};
export const viewport: Viewport = {
  themeColor: "#0b0d10", width: "device-width", initialScale: 1, viewportFit: "cover",
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><PwaRegister />{children}</body></html>;
}