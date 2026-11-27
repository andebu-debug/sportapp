import "./globals.css";
import { APP } from "../lib/config";

export const metadata = {
  title: APP.name,
  description: APP.tagline,
  manifest: "/manifest.json",
  icons: { icon: "/favicon.png", apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: APP.name, statusBarStyle: "black-translucent" },
};

export const viewport = {
  themeColor: APP.accent,
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="no">
      <body style={{ "--accent": APP.accent }}>{children}</body>
    </html>
  );
}
