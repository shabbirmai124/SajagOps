import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SajagOps | Fire & life-safety assurance",
  description: "Know what was due. Prove what was done. Close what wasn't.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning><body suppressHydrationWarning>{children}</body></html>;
}
