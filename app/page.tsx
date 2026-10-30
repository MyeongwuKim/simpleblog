import InfiniteScrollProvider from "@/components/layout/InfiniteScroll/infiniteScrollProvider";
import { redirect } from "next/navigation";
import { db } from "./lib/db";
import { Suspense } from "react";
import Postfilter, { PostPeriodFilter } from "@/components/layout/postFilter";

interface HomePageProps {
  searchParams: Promise<{ tag?: string; datetype?: string }>;
}
const VALID_DATE_TYPES = ["year", "month", "week"];

/** 공개 글이 연결된 태그·유효한 기간만 목록 조회에 전달한다. 비어 있는 태그 URL은 전체 목록으로 돌려보낸다. */
export default async function Home({ searchParams }: HomePageProps) {
  const { tag, datetype } = await searchParams;
  if (datetype && !VALID_DATE_TYPES.includes(datetype)) return redirect("/");
  if (tag && !(await db.tag.findFirst({
    where: { body: tag, isTemp: false, posts: { some: { isTemp: false } } },
    select: { id: true },
  }))) return redirect("/");
  const queryKey = !tag && !datetype ? ["post"] : ["post", { ...(tag && { tag }), ...(datetype && { datetype }) }];

  return (
    <section className="post-index" aria-labelledby="post-index-title">
      <div className="archive-list-heading">
        <h1 id="post-index-title">{tag ? `#${tag}` : "모든 기록"}</h1>
        <Suspense fallback={null}><PostPeriodFilter /></Suspense>
      </div>
      <Suspense fallback={null}><Postfilter /></Suspense>
      <InfiniteScrollProvider refetchOnMount="always" queryKey={queryKey} type="post" />
    </section>
  );
}
