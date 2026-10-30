"use client";

import "./blogIdentity.css";

import { useProfileQuery } from "../ui/profile/query";
import ProfileSummary from "../ui/profile/profileSummary";
import { Skeleton } from "../ui/skeleton";
import { useId, useState } from "react";
import ProfileAbout from "../ui/profile/profileAbout";
import SessionBoundary from "../providers/sessionBoundary";

/** 목록의 작성자 요약 아래에 저장된 소개를 펼친다. 접으면 편집 중인 임시 입력도 해제한다. */
export default function BlogIdentity() {
  const { data, isLoading, isError, refetch } = useProfileQuery();
  const [isExpanded, setIsExpanded] = useState(false);
  const aboutId = useId();

  if (isLoading) return <div className="blog-identity-loading" aria-label="소개 불러오는 중">
    <Skeleton className="h-16 w-16 shrink-0" rounded="rounded-full" />
    <div className="flex-1 space-y-3"><Skeleton className="h-5 w-2/3" /><Skeleton className="h-3 w-1/2" /></div>
  </div>;

  if (isError) return <div className="blog-identity-error">소개를 불러오지 못했습니다. <button type="button" onClick={() => refetch()}>다시 시도</button></div>;

  return <>
    <ProfileSummary profile={data?.data ?? null} onAbout={() => setIsExpanded(!isExpanded)} isExpanded={isExpanded} aboutId={aboutId} />
    {isExpanded && <section id={aboutId} className="identity-about" aria-label="자기소개">
      <SessionBoundary><ProfileAbout /></SessionBoundary>
    </section>}
  </>;
}
