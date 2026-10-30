"use client";

import { useQuery } from "@tanstack/react-query";
import { Tag } from "@prisma/client";
import { Skeleton } from "../ui/skeleton";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { fetchTagList } from "@/app/lib/fetchers/tag";
import DropdownBox from "../ui/dropdown/dropdownBox";

/** 공개 글이 있는 태그만 필터에 표시하고 선택을 URL에 반영한다. 실제 글 조회는 홈의 목록에 맡긴다. */
export default function Postfilter() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedTag = searchParams.get("tag");
  const { isLoading, data: tagResult } = useQuery<QueryResponse<(Tag & { _count: { posts: number } })[]>>({
    queryKey: ["tag"],
    queryFn: fetchTagList,
  });
  // 글이 하나도 없는 블로그에서도 전체 필터는 유지한다. 0개 태그는 설정의 태그 관리에서만 표시한다.
  const visibleTags = tagResult?.data.filter((tag) => tag.body === "전체" || tag._count.posts > 0) ?? [];

  /** 선택한 태그의 목록으로 이동한다. 전체 선택 시 기존과 같이 기간을 포함한 필터를 초기화한다. */
  const changeTagFilter = (body: string) => {
    router.push(body === "전체" ? "/" : `/?tag=${encodeURIComponent(body)}`);
  };

  return (
    <div className="archive-filters">
      <div className="archive-tags" aria-label="태그 필터">
        {isLoading ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-5 w-20" />)
          : visibleTags.map((tag) => (
            <button key={tag.body} type="button"
              aria-pressed={tag.body === selectedTag || (!selectedTag && tag.body === "전체")}
              onClick={() => changeTagFilter(tag.body)}>
              <span>{tag.body === "전체" ? "전체 글" : tag.body}</span>
              <span className="tag-count">{tag._count.posts}</span>
            </button>
          ))}
      </div>
    </div>
  );
}

/** 목록 상단에서 기간을 선택한다. 선택된 태그는 유지하고 datetype만 갱신한다. */
export function PostPeriodFilter() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const dateType = searchParams.get("datetype") ?? "all";

  /** 전체 기간이면 datetype을 제거하고, 나머지는 week·month·year 조건을 URL에 반영한다. */
  const changeDateType = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value === "all") params.delete("datetype");
    else params.set("datetype", value);
    router.replace(params.size ? `${pathname}?${params}` : pathname, { scroll: false });
  };

  return (
    <div className="archive-period" role="group" aria-label="작성 기간">
      <DropdownBox value={dateType} clickEvt={changeDateType} items={[
        { content: "전체 기간", value: "all" },
        { content: "일주일", value: "week" },
        { content: "한 달", value: "month" },
        { content: "일 년", value: "year" },
      ]} />
    </div>
  );
}
