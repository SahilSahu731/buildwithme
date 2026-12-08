import type { Metadata, Viewport } from "next";
import "./globals.css";
import { RouteProgress } from "@/components/layout/route-progress";

export const metadata: Metadata = {
  metadataBase: process.env.APP_URL ? new URL(process.env.APP_URL) : undefined,
  title: {
    default: "BuildWithMe — Stop building alone.",
    template: "%s · BuildWithMe",
  },
  description:
    "Commit to weekly goals, trade honest feedback with other builders, and try a cofounder for two weeks before you commit. Proof of work, not posts.",
  applicationName: "BuildWithMe",
  icons: { icon: "/icon.svg" },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#121211",
  colorScheme: "dark",
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <RouteProgress />
        {children}
      </body>
    </html>
  );
}
