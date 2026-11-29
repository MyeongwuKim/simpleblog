"use client";
import { useCallback } from "react";
import TagItem from "../items/tagItem";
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

export default function TagForm() {
  const queryClient = useQueryClient();
  const { openModal, openToast } = useUI();
  const { isLoading, data: tagResult } = useQuery({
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
      const result = await (
        await fetch(`/api/tag?id=${id}`, {
          method: "DELETE",
        })
      ).json();
      if (!result.ok) throw new Error(result.error);
      return result;
    },
    onSuccess: (result) => {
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

  return (
    <div className="rounded-xl shadow  space-y-4">
      <h2 className="text-lg font-bold text-text1 mb-2">태그 관리</h2>

      <div className="flex gap-2 flex-wrap">
        {isLoading || !tagResult ? (
          Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-5 w-14" />
          ))
        ) : tags.length === 0 ? (
          <span className="text-text3"> 등록된 태그 정보가 없습니다.</span>
        ) : (
          tags.map((tag) => (
            <div key={tag.body} className="flex-none">
              <TagItem
                clickEvt={handleDelete}
                id={tag.id}
                text={`${tag.body}(${tag._count.posts})`}
              />
            </div>
          ))
        )}
      </div>
    </div>
  );
}
