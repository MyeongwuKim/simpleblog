"use client";

import { signIn, signOut, useSession } from "next-auth/react";
import Image from "next/image";
import Link from "next/link";
import { useCallback } from "react";
import { FiArrowLeft, FiLogIn } from "react-icons/fi";
import { RiKakaoTalkFill } from "react-icons/ri";

/** 실제 배포와 데모의 로그인 방식을 유지하면서 블로그 관리 화면에 진입한다. */
export default function Signin() {
  const { data } = useSession();
  const isDemo = process.env.NEXT_PUBLIC_DEMO === "true";
  const login = useCallback(() => {
    const requested = new URLSearchParams(window.location.search).get("callbackUrl");
    // Only resume the same-origin OAuth authorization route; never redirect to arbitrary input.
    const callbackUrl = requested?.startsWith("/mcp/authorize?") && !isDemo ? requested : "/";
    void signIn(isDemo ? "credentials" : "kakao", { redirect: true, callbackUrl });
  }, [isDemo]);

  return <section className="archive-signin-card" aria-labelledby="signin-title">
    <div className="archive-signin-brand">
      <Image src="/brand/bookmark.svg" alt="" width={58} height={58} unoptimized />
      <span>북마크<span>블로그</span></span>
    </div>
    <h1 id="signin-title">로그인</h1>
    <p>블로그 관리 화면에 로그인합니다.</p>
    <button type="button" className={`archive-signin-button ${isDemo ? "demo" : "kakao"}`} onClick={login}>
      {isDemo ? <FiLogIn aria-hidden="true" /> : <RiKakaoTalkFill aria-hidden="true" />}
      {isDemo ? "데모 로그인" : "카카오로 로그인"}
    </button>
    {data && <button type="button" className="archive-signin-logout" onClick={() => void signOut()}>로그아웃</button>}
    <Link href="/" className="archive-signin-back"><FiArrowLeft aria-hidden="true" /> 블로그로 돌아가기</Link>
  </section>;
}
