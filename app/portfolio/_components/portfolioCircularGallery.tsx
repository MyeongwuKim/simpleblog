"use client";

import ProjectPeriod from "./projectPeriod";
import ProjectStatus from "./projectStatus";
import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import CompactPortfolioGallery from "./compactPortfolioGallery";
import PortfolioExhibitIndex from "./portfolioExhibitIndex";
import { FiArrowLeft, FiArrowRight, FiArrowUpRight, FiLoader, FiMove, FiRefreshCw } from "react-icons/fi";
import { getProjectPreviewImages, type PortfolioGalleryEntry } from "../projects";

const CircularGallery = dynamic(() => import("@/components/ui/vendor/react-bits/CircularGallery"), {
  ssr: false,
  loading: () => <div className="studio-gallery-loading" role="status">전시 화면 준비 중...</div>,
});

interface GalleryProps {
  entries: PortfolioGalleryEntry[];
  total: number;
  hasMore: boolean;
  loading: boolean;
  error: boolean;
  onLoadMore: () => void;
  onOpen: (entry: PortfolioGalleryEntry) => void;
}

/** 실제 작품만 표시하는 유한 갤러리다. 오른쪽 끝 두 작품에 가까워지면 다음 커서를 요청하고, 추가된 작품을 기존 위치 뒤에 이어 붙인다. */
export default function PortfolioCircularGallery({ entries, total, hasMore, loading, error, onLoadMore, onOpen }: GalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [navigateTo, setNavigateTo] = useState<{ index: number; revision: number }>();
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const items = useMemo(() => entries.map(({ image, text, alt, project }) => ({
    image, text, alt, previewImages: [...new Set([image, ...getProjectPreviewImages(project, true)])],
  })), [entries]);
  const entry = entries[activeIndex] ?? entries[0];
  const compact = webglUnavailable || reduceMotion || entries.length <= 3;
  const featured = entries.length <= 2;

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  // 마지막 작품에 도달하기 전에 미리 요청한다. 실패 후에는 사용자의 재시도만 허용한다.
  useEffect(() => {
    if (hasMore && !loading && !error && activeIndex >= entries.length - 2) onLoadMore();
  }, [activeIndex, entries.length, hasMore, loading, error, onLoadMore]);

  if (!entry) return null;

  /** 전시 목록과 화살표 조작에서 선택 인덱스를 변경하고 갤러리 이동을 요청한다. */
  function selectEntry(index: number) {
    setActiveIndex(index);
    setNavigateTo((previous) => ({ index, revision: (previous?.revision ?? 0) + 1 }));
  }

  function move(offset: number) {
    if (offset > 0 && activeIndex >= entries.length - 1 && hasMore) { onLoadMore(); return; }
    selectEntry(Math.max(0, Math.min(entries.length - 1, activeIndex + offset)));
  }

  return <div className="archive-exhibition">
  <section className="studio-gallery-stage" data-featured={featured} data-count={entries.length} aria-label="포트폴리오 전시">
    <div className="studio-gallery-caption">
      {!featured && <div className="studio-gallery-context"><span aria-hidden="true" />{entry.project.name}</div>}
      <span>{compact ? "호버로 미리보기" : <><FiMove aria-hidden="true" /> 좌우로 드래그 · 호버로 미리보기</>}</span>
    </div>
    <div className="studio-gallery-canvas-wrap">
      {compact ? (
        <CompactPortfolioGallery entries={entries} activeIndex={activeIndex} navigateTo={navigateTo} onActiveChange={setActiveIndex} onOpen={onOpen} />
      ) : (
        <CircularGallery
          items={items}
          bend={2.65}
          textColor="#f2f4ff"
          font="600 21px system-ui"
          borderRadius={0.035}
          itemSize={1.22}
          itemAspect={0.8}
          gap={0.2}
          wave={0.35}
          shadow={0.18}
          fadeEdges={0.075}
          scrollSpeed={1.8}
          scrollEase={0.075}
          loop={false}
          intro={false}
          openOnClick={false}
          onItemClick={(_, index) => onOpen(entries[index])}
          onActiveChange={setActiveIndex}
          navigateTo={navigateTo}
          onUnavailable={() => setWebglUnavailable(true)}
          dpr={1.5}
          aria-label="포트폴리오 원형 갤러리"
        />
      )}
      {hasMore && activeIndex >= entries.length - 1 && (loading || error) && <div className="portfolio-gallery-next-placeholder" data-error={error}>
        {loading ? <div className="portfolio-page-wait" role="status"><FiLoader aria-hidden="true" /><span>다음 프로젝트<br />불러오는 중</span></div> :
          <button type="button" onClick={onLoadMore} className="portfolio-page-wait"><FiRefreshCw aria-hidden="true" /> 다시 시도</button>}
      </div>}
    </div>
    {entries.length > 1 && <div className="studio-gallery-toolbar">
      <div className="studio-gallery-navigation">
        <button type="button" aria-label="이전 전시 화면" onClick={() => move(-1)} disabled={activeIndex <= 0}><FiArrowLeft aria-hidden="true" /></button>
        <button type="button" aria-label="다음 전시 화면" onClick={() => move(1)} disabled={activeIndex >= entries.length - 1 && (!hasMore || loading)} aria-busy={activeIndex >= entries.length - 1 && loading}><FiArrowRight aria-hidden="true" /></button>
      </div>
      <div className="studio-gallery-current" aria-live="polite"><strong>{entry.text}{!compact && <> <ProjectStatus isCompleted={entry.project.isCompleted} /></>}</strong>{!compact && <ProjectPeriod project={entry.project} />}<span>{String(activeIndex + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}</span></div>
      <button className="studio-gallery-open" type="button" onClick={() => onOpen(entry)}>상세 보기 <FiArrowUpRight aria-hidden="true" /></button>
    </div>}
  </section>
  {entries.length > 3 && <PortfolioExhibitIndex entries={entries} activeIndex={activeIndex} onSelect={selectEntry} hasMore={hasMore} loading={loading} onLoadMore={onLoadMore} />}
  </div>;
}
