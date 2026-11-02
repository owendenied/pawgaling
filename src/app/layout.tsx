import type { Metadata } from "next";
import { Fredoka, Nunito } from "next/font/google";

import "./globals.css";

// Body text. A variable font, so every weight from 400 to 800 is one file.
const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-nunito",
});

// Headings, buttons and the wordmark use one weight only.
const fredoka = Fredoka({
  weight: "600",
  subsets: ["latin"],
  variable: "--font-fredoka",
});

export const metadata: Metadata = {
  // Each screen sets its own title, e.g. "Records · Pawgaling".
  title: { default: "Pawgaling", template: "%s · Pawgaling" },
  description: "For the days between vet visits.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${nunito.variable} ${fredoka.variable}`}>
      <body>{children}</body>
    </html>
  );
}
