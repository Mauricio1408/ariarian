import type { Metadata } from "next";
import { Hanken_Grotesk } from "next/font/google";
import { StoreProvider } from "@/lib/store";
import { Toaster } from "@/components/ui/overlay";
import { MotionProvider } from "@/components/ui/motion-provider";
import "./globals.css";

const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-hanken",
});

export const metadata: Metadata = {
  title: "AriArian — Asset Lifecycle Management",
  description:
    "Interactive prototype of AriArian, asset lifecycle management for DOST and partner agencies: " +
    "registry, custodianship, maintenance triage, and COA-compliant property forms.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // The font variable sits on <html>: Tailwind resolves --font-sans on :root, so a variable set on <body> is undefined there.
    <html lang="en" className={hanken.variable}>
      <head>
        {process.env.NODE_ENV === "development" && (
          // Dev only: a hidden preview pane pauses requestAnimationFrame, which stalls Motion.
          <script dangerouslySetInnerHTML={{ __html: "if(document.hidden){window.__ARIARIAN_HIDDEN__=1;window.requestAnimationFrame=function(cb){return setTimeout(function(){cb(performance.now())},16)};window.cancelAnimationFrame=clearTimeout;}" }} />
        )}
      </head>
      <body className="font-sans antialiased">
        <StoreProvider>
          <MotionProvider>
            {children}
            <Toaster />
          </MotionProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
