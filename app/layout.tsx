import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import Providers from "./providers";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
    subsets: ["latin"],
    weight: ["400", "500", "600", "700"],
    variable: "--font-body",
    display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
    subsets: ["latin"],
    weight: ["400", "500", "600"],
    variable: "--font-code",
    display: "swap",
});

export const metadata: Metadata = {
    title: "Viewgrams — Precision Mermaid Diagram Studio",
    description: "Draft, inspect, organize, and export architecture and software diagrams in real time with Mermaid.",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" data-theme="light" suppressHydrationWarning>
            <body className={`${plusJakarta.variable} ${jetbrainsMono.variable} antialiased`}>
                <Providers>{children}</Providers>
            </body>
        </html>
    );
}
