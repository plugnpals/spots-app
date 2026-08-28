import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "S.P.O.T.S.",
  description: "Secret Placement of Top Spots — find og del gode spots i København.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="da" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
