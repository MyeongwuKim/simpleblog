"use client";
import ArchiveEmptyState from "@/components/ui/empty/archiveEmptyState";
import { feedback } from "@/app/lib/feedback";
import { requestMutation } from "@/app/lib/fetchers/mutation";
import {
  collectionDetailQuery,
  collectionPostsQuery,
} from "@/app/lib/queries/collections";
import DefButton from "@/components/ui/buttons/defButton";
import InputField from "@/components/ui/input/inputField";
import CollectionDetailItem from "@/components/ui/items/collectionDetailItem";
import { Collection } from "@prisma/client";
import {
  InfiniteData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";

import {
  SortableContext,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { useUI } from "@/components/providers/uiProvider";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { FiArrowRight, FiLayers } from "react-icons/fi";
import { Skeleton } from "@/components/ui/skeleton";

interface CollectionBodyProps {
  collectionId: string;
}
type MutatePayloadType = {
  title?: string;
  items?: {
    postId: string;
    order: number;
  }[];
};
/** 컬렉션의 제목과 순서대로 등록된 글을 보여주고, 작성자는 기존 편집 기능으로 제목과 순서를 변경할 수 있다. */
export default function CollectionsBody({ collectionId }: CollectionBodyProps) {
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const route = useRouter();
  const { openToast, openModal } = useUI();
  const detailQuery = collectionDetailQuery(collectionId);

  const {
    data: collectionData,
    isLoading,
    isError,
    refetch,
  } = useQuery(detailQuery);

  const { mutate: updateMutate } = useMutation<
    QueryResponse<Collection>,
    Error,
    MutatePayloadType
  >({
    mutationFn: async (payload) => {
      return requestMutation(`/api/collections/${collectionId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
    },
    onSuccess: (res) => {
      setIsModify(false);
      openToast(false, res.message ?? feedback.collectionUpdated);
      void queryClient.invalidateQueries({
        queryKey: collectionPostsQuery(collectionId).queryKey,
        exact: true,
      });

      const updated = res.data;

      function reorderCollectionItems<T extends { id: string }>(
        items: T[],
        orders: { postId: string; order: number }[]
      ): T[] {
        const orderMap = new Map(orders.map((o) => [o.postId, o.order]));

        return [...items].sort((a, b) => {
          const aOrder = orderMap.get(a.id);
          const bOrder = orderMap.get(b.id);

          if (aOrder == null && bOrder == null) return 0;
          if (aOrder == null) return 1;
          if (bOrder == null) return -1;

          return aOrder - bOrder;
        });
      }

      queryClient.setQueryData(detailQuery.queryKey, (old) => {
        if (!old?.data?.items) return old;

        return {
          ...old,
          data: {
            ...old.data,
            items: reorderCollectionItems(
              old.data.items,
              updated.items // ← 서버에서 온 order 정보
            ),
          },
        };
      });

      queryClient.setQueryData<InfiniteData<InfiniteResponse<Collection>>>(
        ["collections"],
        (old) => {
          if (!old) return old;

          let movedItem: Collection | null = null;

          // 1️⃣ 모든 페이지에서 제거 + 원본 객체 보존
          const cleanedPages = old.pages.map((page) => {
            const remaining = page.data.filter((col) => {
              if (col.id === updated.id) {
                movedItem = {
                  ...col, // ✅ 기존 shape 유지 (posts 포함)
                  title: updated.title,
                  thumbnail: updated.thumbnail,
                  updatedAt: updated.updatedAt,
                };
                return false;
              }
              return true;
            });

            return {
              ...page,
              data: remaining,
            };
          });

          // ❗ 혹시 리스트에 없던 경우 (안전장치)
          if (!movedItem) {
            return old;
          }

          // 2️⃣ 첫 페이지 맨 앞에 prepend
          const firstPage = cleanedPages[0];

          const newFirstPage = {
            ...firstPage,
            data: [movedItem, ...firstPage.data],
          };

          return {
            ...old,
            pages: [newFirstPage, ...cleanedPages.slice(1)],
          };
        }
      );
      // 순서를 바꾸면 폴더의 첫 세 글도 달라지므로 목록의 미리보기를 다시 조회한다.
      void queryClient.invalidateQueries({ queryKey: ["collections"], exact: true });
    },
    onError: (error) => openToast(true, error.message),
  });

  const { mutate: deleteMutate } = useMutation<{ ok: boolean; message?: string }, Error>({
    mutationFn: async () => {
      return requestMutation(`/api/collections/${collectionId}`, {
        method: "DELETE",
      });
    },
    onSuccess: (res) => {
      queryClient.setQueryData<InfiniteData<InfiniteResponse<Collection>>>(
        ["collections"],
        (old) => {
          if (!old) return old;

          return {
            ...old,
            pages: old.pages.map((page) => ({
              ...page,
              data: page.data.filter((col) => col.id !== collectionId),
            })),
          };
        }
      );
      openToast(false, res.message ?? feedback.collectionDeleted);
      route.replace("/collections");
    },
    onError: (error) => openToast(true, error.message),
  });

  const [originTitle, setOriginTitle] = useState("");
  const [originItems, setOriginItems] = useState<CollectionItemType[]>([]);

  const [isModify, setIsModify] = useState<boolean>(false);
  const [collectionTitle, setCollectionTitle] = useState<string>(
    collectionData?.data.title ?? ""
  );
  const [items, setItems] = useState<CollectionItemType[]>(collectionData?.data.items ?? []);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (collectionData?.data.items) {
      setItems(collectionData.data.items);
    }
    if (collectionData?.data) {
      setOriginTitle(collectionData.data.title);
      setOriginItems(collectionData.data.items);
      setItems(collectionData.data.items);
      setCollectionTitle(collectionData.data.title);
    }
  }, [collectionData]);

  useEffect(() => {
    if (isModify) inputRef.current?.focus();
  }, [isModify]);
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    })
  );
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    setItems((prev) => {
      const oldIndex = prev.findIndex((i) => i.id === active.id);
      const newIndex = prev.findIndex((i) => i.id === over.id);
      return arrayMove(prev, oldIndex, newIndex);
    });
  };
  const isTitleChanged = originTitle !== collectionTitle;
  const isOrderChanged = useMemo(() => {
    if (originItems.length !== items.length) return true;

    return originItems.some((item, idx) => item.id !== items[idx]?.id);
  }, [originItems, items]);

  const hasChanges = isTitleChanged || isOrderChanged;
  const handleApply = () => {
    if (!hasChanges) {
      setIsModify(false);
      return;
    }

    const payload: MutatePayloadType = {};

    if (isTitleChanged) {
      payload.title = collectionTitle;
    }

    if (isOrderChanged) {
      payload.items = items.map((item, idx) => ({
        postId: item.id,
        order: idx,
      }));
    }

    updateMutate(payload);
  };

  const deleteCollection = async () => {
    const result = await openModal("CONFIRM", {
      title: "컬렉션 삭제",
      msg: "컬렉션을 지우시겠습니까?",
      btnMsg: ["취소", "확인"],
    });
    if (result) deleteMutate();
  };

  if (isLoading) return <div aria-busy="true" aria-label="컬렉션 불러오는 중"><Skeleton className="h-40 w-full" /><Skeleton className="h-24 w-full mt-4" /></div>;
  if (isError && !collectionData) return <div className="archive-detail-empty" role="alert">컬렉션을 불러오지 못했습니다. <button type="button" onClick={() => void refetch()}>다시 시도</button></div>;

  return (
    <div className="archive-collection-content">
      <header className="archive-collection-intro">
        <div className="archive-collection-title-block">
          <div className="archive-collection-meta"><FiLayers aria-hidden="true" /> {items.length}개의 글</div>
          {isModify ? <InputField
        ref={inputRef}
        size="lg"
        type="text"
        readOnly={!isModify}
        onChange={(e) => setCollectionTitle(e.target.value)}
        value={collectionTitle}
        className="w-full h-20"
        aria-label="컬렉션 제목"
      /> : <h1 className="collection-detail-title">{collectionTitle}</h1>}
        </div>
        {!isModify && items.length > 0 && <Link className="archive-start-reading" href={`/post/${items[0].slug}`}>첫 글 읽기 <FiArrowRight aria-hidden="true" /></Link>}
      </header>
      <div className="archive-collection-list-header">
        <h2>읽기 순서</h2>
        {session && <div className="archive-collection-actions">
        {session &&
          (isModify ? (
            <DefButton
              type="submit"
              className="text-button1 w-[80px] h-[40px]"
              btnColor="cyan"
              innerItem="적용"
              onClickEvt={handleApply}
            />
          ) : (
            <div className="flex gap-2">
              <button type="button"
                className="archive-collection-action"
                onClick={() => setIsModify(true)}
              >
                수정
              </button>
              <button type="button" className="archive-collection-action" onClick={deleteCollection}>
                삭제
              </button>
            </div>
          ))}
        </div>}
      </div>
      <div className="archive-series-records" data-editing={isModify}>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={items.map((i) => i.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="archive-collection-record-list">
              {items.map((item, i) => (
                <CollectionDetailItem
                  key={item.id}
                  id={item.id} //
                  isModify={isModify}
                  order={i}
                  detailData={item}
                />
              ))}
              {items.length === 0 && <ArchiveEmptyState kind="post" title="아직 등록된 게시글이 없습니다." description="컬렉션에 추가된 글이 이곳에 표시됩니다." />}
            </div>
          </SortableContext>
        </DndContext>
      </div>
    </div>
  );
}
