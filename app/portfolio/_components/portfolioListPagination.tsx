"use client";

import { useEffect } from "react";
import { useInView } from "react-intersection-observer";
import { FiLoader, FiRefreshCw } from "react-icons/fi";

/** 목록 하단에 가까워지면 다음 페이지를 요청한다. 네트워크 실패 때 기존 카드는 유지하고 다시 시도할 수 있다. */
export default function PortfolioListPagination({ hasMore, loading, error, onLoadMore }: {
  hasMore: boolean; loading: boolean; error: boolean; onLoadMore: () => void;
}) {
  const { ref, inView } = useInView({ rootMargin: "200px", fallbackInView: false });
  useEffect(() => { if (inView && hasMore && !loading && !error) onLoadMore(); }, [inView, hasMore, loading, error, onLoadMore]);
  if (!hasMore) return null;
  return <div ref={ref} className="portfolio-list-pagination">
    {loading ? <div className="portfolio-page-wait" role="status"><FiLoader aria-hidden="true" /> 다음 프로젝트 불러오는 중</div> :
      <button type="button" className="archive-settings-secondary" onClick={onLoadMore}>{error && <FiRefreshCw aria-hidden="true" />}{error ? "다시 시도" : "프로젝트 더 보기"}</button>}
  </div>;
}
