"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import useBlogSession from "@/app/hooks/useBlogSession";

export default function UmamiScript() {
  const pathname = usePathname();
  const { isLoggedIn, isAuthChecking } = useBlogSession();

  const isPostPage = pathname.startsWith("/post/");

  if (!isPostPage || isAuthChecking || isLoggedIn) {
    return null;
  }

  return (
    <Script
      src="https://cloud.umami.is/script.js"
      data-website-id={process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID}
      strategy="afterInteractive"
    />
  );
}
