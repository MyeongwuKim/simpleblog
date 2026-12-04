"use client";
import { feedback } from "@/app/lib/feedback";
import { requestMutation } from "@/app/lib/fetchers/mutation";
import { useCallback } from "react";
import { FiX } from "react-icons/fi";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchTagList, type TagListItem } from "@/app/lib/fetchers/tag";
import { Skeleton } from "../skeleton";
import { useUI } from "@/components/providers/uiProvider";
import { Post } from "@prisma/client";

interface Tag {
  id: string;
  body: string;
  count: number; // 글 개수
}

/** 등록된 태그와 공개 글 수를 표시하고, 삭제 확인 후 기존 태그 삭제 기능을 실행한다. */
export default function TagForm() {
  const queryClient = useQueryClient();
  const { openModal, openToast } = useUI();
  const { isLoading, data: tagResult, isError, refetch } = useQuery({
    queryKey: ["tag"],
    queryFn: fetchTagList,
  });
  const tags =
    tagResult?.data.filter(
      (tag): tag is TagListItem & { id: string } =>
        tag.body !== "전체" && tag.id !== undefined
    ) ?? [];

  const { mutate } = useMutation<
    QueryResponse<{ tag: Tag; post: Post[] }>,
    Error,
    { id: string }
  >({
    mutationFn: async ({ id }) => {
      return requestMutation(`/api/tag?id=${id}`, {
        method: "DELETE",
      });
    },
    onSuccess: (result) => {
      openToast(false, result.message ?? feedback.tagDeleted);
      queryClient.invalidateQueries({ queryKey: ["tag"] });
      for (const post of result.data.post) {
        queryClient.setQueryData(
          ["post", post.id],
          (old: QueryResponse<Post>) => {
            if (!old) return old;
            return {
              ...old,
              data: {
                ...old.data,
                tagIds: post.tagIds, // []로 업데이트됨
              },
            };
          }
        );
      }
    },
    onError: (error) => {
      openToast(true, error.message, 1);
    },
  });

  const handleDelete = useCallback(async (id: string) => {
    const result = await openModal("CONFIRM", {
      title: "",
      msg: "해당 태그를 삭제하시겠습니까?",
      btnMsg: ["취소", "확인"],
    });
    if (result) {
      mutate({ id });
    }
  }, [mutate, openModal]);

  return <section className="archive-settings-card" aria-labelledby="tag-settings-title">
    <header className="archive-settings-heading"><div><h2 id="tag-settings-title">태그 관리</h2><p>등록된 태그와 연결된 게시글 수입니다.</p></div><span className="archive-settings-count">{tags.length}개</span></header>
    <div className="archive-tag-list">
      {isLoading ? Array.from({ length: 5 }, (_, index) => <Skeleton key={index} className="h-10 w-20" />)
        : isError || !tagResult?.ok ? <button type="button" className="archive-settings-secondary" onClick={() => void refetch()}>태그 다시 불러오기</button>
        : tags.length === 0 ? <span className="text-text2">등록된 태그가 없습니다.</span>
        : tags.map((tag) => <div key={tag.id} className="archive-tag-chip"><span>{tag.body}</span><small>{tag._count.posts}</small><button type="button" onClick={() => handleDelete(tag.id)} aria-label={`${tag.body} 태그 삭제`}><FiX aria-hidden="true" /></button></div>)}
    </div>
  </section>;
}
