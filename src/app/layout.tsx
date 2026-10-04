import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pawgaling",
  description: "For the days between vet visits.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
