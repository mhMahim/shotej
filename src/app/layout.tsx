import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ShoppingBagDrawer } from "@/components/store/ShoppingBagDrawer";
import { CartProvider } from "@/context/CartContext";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Shotej (সতেজ) — Fresh Vegetable Delivery in Dhaka | Cash on Delivery",
  description:
    "Morning-harvested fresh Bangladeshi vegetables delivered in 1–2 hours across Dhaka. Honest weights, transparent ৳ pricing, and 100% Cash on Delivery.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F8FAFC] text-slate-900">
        <CartProvider>
          {children}
          <ShoppingBagDrawer />
        </CartProvider>
      </body>
    </html>
  );
}
