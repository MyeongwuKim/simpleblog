import type { Metadata } from "next";

import "./globals.css";
import "./focus.css";
import "./studio.css";
import { pretendard, jetbrainsMono } from "./fonts";

import MainLayout from "@/components/layout/mainLayout";
import MyProvider from "@/components/myprovider";
import UmamiScript from "@/components/analytics/UmamiScript";
import { HeaderVisibilityProvider } from "@/components/providers/HeaderVisibilityProvider";

export const metadata: Metadata = {
  title: "북마크 블로그 | 게시글",
  metadataBase: new URL("https://mw-simpleblog.vercel.app"),
  description:
    "각종 개발, 사이드프로젝트, 트러블슈팅 내용을 기록하는 블로그입니다.",
  openGraph: {
    title: "김명우 개발 블로그",
    description:
      "각종 개발, 사이드프로젝트, 트러블슈팅 내용을 기록하는 블로그입니다.",
    url: "https://mw-simpleblog.vercel.app",
    siteName: "김명우 개발 블로그",
    locale: "ko_KR",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "김명우 개발 블로그",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "김명우 개발 블로그",
    description:
      "각종 개발, 사이드프로젝트, 트러블슈팅 내용을 기록하는 블로그입니다.",
    images: ["/og-image.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ko"
      suppressHydrationWarning
      className={`${pretendard.variable} ${jetbrainsMono.variable} w-full h-full`}
    >
      <head>
        <link rel="icon" href="/brand/bookmark-32.png" type="image/png" sizes="32x32" />
        <link rel="icon" href="/brand/bookmark-192.png" type="image/png" sizes="192x192" />
        <link rel="icon" href="/brand/bookmark.svg" type="image/svg+xml" sizes="any" />
        <link rel="apple-touch-icon" href="/brand/bookmark-180.png" sizes="180x180" />
      </head>

      <body suppressHydrationWarning className="w-full min-h-full bg-bg-page2">
        <MyProvider>
          <UmamiScript />
          <HeaderVisibilityProvider>
            <MainLayout>{children}</MainLayout>
          </HeaderVisibilityProvider>
        </MyProvider>
      </body>
    </html>
  );
}
