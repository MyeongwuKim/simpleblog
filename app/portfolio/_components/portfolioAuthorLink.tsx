"use client";

import Link, { useLinkStatus } from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

/** 스트리밍 로딩 화면 대신 실제 페이지 응답 전까지 눌린 링크에 진행 상태를 표시한다. */
function AuthorLinkPending() {
  const { pending } = useLinkStatus();
  return pending ? <span className="pointer-events-none absolute bottom-1 left-1/2 h-0.5 w-4 -translate-x-1/2 animate-pulse rounded-full bg-current motion-reduce:animate-none" role="status" aria-label="페이지 이동 중" aria-busy="true" /> : null;
}

/** 등록이나 현재 상세 수정은 미리 준비하고, 관리 목록의 여러 수정 링크는 실제 이동 의도가 있을 때 한 건씩 준비한다. */
export default function PortfolioAuthorLink({ href, label, children, className = "archive-settings-secondary", eager = false }: { href: string; label?: string; children: ReactNode; className?: string; eager?: boolean }) {
  const router = useRouter();
  const prepare = eager ? undefined : () => router.prefetch(href);
  return <Link className={`${className} relative`} href={href} aria-label={label} prefetch={eager} onPointerEnter={prepare} onFocus={prepare}>{children}<AuthorLinkPending /></Link>;
}
