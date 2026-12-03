import { PostList } from "@/components/layout/InfiniteScroll/postList";
import { redirect } from "next/navigation";
import { db } from "./lib/db";
import { Suspense } from "react";
import Postfilter, { PostPeriodFilter } from "@/components/layout/postFilter";
import { getFirstPostsPage } from "./lib/server/postList";
import BlogIdentity from "@/components/layout/blogIdentity";
import PageHeading from "@/components/layout/pageHeading";
import { PostListSkeleton } from "@/components/ui/skeleton";

interface HomePageProps {
  searchParams: Promise<{ tag?: string; datetype?: string }>;
}
const VALID_DATE_TYPES = ["year", "month", "week"];

/** 홈은 작성자 소개와 공개 게시글 목록을 표시한다. 첫 목록은 서버에서 조회하며 태그·기간 필터를 유지한다. */
export default async function Home({ searchParams }: HomePageProps) {
  const { tag, datetype } = await searchParams;
  if (datetype && !VALID_DATE_TYPES.includes(datetype)) return redirect("/");
  if (tag && !(await db.tag.findFirst({
    where: { body: tag, isTemp: false, posts: { some: { isTemp: false } } },
    select: { id: true },
  }))) return redirect("/");
  const filters = { ...(tag && { tag }), ...(datetype && { datetype }) };
  return (
    <section className="listing-page archive-posts-page" aria-labelledby="posts-title">
      <PageHeading id="posts-title" title="게시글" />
      <div className="studio-identity-strip"><BlogIdentity /></div>
      <div className="archive-workspace">
        <aside className="archive-topic-index" aria-label="주제별 기록">
          <h2>주제별 기록</h2>
          <Suspense fallback={null}><Postfilter /></Suspense>
        </aside>
        <section className="post-index studio-post-index" aria-labelledby="post-index-title">
          <div className="archive-list-heading">
            <h2 id="post-index-title">{tag ? `#${tag}` : "모든 기록"}</h2>
            <Suspense fallback={null}><PostPeriodFilter /></Suspense>
          </div>
          <Suspense fallback={<div role="status" aria-label="게시글 불러오는 중" aria-busy="true">{Array.from({ length: 3 }, (_, index) => <PostListSkeleton key={index} />)}</div>}>
            <InitialPostList key={`${tag ?? "all"}:${datetype ?? "all"}`} filters={filters} />
          </Suspense>
        </section>
      </div>
    </section>
  );
}

/** 첫 페이지 조회는 목록 영역에서만 기다리므로 제목과 필터는 먼저 표시한다. */
async function InitialPostList({ filters }: { filters: { tag?: string; datetype?: string } }) {
  const firstPage = await getFirstPostsPage(filters.tag || "all", filters.datetype || "all").catch((error: unknown) => {
    console.error("첫 게시글 목록 조회 실패", error);
    return undefined;
  });
  return <PostList filters={filters} firstPage={firstPage} />;
}
