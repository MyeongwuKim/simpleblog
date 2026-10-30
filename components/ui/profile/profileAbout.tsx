"use client";

import dynamic from "next/dynamic";
import { useSession } from "next-auth/react";
import { useProfileIntroduction } from "./useProfileIntroduction";
import { useProfileQuery } from "./query";
import { Skeleton } from "../skeleton";
import DefButton from "../buttons/defButton";
import LabelButton from "../buttons/labelButton";
import { TextAreaField } from "../input/textAreaField";
import "./profileAbout.css";

const ProfileMarkdown = dynamic(() => import("@/components/write/reactMD"), {
  ssr: false,
  loading: () => <div aria-hidden="true" className="space-y-4"><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-2/3" /></div>,
});

/** 펼친 소개 영역에서 저장된 원문을 읽고, 로그인한 작성자에게 편집·취소·저장 기능을 제공한다. */
export default function ProfileAbout() {
  const { data, isLoading, isError, refetch } = useProfileQuery();
  const { data: session } = useSession();
  const content = data?.data?.content ?? "";
  const { draft, setDraft, isEditing, isPending, saveError, startEditing, cancelEditing, saveIntroduction } = useProfileIntroduction(content);

  if (isLoading) return <div className="space-y-4" aria-label="소개 불러오는 중"><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-2/3" /></div>;
  if (isError) return <p>소개를 불러오지 못했습니다. <button type="button" onClick={() => refetch()}>다시 시도</button></p>;

  return (
    <div className="profile-about-content">
      {saveError && <p role="alert" className="text-red-600 dark:text-red-400">{saveError}</p>}
      {session && !isEditing && <div className="about-read-actions">
        <LabelButton onClickEvt={startEditing} innerItem={content ? "소개 수정" : "소개 작성"} />
      </div>}
      {isEditing ? <form onSubmit={(event) => { event.preventDefault(); saveIntroduction(); }}>
        <label className="about-editor-label">자기소개<TextAreaField className="about-editor" rows={12} value={draft} onChange={(event) => setDraft(event.target.value)} disabled={isPending} /></label>
        <div className="about-edit-actions">
          <DefButton type="button" className="about-cancel" btnColor="black" onClickEvt={cancelEditing} disabled={isPending} innerItem="취소" />
          <DefButton className="about-save" type="submit" btnColor="cyan" isLoading={isPending} loadingLabel="소개 저장 중" aria-label="소개 저장" innerItem="저장" />
        </div>
      </form>
        : content.trim() ? <ProfileMarkdown doc={content} /> : <p className="about-empty">아직 작성된 소개가 없습니다.</p>}
    </div>
  );
}
