"use client";
import { feedback } from "@/app/lib/feedback";
import { requestMutation } from "@/app/lib/fetchers/mutation";

import ReactMD from "@/components/write/reactMD";

import type { CommentData } from "@/app/lib/fetchers/comments";
import { formatRelativeTime } from "@/app/hooks/useUtil";
import { useUI } from "@/components/providers/uiProvider";
import React from "react";
import {
  InfiniteData,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { useSession } from "next-auth/react";

/** 이름·작성일·방명록 본문을 표시한다. 로그인한 작성자에게만 기존 확인 절차를 거치는 삭제 버튼을 표시한다. */
function CommentItem({ content, createdAt, id, name, isMe }: CommentData) {
  const { openModal, openToast } = useUI();
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const author = isMe ? (session ? "나" : "블로그주인") : name;

  const { mutate } = useMutation<QueryResponse<CommentData>, Error, { id: string }>(
    {
      mutationFn: async (data) => {
        return requestMutation(`/api/comments?id=${data.id}`, {
          method: "DELETE",
        });
      },
      onSuccess: (res) => {
        openToast(false, res.message ?? feedback.commentDeleted);
        queryClient.setQueryData<InfiniteData<InfiniteResponse<CommentData>>>(["comments"], (oldData) => {
          if (!oldData) return oldData;

          return {
            ...oldData,
            pages: oldData.pages.map((page) => ({
              ...page,
              data: page.data.filter((comment) => comment.id !== res.data.id),
            })),
          };
        });
      },
      onError: (error) => {
        openToast(true, error.message, 1);
      },
    }
  );
  const deleteCommentItem = async () => {
    const result = await openModal("CONFIRM", {
      title: "삭제",
      msg: "댓글을 삭제하시겠습니까?",
      btnMsg: ["취소", "확인"],
    });
    if (result) {
      mutate({ id });
    }
  };
  return (
    <article className="comment-item">
      <div className="comment-heading">
        <div className="comment-author">
          <span className="archive-note-avatar" aria-hidden="true">{Array.from(author.trim())[0] || "?"}</span>
          <div className="archive-note-byline"><span>{author}</span><time className="comment-date" dateTime={new Date(createdAt).toISOString()} suppressHydrationWarning>{formatRelativeTime(createdAt)}</time></div>
        </div>
        {session && <button type="button" className="comment-delete" onClick={deleteCommentItem}>삭제</button>}
      </div>
      <div className="comment-content"><ReactMD doc={content} /></div>
    </article>
  );
}

export default React.memo(CommentItem);
