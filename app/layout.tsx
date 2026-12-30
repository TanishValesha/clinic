import type { Metadata } from "next";
import "@fontsource-variable/google-sans";
import "./globals.css";

import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: "Glow Skin & Laser Clinic",
  description: "Appointments and patients for Glow Skin & Laser Clinic",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
