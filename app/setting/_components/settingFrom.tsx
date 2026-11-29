"use client";
import IntroCard from "@/components/ui/profile/introCard";
import { useProfileQuery } from "@/components/ui/profile/query";
import SocialForm from "@/components/ui/profile/socialForm";
import TagForm from "@/components/ui/profile/tagForm";
import { SettingSkeleton } from "@/components/ui/skeleton";

export default function SettingForm() {
  const {
    data: profileResult,
    isLoading: profileLoading,
    isError,
  } = useProfileQuery();

  if (profileLoading || !profileResult || !profileResult.ok || isError)
    return <SettingSkeleton />;

  const data = profileResult.data;

  return (
    <div className="layout">
      <div className="flex gap-6 flex-col">
        <IntroCard
          introduce={data?.introduce}
          pImg={data?.profileImg ?? null}
          title={data?.title}
        />
        <SocialForm
          github={data?.github ?? null}
          instagram={data?.instagram ?? null}
          notion={data?.notion ?? null}
        />
        <TagForm />
      </div>
    </div>
  );
}
