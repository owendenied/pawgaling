import type { Metadata, Viewport } from "next";
import { Fredoka, Nunito } from "next/font/google";

import { BRAND_COLORS } from "@/lib/design/brand-colors";

import "./globals.css";

// Body text (500 to 800). A variable font, so every weight is one file.
const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-nunito",
});

// Headings, buttons, stats and the wordmark (500 to 700). Also variable,
// so the 700 celebration and stat numbers cost no extra file.
const fredoka = Fredoka({
  subsets: ["latin"],
  variable: "--font-fredoka",
});

export const metadata: Metadata = {
  // Each screen sets its own title, e.g. "Records · Pawgaling".
  title: { default: "Pawgaling", template: "%s · Pawgaling" },
  description: "For the days between vet visits.",
};

// The phone's browser bar matches the white screens. Home sets the wall
// colour for itself, since its room reaches the top of the screen.
export const viewport: Viewport = {
  themeColor: BRAND_COLORS.white,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${nunito.variable} ${fredoka.variable}`}>
      <body>{children}</body>
    </html>
  );
}
