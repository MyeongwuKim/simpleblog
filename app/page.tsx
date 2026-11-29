import { PostList } from "@/components/layout/InfiniteScroll/lists";
import { redirect } from "next/navigation";
import { db } from "./lib/db";
import { Suspense } from "react";
import Postfilter, { PostPeriodFilter } from "@/components/layout/postFilter";
import { getFirstPostsPage } from "./lib/server/postList";

interface HomePageProps {
  searchParams: Promise<{ tag?: string; datetype?: string }>;
}
const VALID_DATE_TYPES = ["year", "month", "week"];

/** 유효한 태그·기간의 첫 게시글 목록을 서버에서 렌더링하고 이후 페이지는 목록에 맡긴다. */
export default async function Home({ searchParams }: HomePageProps) {
  const { tag, datetype } = await searchParams;
  if (datetype && !VALID_DATE_TYPES.includes(datetype)) return redirect("/");
  if (tag && !(await db.tag.findFirst({
    where: { body: tag, isTemp: false, posts: { some: { isTemp: false } } },
    select: { id: true },
  }))) return redirect("/");
  const filters = { ...(tag && { tag }), ...(datetype && { datetype }) };
  const firstPage = await getFirstPostsPage(tag || "all", datetype || "all").catch((error: unknown) => {
    console.error("첫 게시글 목록 조회 실패", error);
    return undefined;
  });

  return (
    <section className="post-index" aria-labelledby="post-index-title">
      <div className="archive-list-heading">
        <h1 id="post-index-title">{tag ? `#${tag}` : "모든 기록"}</h1>
        <Suspense fallback={null}><PostPeriodFilter /></Suspense>
      </div>
      <Suspense fallback={null}><Postfilter /></Suspense>
      <PostList filters={filters} firstPage={firstPage} />
    </section>
  );
}
