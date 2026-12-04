"use client";

import "./blogIdentity.css";

import { useProfileQuery } from "../ui/profile/query";
import ProfileSummary from "../ui/profile/profileSummary";
import { Skeleton } from "../ui/skeleton";
import { useId, useState } from "react";
import ProfileAbout from "../ui/profile/profileAbout";
import SessionBoundary from "../providers/sessionBoundary";
import GitHubActivity, { GitHubActivityPlaceholder } from "./githubActivity";
import { getGitHubUsername } from "@/app/lib/githubActivity";

/** 작성자 요약과 공개 GitHub 활동을 함께 표시하고, 저장된 긴 소개는 별도로 펼친다. GitHub 요청은 게시글 목록을 막지 않는다. */
export default function BlogIdentity() {
  const { data, isLoading, isError, refetch } = useProfileQuery();
  const [isExpanded, setIsExpanded] = useState(false);
  const aboutId = useId();

  if (isLoading) return <div className="identity-profile-row" aria-label="소개 불러오는 중">
    <div className="blog-identity-loading"><Skeleton className="h-16 w-16 shrink-0" rounded="rounded-full" /><div className="flex-1 space-y-3"><Skeleton className="h-5 w-2/3" /><Skeleton className="h-3 w-1/2" /></div></div>
    <div className="github-activity" aria-hidden="true"><Skeleton className="h-5 w-28 mb-3" /><GitHubActivityPlaceholder /></div>
  </div>;

  if (isError) return <div className="blog-identity-error">소개를 불러오지 못했습니다. <button type="button" onClick={() => refetch()}>다시 시도</button></div>;

  const profile = data?.data ?? null;
  const githubUsername = getGitHubUsername(profile?.github);
  const summary = <ProfileSummary profile={profile} onAbout={() => setIsExpanded(!isExpanded)} isExpanded={isExpanded} aboutId={aboutId} />;
  return <>
    {githubUsername ? <div className="identity-profile-row">{summary}<GitHubActivity key={githubUsername} username={githubUsername} /></div> : summary}
    {isExpanded && <section id={aboutId} className="identity-about" aria-label="자기소개">
      <SessionBoundary><ProfileAbout /></SessionBoundary>
    </section>}
  </>;
}
