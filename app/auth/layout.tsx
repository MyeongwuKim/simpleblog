import type { Metadata } from "next";
import SessionBoundary from "@/components/providers/sessionBoundary";

export const metadata: Metadata = {
  title: "로그인",
  description: "auth",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <SessionBoundary>
      <main className="archive-auth-layout">
        {children}
      </main>
    </SessionBoundary>
  );
}
