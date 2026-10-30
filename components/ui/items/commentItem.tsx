"use client";

import ReactMD from "@/components/write/reactMD";

import { Comment } from "@prisma/client";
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
function CommentItem({ content, createdAt, id, name, isMe }: Comment) {
  const { openModal, openToast } = useUI();
  const { data: session } = useSession();
  const queryClient = useQueryClient();

  const { mutate } = useMutation<QueryResponse<Comment>, Error, { id: string }>(
    {
      mutationFn: async (data) => {
        const result = await (
          await fetch(`/api/comments?id=${data.id}`, {
            method: "DELETE",
          })
        ).json();
        if (!result.ok) throw new Error(result.error);
        return result;
      },
      onSuccess: (res) => {
        queryClient.setQueryData<
          InfiniteData<{
            data: Comment[];
            nextCursor?: string;
          }>
        >(["comments"], (oldData) => {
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
          {isMe ? (session ? "나" : "블로그주인") : name}
          <time className="comment-date" dateTime={new Date(createdAt).toISOString()}>{formatRelativeTime(createdAt)}</time>
        </div>
        {session && <button type="button" className="comment-delete" onClick={deleteCommentItem}>삭제</button>}
      </div>
      <div className="comment-content"><ReactMD doc={content} /></div>
    </article>
  );
}

export default React.memo(CommentItem);
