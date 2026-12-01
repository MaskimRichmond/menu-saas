import type { Metadata } from "next";
import { Onest } from "next/font/google";
import "./globals.css";

const onest = Onest({
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-onest",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Меню заведений — Доставка и самовывоз",
  description: "Онлайн-витрина меню и заказ через WhatsApp",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru" className={`${onest.variable} h-full antialiased`}>
      <body
        className={`${onest.className} min-h-full flex flex-col bg-zinc-100 text-zinc-900`}
      >
        {children}
      </body>
    </html>
  );
}
