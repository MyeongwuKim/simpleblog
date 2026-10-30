"use client";

import Link from "next/link";
import { FiArrowLeft } from "react-icons/fi";
import DefButton from "@/components/ui/buttons/defButton";
import { usePostStats } from "./usePostStats";
import PostStatsMetrics from "./postStatsMetrics";
import "./postStats.css";

/** 글 제목과 조회수 요약을 조합한다. 통계 오류에서는 재시도를 제공하고 원문 복귀 링크를 유지한다. */
export default function PostStatsBody({ postId, title, slug }: { postId: string; title: string; slug: string }) {
  const { data, isLoading, isError, refetch, isFetching } = usePostStats(postId);

  return <section className="post-stats" aria-labelledby="post-stats-title">
    <Link className="stats-back" href={`/post/${slug}`}><FiArrowLeft aria-hidden="true" />게시글로 돌아가기</Link>
    <header className="stats-heading">
      <h1 id="post-stats-title">조회 통계</h1>
      <p>{title}</p>
    </header>
    {isError ? <div className="stats-error" role="alert">
      <p>조회수를 불러오지 못했습니다.</p>
      <div><DefButton btnColor="cyan" innerItem="다시 시도" isLoading={isFetching} loadingLabel="조회수 불러오는 중" onClickEvt={() => { void refetch(); }} /></div>
    </div> : <PostStatsMetrics stats={data?.data} isLoading={isLoading} />}
    <p className="stats-note">같은 IP의 하루 중복 조회는 한 번으로 집계합니다. 일별 통계는 UTC 기준입니다.</p>
  </section>;
}
