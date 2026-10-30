"use client";

import { useState } from "react";
import { useProfileMutate } from "./query";
import { useUI } from "@/components/providers/uiProvider";

/** 소개 편집 중인 원문만 보관한다. 저장된 소개는 profile 쿼리에서 읽고 저장·캐시 갱신은 기존 mutation에 맡긴다. */
export function useProfileIntroduction(content: string) {
  /** 편집을 시작할 때 서버의 최신 소개로 채우는 임시 원문. 취소하면 저장하지 않는다. */
  const [draft, setDraft] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const { openToast } = useUI();
  const { mutate, isPending, error, reset } = useProfileMutate({
    onSuccessCallback: () => { setIsEditing(false); openToast(false, "소개를 저장했습니다.", 2); },
  });

  /** 현재 저장된 소개를 임시 원문으로 복사하고 편집 화면을 연다. */
  const startEditing = () => { reset(); setDraft(content); setIsEditing(true); };
  /** 저장 요청 중에는 무시하고, 그 외에는 임시 수정을 적용하지 않은 채 읽기 화면으로 돌아간다. */
  const cancelEditing = () => { if (!isPending) { reset(); setIsEditing(false); } };
  /** 중복 요청을 막고 소개 원문 저장을 요청한다. 성공한 경우에만 읽기 화면으로 전환한다. */
  const saveIntroduction = () => { if (!isPending) mutate({ form: "content", content: draft }); };

  return { draft, setDraft, isEditing, isPending, saveError: error?.message, startEditing, cancelEditing, saveIntroduction };
}
