import type { Metadata } from "next";
import localFont from 'next/font/local';
import { Open_Sans } from 'next/font/google';
import "./globals.css";
import 'katex/dist/katex.min.css';
import { ThemeProvider } from "@/components/theme-provider";
import Footer from "@/components/Footer";
import ThemeToggle from "@/components/ThemeToggle"; // Import the new component

const openSans = Open_Sans({ subsets: ["latin"], variable: '--font-open-sans' });

// Ensure these paths match EXACTLY where you moved your fonts in src/fonts/
const intelMono = localFont({
  src: [
    { path: '../fonts/IntelOneMono-Regular.ttf', weight: '400', style: 'normal' },
    { path: '../fonts/IntelOneMono-Bold.ttf', weight: '700', style: 'normal' },
    { path: '../fonts/IntelOneMono-Italic.ttf', weight: '400', style: 'italic' },
    { path: '../fonts/IntelOneMono-BoldItalic.ttf', weight: '700', style: 'italic' },
    { path: '../fonts/IntelOneMono-Light.ttf', weight: '300', style: 'normal' },
    { path: '../fonts/IntelOneMono-LightItalic.ttf', weight: '300', style: 'italic' },
    { path: '../fonts/IntelOneMono-Medium.ttf', weight: '500', style: 'normal' },
    { path: '../fonts/IntelOneMono-MediumItalic.ttf', weight: '500', style: 'italic' },
  ],
  variable: '--font-intel-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: "Felix Leeb",
  description: "Personal Website",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${openSans.variable} ${intelMono.variable} font-sans max-w-[720px] mx-auto border-x-2 border-border min-h-screen flex flex-col relative`}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <main className="flex-1 bg-background fade-in">
            {children}
          </main>
          <Footer />
          <ThemeToggle /> {/* Render the floating button here */}
        </ThemeProvider>
      </body>
    </html>
  );
}