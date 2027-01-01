import { Analytics } from "@vercel/analytics/react";
import "./globals.css";
import "highlight.js/styles/devibeans.css";
import { SpeedInsights } from "@vercel/speed-insights/next";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        {children}
        <SpeedInsights />
      </body>
      <Analytics />
    </html>
  );
}
