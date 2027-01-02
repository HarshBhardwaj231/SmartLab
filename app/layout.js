import "./globals.css";
import { Plus_Jakarta_Sans } from "next/font/google";

const font = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata = {
  title: "SmartLab | Computer Lab Issue Reporting System",
  description:
    "SmartLab lets students report college computer lab problems by scanning a QR code, and helps admins track and fix them.",
  verification: { google: "BNS3V7OMKc_SJy8tumceIe3Zvuq7viZXy_elPzJd-UQ" },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={font.className}>{children}</body>
    </html>
  );
}
