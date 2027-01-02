import "./globals.css";
import { Plus_Jakarta_Sans } from "next/font/google";
import ThemeToggle from "../lib/ThemeToggle";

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

const LOAD_THEME = `try { if (localStorage.getItem("theme") === "dark") document.documentElement.classList.add("dark"); } catch {}`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={font.className}>
        <script dangerouslySetInnerHTML={{ __html: LOAD_THEME }} />
        {children}
        <ThemeToggle />
      </body>
    </html>
  );
}
