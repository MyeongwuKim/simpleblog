"use client";
import IntroCard from "@/components/ui/profile/introCard";
import { useProfileQuery } from "@/components/ui/profile/query";
import SocialForm from "@/components/ui/profile/socialForm";
import TagForm from "@/components/ui/profile/tagForm";
import { SettingSkeleton } from "@/components/ui/skeleton";

/** 프로필 조회 결과를 각 설정 섹션에 전달한다. 오류가 발생하면 조회를 다시 시도할 수 있다. */
export default function SettingForm() {
  const { data: profileResult, isLoading: profileLoading, isError, refetch } = useProfileQuery();
  if (profileLoading) return <SettingSkeleton />;
  if (isError || !profileResult?.ok) return <div className="archive-settings-card" role="alert">프로필 정보를 불러오지 못했습니다. <button type="button" className="archive-settings-secondary" onClick={() => void refetch()}>다시 시도</button></div>;
  const data = profileResult.data;
  return <div className="archive-settings-sections">
    <IntroCard introduce={data?.introduce} pImg={data?.profileImg ?? null} title={data?.title} />
    <SocialForm github={data?.github ?? null} instagram={data?.instagram ?? null} notion={data?.notion ?? null} />
    <TagForm />
  </div>;
}
