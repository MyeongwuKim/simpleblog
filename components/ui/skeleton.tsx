"use client";
import { Card } from "flowbite-react";

export function Skeleton({ className = "", rounded = "rounded-md" }) {
  return (
    <div className={`animate-pulse bg-background4 ${rounded} ${className}`} />
  );
}

/** 글 목록을 조회하는 동안 표지와 텍스트 영역의 공간을 확보한다. */
export function PostListSkeleton() {
  return (
    <div className="post-list-item" aria-hidden="true">
      <Skeleton className="post-list-thumbnail" rounded="rounded-sm" />
      <div className="post-list-copy space-y-4">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-2/3" />
        <Skeleton className="h-3 w-20" />
      </div>
    </div>
  );
}

/** 컬렉션 목록을 불러오는 동안 실제 카드의 표지와 제목 영역을 유지한다. */
export function CollectionCardSkeleton() {
  return <div className="collection-card" aria-hidden="true"><Skeleton className="collection-cover" rounded="rounded-md" /><Skeleton className="h-5 w-3/4 mt-4" /><Skeleton className="h-3 w-1/2 mt-3" /></div>;
}
export function CardItemSkeleton() {
  return (
    <Card
      theme={{
        root: {
          base: "border-0",
          children:
            "flex h-full w-full flex-col justify-center gap-2 p-2 bg-background1",
        },
      }}
      className="w-full h-full"
      renderImage={() => (
        <div className="relative w-full h-full flex justify-center items-center">
          <Skeleton className="w-full h-[200px] rounded-none" />
        </div>
      )}
    >
      <div id="CardItemWrapper" className="flex flex-col flex-auto gap-2">
        <Skeleton className="w-2/3 h-4" />
        <div className="flex gap-2 flex-col">
          <Skeleton className="w-full h-4" />
          <Skeleton className="w-1/3 h-4" />
        </div>
      </div>
      <div className="text-text3">
        <Skeleton className="w-1/4 h-4" />
      </div>
    </Card>
  );
}

export default function PostSkeleton() {
  return (
    <div className="w-full h-full">
      {/* Post Head */}
      <div id="post-head">
        <Skeleton className="w-3/4 h-10 mb-6" rounded="rounded-md" />
        <div className="w-full flex justify-between mb-4">
          <Skeleton className="w-24 h-5" />
          <div className="flex gap-2">
            <Skeleton className="w-10 h-5" />
            <Skeleton className="w-10 h-5" />
          </div>
        </div>
        <div className="flex flex-wrap gap-2 mb-6">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="w-16 h-6" rounded="rounded-full" />
          ))}
        </div>
      </div>

      {/* Post Side (목차 자리) */}
      <div className="absolute left-full hidden xl:block ml-[3rem]">
        <div className="w-[240px] bg-background5 p-4">
          {[...Array(5)].map((_, i) => (
            <Skeleton
              key={i}
              className="w-full h-5 mb-3"
              rounded="rounded-sm"
            />
          ))}
        </div>
      </div>

      {/* Post Body */}
      <div id="post-body" className="mt-20 space-y-4">
        {[...Array(8)].map((_, i) => (
          <Skeleton
            key={i}
            className={`${i % 3 === 0 ? "w-full" : "w-5/6"} h-5`}
            rounded="rounded-sm"
          />
        ))}
      </div>

      {/* Footer */}
      <div className="w-full h-[1px] bg-text4 mt-20" />
      <div className="mt-20 flex justify-between">
        {[...Array(2)].map((_, i) => (
          <div key={i} className="w-1/3">
            <Skeleton className="w-full h-6 mb-2" />
            <Skeleton className="w-2/3 h-5" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** 임시글 목록에서 제목·요약·수정일·삭제 동작의 공간을 확보한다. */
export function DraftItemSkeleton() {
  return <div className="draft-item" aria-hidden="true">
    <div className="space-y-3"><Skeleton className="h-5 w-2/3" /><Skeleton className="h-3 w-full" /></div>
    <div className="draft-meta"><Skeleton className="h-3 w-32" /><Skeleton className="h-9 w-16" /></div>
  </div>;
}

export const TempItemSkeleton = () => {
  return (
    <div className="w-full h-full  flex flex-col py-4 gap-4 border-b border-border1">
      <Skeleton className="w-1/3 h-5"></Skeleton>
      <Skeleton className="w-2/3 h-5"></Skeleton>

      <Skeleton className="w-1/4 h-3"></Skeleton>
    </div>
  );
};

export const TagItemSkeleton = () => {
  return (
    <div className="w-full h-full  flex flex-col py-4 gap-4 border-b border-border1">
      <Skeleton className="w-1/3 h-5"></Skeleton>
      <Skeleton className="w-2/3 h-5"></Skeleton>

      <Skeleton className="w-1/4 h-3"></Skeleton>
    </div>
  );
};

/** 설정을 불러오는 동안 콘텐츠와 같은 섹션 구조를 유지한다. */
export const SettingSkeleton = () => (
  <div className="archive-settings-sections" aria-busy="true" aria-label="설정 불러오는 중">
    <section className="archive-settings-card"><Skeleton className="h-5 w-20 mb-6" /><div className="archive-profile-editor"><Skeleton className="w-28 h-28 rounded-full" /><div className="space-y-4"><Skeleton className="h-5 w-3/4" /><Skeleton className="h-4 w-full" /><Skeleton className="h-9 w-24" /></div></div></section>
    <section className="archive-settings-card"><Skeleton className="h-5 w-24 mb-6" /><div className="space-y-4">{[0, 1, 2].map((index) => <Skeleton key={index} className="h-14 w-full" />)}</div></section>
    <section className="archive-settings-card"><Skeleton className="h-5 w-24 mb-6" /><div className="flex flex-wrap gap-2">{[0,1,2,3].map((index) => <Skeleton key={index} className="h-10 w-20" />)}</div></section>
  </div>
);
