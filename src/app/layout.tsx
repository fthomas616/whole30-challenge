import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Chrome } from "@/components/Chrome";

export const metadata: Metadata = {
  title: "Whole30 Challenge",
  description: "A group Whole30 food challenge tracker with a live leaderboard.",
  appleWebApp: {
    capable: true,
    title: "Whole30",
    statusBarStyle: "default",
  },
};

// Mobile-first: fit large phones (iPhone Pro Max, Galaxy S25 Ultra) edge to edge.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans antialiased">
        <Chrome>{children}</Chrome>
      </body>
    </html>
  );
}
