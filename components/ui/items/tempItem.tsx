"use client";
import { feedback } from "@/app/lib/feedback";
import { requestMutation } from "@/app/lib/fetchers/mutation";
import { Post } from "@prisma/client";
import type { DraftPostData } from "@/app/lib/fetchers/post";
import LabelButton from "../buttons/labelButton";
import { formatRelativeTime } from "@/app/hooks/useUtil";
import Link from "next/link";
import {
  InfiniteData,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { useUI } from "@/components/providers/uiProvider";
import { useCallback } from "react";
import { FiArrowUpRight, FiFileText, FiTrash2 } from "react-icons/fi";
import "./tempItem.css";

/** 임시글의 제목·요약·최종 수정일을 표시한다. 삭제는 기존 확인창을 통과한 경우에만 요청한다. */
export default function TempItem({
  preview,
  title,
  updatedAt,
  id,
}: DraftPostData) {
  const queryClient = useQueryClient();
  const { openToast, openModal } = useUI();
  const { mutate } = useMutation<QueryResponse<Post>, Error>({
    mutationFn: async () => {
      return requestMutation(`/api/post/${id}`, {
        method: "DELETE",
      });
    },
    onSuccess: (res) => {
      queryClient.setQueryData<InfiniteData<InfiniteResponse<DraftPostData>>>(["temp"], (old) => {
        if (!old) return old;

        return {
          ...old,
          pages: old.pages.map((page) => {
            return {
              ...page,
              data: page.data.filter((post) => post.id !== id),
            };
          }),
        };
      });
      openToast(false, res.message ?? feedback.draftDeleted);
    },
    onError: (error) => openToast(true, error.message, 1),
  });
  /** 삭제 확인창에서 확인을 선택한 경우 현재 임시글 삭제를 mutation에 요청한다. */
  const deleteTempPost = useCallback(async () => {
    const result = await openModal("CONFIRM", {
      title: "임시글 삭제",
      msg: "임시글을 지우시겠습니까?",
      btnMsg: ["취소", "확인"],
    });
    if (result) mutate();
  }, [mutate, openModal]);
  return (
    <article className="draft-item">
      <Link href={`/write?id=${id}`} className="draft-content">
        <span className="draft-document-icon"><FiFileText aria-hidden="true" /></span>
        <div className="draft-copy"><h2>{title.trim() || "제목 없는 글"}</h2>
          {preview?.trim() && <p>{preview}</p>}</div>
        <span className="draft-resume">이어서 쓰기 <FiArrowUpRight aria-hidden="true" /></span>
      </Link>
      <div className="draft-meta">
        <time dateTime={new Date(updatedAt).toISOString()}>
          마지막 수정 · {formatRelativeTime(updatedAt)}
        </time>
        <LabelButton
          color="gray"
          className="draft-delete"
          innerItem={<><FiTrash2 aria-hidden="true" />삭제</>}
          onClickEvt={deleteTempPost}
        />
      </div>
    </article>
  );
}
