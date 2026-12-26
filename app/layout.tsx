import type { Metadata, Viewport } from "next";
import "./globals.css";
import GameHints from "./components/GameHints";
import "./components/handheld.css";
import "./components/folio.css";
import "./components/clarity.css";
import "./components/field-signs.css";
import "./components/tower-focus.css";
import "./components/highlands.css";

export const metadata: Metadata = {
  title: "HEX Tactics",
  description: "Climb the Tower solo or with up to seven friends. Plan simultaneous turns, intercept spells and forge elemental combinations.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0a1725",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}<GameHints/></body>
    </html>
  );
}

