import type { Metadata, Viewport } from "next";
import { BIZ_UDPGothic } from "next/font/google";
import { IosViewportGuard } from "@/components/IosViewportGuard";
import { MobileFrameProvider } from "@/contexts/MobileFrameContext";
import { UserLanguageProvider } from "@/contexts/UserLanguageContext";
import "./globals.css";

/**
 * モリサワのユニバーサルデザイン書体。字形が大きく、似た文字を見分けやすい。
 * 本人が文を確かめ、相手が字幕を読む画面なので、読みやすさを優先した。
 */
const udGothic = BIZ_UDPGothic({
  weight: ["400", "700"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-ud",
});

export const metadata: Metadata = {
  title: "EchoBridge Care",
  description: "発話・聴覚障がいのある方や外国語話者のための医療アクセス・対面診察支援AI",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#f3f5f5",
  // スマートフォンでキーボードが開いたら、下部の返答欄が隠れないよう画面を縮める。
  interactiveWidget: "resizes-content",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className={`${udGothic.variable} min-h-full overflow-x-clip`}>
      <body className="min-h-screen min-h-[100svh] overflow-x-clip bg-subtle select-none">
        <UserLanguageProvider>
          <MobileFrameProvider>
            <IosViewportGuard />
            <div
              data-testid="mobile-app-shell"
              className="mx-auto flex min-h-screen min-h-[100svh] w-full max-w-md flex-col overflow-x-clip border-x border-line bg-canvas shadow-xl"
            >
              {children}
            </div>
          </MobileFrameProvider>
        </UserLanguageProvider>
      </body>
    </html>
  );
}
