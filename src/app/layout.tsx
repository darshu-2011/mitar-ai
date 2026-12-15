import type { Metadata, Viewport } from "next";
import { AppBootstrap } from "./components/AppBootstrap";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "MITRA AI", template: "%s · MITRA AI" },
  description: "Yaara, your everyday AI companion by MITRA Technologies.",
  applicationName: "MITRA AI",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "MITRA" },
  icons: { icon: "/icons/mitra-icon.svg", apple: "/icons/mitra-icon.svg" },
};

export const viewport: Viewport = { themeColor: "#0F172A" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col"><AppBootstrap />{children}</body>
    </html>
  );
}
