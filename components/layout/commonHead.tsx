"use client";
import { useTheme } from "next-themes";
import { useCallback, useEffect, useState } from "react";
import { TfiWrite } from "react-icons/tfi";
import { IoSunny, IoMoon } from "react-icons/io5";
import { useRouter } from "next/navigation";
import { HiCog, HiLogout } from "react-icons/hi";
import DropdownProfile from "../ui/dropdown/dropdownProfile";
import { FaBookBookmark } from "react-icons/fa6";
import { FaSave } from "react-icons/fa";
import { useProfileQuery } from "../ui/profile/query";
import { signIn, signOut } from "next-auth/react";
import { Skeleton } from "../ui/skeleton";
import Link from "next/link";

/** 블로그 이름, 테마 전환과 인증 상태에 맞는 계정 메뉴를 표시한다. 화면별 메뉴와 소개는 MainLayout에서 배치한다. */
export default function Head() {
  const { setTheme, resolvedTheme } = useTheme();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [mounted, setMounted] = useState(false);
  const route = useRouter();

  const { data, isLoading: isProfileLoading } = useProfileQuery({
    enabled: isLoggedIn,
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const response = await fetch("/api/auth/session");
        const result = await response.json();
        if (mounted) {
          setIsLoggedIn(!!result?.user);
          setIsAuthChecking(false);
        }
      } catch {
        if (mounted) {
          setIsLoggedIn(false);
          setIsAuthChecking(false);
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  const loginBtnClick = useCallback(() => {
    signIn();
  }, []);

  return (
    <div
      id="HeadView"
      className="blog-header-inner"
    >
      <div className="blog-header-top">
        <Link
          href="/"
          className="blog-brand"
        >
          <FaBookBookmark aria-hidden="true" className="w-4 h-4" />
          <span>북마크블로그</span>
        </Link>

        <div className="w-auto flex items-center gap-3">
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
            <div className="w-auto h-[45px]">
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
                    case "로그아웃":
                      signOut();
                      break;
                  }
                }}
                items={[
                  { content: "글쓰기", icon: TfiWrite, value: "글쓰기" },
                  { content: "설정", icon: HiCog, value: "설정" },
                  { content: "임시글", icon: FaSave, value: "임시글" },
                  { content: "로그아웃", icon: HiLogout, value: "로그아웃" },
                ]}
              />
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
