"use client";
import { useTheme } from "next-themes";
import { useCallback, useEffect, useState, useTransition, type ReactNode } from "react";
import { TfiWrite } from "react-icons/tfi";
import { IoSunny, IoMoon } from "react-icons/io5";
import { useRouter } from "next/navigation";
import { HiCog, HiLogout } from "react-icons/hi";
import DropdownProfile from "../ui/dropdown/dropdownProfile";
import { FaSave } from "react-icons/fa";
import { FiLayers } from "react-icons/fi";
import { useProfileQuery } from "../ui/profile/query";
import { signIn, signOut } from "next-auth/react";
import { Skeleton } from "../ui/skeleton";
import Link from "next/link";
import Image from "next/image";
import useBlogSession from "@/app/hooks/useBlogSession";

/** 블로그 이름, 테마 전환과 인증 상태에 맞는 계정 메뉴를 표시한다. 화면별 메뉴를 MainLayout에서 전달받아 헤더 안에 배치한다. */
export default function Head({ navigation }: { navigation?: ReactNode }) {
  const { setTheme, resolvedTheme } = useTheme();
  const { isLoggedIn, isAuthChecking } = useBlogSession();
  const [mounted, setMounted] = useState(false);
  const route = useRouter();
  const [portfolioPending, startPortfolioNavigation] = useTransition();

  const { data, isLoading: isProfileLoading } = useProfileQuery({
    enabled: isLoggedIn,
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  const loginBtnClick = useCallback(() => {
    signIn();
  }, []);

  return (
    <div
      id="HeadView"
      className="blog-header-inner"
    >
      <div className={`blog-header-top ${navigation ? "studio-header-with-nav" : ""}`}>
        <Link
          href="/"
          className="blog-brand"
          aria-label="북마크블로그"
        >
          <Image src="/brand/bookmark.svg" alt="" width={30} height={30} unoptimized className="blog-brand-mark" />
          <span className="blog-brand-wordmark"><strong>북마크</strong><span>블로그</span></span>
        </Link>

        {navigation && <div className="studio-header-nav">{navigation}</div>}

        <div className="studio-header-actions w-auto flex items-center gap-3">
          <button type="button" className="theme-button"
            aria-label={mounted && resolvedTheme === "dark" ? "라이트 모드로 전환" : "다크 모드로 전환"}
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
            {mounted && resolvedTheme === "dark" ? <IoMoon /> : <IoSunny />}
          </button>
          {isAuthChecking ? (
            <Skeleton className="h-[35px] w-[90px]" rounded="rounded-md" />
          ) : !isLoggedIn ? (
            <button type="button" className="login-button" onClick={loginBtnClick}>로그인</button>
          ) : isProfileLoading ? (
            <Skeleton className="h-[35px] w-[35px]" rounded="rounded-full" />
          ) : (
            <div className="w-auto h-[45px] relative" onPointerEnter={() => route.prefetch("/portfolio/manage/new")} onFocus={() => route.prefetch("/portfolio/manage/new")}>
              <DropdownProfile
                profileImg={data?.data && data?.data.profileImg}
                clickEvt={async (content: string) => {
                  switch (content) {
                    case "설정":
                      route.push("/setting");
                      break;
                    case "임시글":
                      route.push("/temp");
                      break;
                    case "글쓰기":
                      route.push("/write");
                      break;
                    case "포트폴리오 등록":
                      startPortfolioNavigation(() => route.push("/portfolio/manage/new"));
                      break;
                    case "로그아웃":
                      signOut();
                      break;
                  }
                }}
                items={[
                  { content: "글쓰기", icon: TfiWrite, value: "글쓰기" },
                  { content: "포트폴리오 등록", icon: FiLayers, value: "포트폴리오 등록" },
                  { content: "설정", icon: HiCog, value: "설정" },
                  { content: "임시글", icon: FaSave, value: "임시글" },
                  { content: "로그아웃", icon: HiLogout, value: "로그아웃" },
                ]}
              />
              {portfolioPending && <span className="studio-nav-pending" role="status" aria-label="포트폴리오 등록 화면 이동 중" aria-busy="true" />}
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
