import InfiniteScrollProvider from "@/components/layout/InfiniteScroll/infiniteScrollProvider";
import PageHeading from "@/components/layout/pageHeading";

/** 계정 메뉴 → 임시글에서 작성 중인 글을 확인하고 제목·요약으로 이어쓰기 화면에 진입한다. */
export default async function Temp() {
  const queryKey = ["temp"];

  return (
    <section className="listing-page" aria-labelledby="drafts-title">
      <PageHeading id="drafts-title" title="임시글" description="작성 중인 글을 이어서 작성할 수 있습니다." />
      <InfiniteScrollProvider queryKey={queryKey} type="temp" />
    </section>
  );
}
