import type { Metadata, Viewport } from "next";
import "./base.css";
import "./house/house.css";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Rail } from "@/components/layout/Rail";

export const metadata: Metadata = {
  title: "Memory",
  description: "What your agents remember about you",
};
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4e4c1" },
    { media: "(prefers-color-scheme: dark)", color: "#1a1f3a" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* the light someone chose, before the first paint; otherwise the computer's own */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('smriti-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}`,
          }}
        />
      </head>
      <body>
        <div className="app">
          {/* here through every page, the sign-in page too: the script runs once */}
          <Rail />
          <main className="pane"><Providers>{children}</Providers></main>
        </div>
        <script src="/house.js" defer />
      </body>
    </html>
  );
}
