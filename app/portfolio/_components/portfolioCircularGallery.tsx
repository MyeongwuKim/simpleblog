"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import PortfolioPreviewImages from "./portfolioPreviewImages";
import { FiArrowLeft, FiArrowRight, FiArrowUpRight, FiMove } from "react-icons/fi";
import { getProjectPreviewImages, type PortfolioGalleryEntry } from "../projects";

const CircularGallery = dynamic(() => import("@/components/ui/vendor/react-bits/CircularGallery"), {
  ssr: false,
  loading: () => <div className="studio-gallery-loading" role="status">전시 화면 준비 중...</div>,
});

interface GalleryProps {
  entries: PortfolioGalleryEntry[];
  onOpen: (entry: PortfolioGalleryEntry) => void;
}

/** 원형 갤러리, 이동 버튼, 전시 목록이 같은 선택 인덱스를 공유한다. WebGL 미지원에서는 일반 이미지 프리뷰로 대체하며 모션 줄이기 설정은 표지만 표시한다. */
export default function PortfolioCircularGallery({ entries, onOpen }: GalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [navigateTo, setNavigateTo] = useState<{ index: number; revision: number }>();
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [fallbackHover, setFallbackHover] = useState(false);
  const items = useMemo(() => entries.map(({ image, text, alt, project }) => ({
    image, text, alt, previewImages: [...new Set([image, ...getProjectPreviewImages(project, true)])],
  })), [entries]);
  const entry = entries[activeIndex] ?? entries[0];
  const fallback = webglUnavailable || reduceMotion || entries.length === 1;

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  if (!entry) return null;

  /** 전시 목록과 화살표 조작에서 선택 인덱스를 변경하고 갤러리 이동을 요청한다. */
  function selectEntry(index: number) {
    setActiveIndex(index);
    setNavigateTo((previous) => ({ index, revision: (previous?.revision ?? 0) + 1 }));
  }

  function move(offset: number) {
    selectEntry((activeIndex + offset + entries.length) % entries.length);
  }

  return <div className="archive-exhibition">
  <section className="studio-gallery-stage" aria-label="포트폴리오 전시">
    <div className="studio-gallery-caption">
      <div className="studio-gallery-context"><span aria-hidden="true" />{entry.project.name}</div>
      <span>{fallback ? "화살표로 둘러보기" : <><FiMove aria-hidden="true" /> 좌우로 드래그 · 호버로 미리보기</>}</span>
    </div>
    <div className="studio-gallery-canvas-wrap">
      {fallback ? (
        <div className="studio-gallery-fallback">
          <button type="button" aria-label={`${entry.text} 상세 보기`} onPointerEnter={(event) => { if (event.pointerType === "mouse" || event.pointerType === "pen") setFallbackHover(true); }} onPointerLeave={() => setFallbackHover(false)} onFocus={(event) => { if (event.currentTarget.matches(":focus-visible")) setFallbackHover(true); }} onBlur={() => setFallbackHover(false)} onClick={() => { setFallbackHover(false); onOpen(entry); }}>
            <PortfolioPreviewImages key={entry.image} images={[...new Set([entry.image, ...getProjectPreviewImages(entry.project, true)])]} alt={entry.alt} active={fallbackHover && !reduceMotion} />
          </button>
        </div>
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
    </div>
    <div className="studio-gallery-toolbar">
      <div className="studio-gallery-navigation">
        <button type="button" aria-label="이전 전시 화면" onClick={() => move(-1)} disabled={entries.length < 2}><FiArrowLeft aria-hidden="true" /></button>
        <button type="button" aria-label="다음 전시 화면" onClick={() => move(1)} disabled={entries.length < 2}><FiArrowRight aria-hidden="true" /></button>
      </div>
      <div className="studio-gallery-current" aria-live="polite"><strong>{entry.text}</strong><span>{String(activeIndex + 1).padStart(2, "0")} / {String(entries.length).padStart(2, "0")}</span></div>
      <button className="studio-gallery-open" type="button" onClick={() => onOpen(entry)}>상세 보기 <FiArrowUpRight aria-hidden="true" /></button>
    </div>
  </section>
  <div className="archive-exhibit-index" role="group" aria-label="전시 화면 선택">
    {entries.map((item, index) => <button key={`${item.project.id}-${item.frameIndex}`} type="button" aria-pressed={index === activeIndex}
      onClick={() => selectEntry(index)} className="archive-exhibit-thumb">
      <div className="archive-exhibit-image"><Image src={item.project.media.frames[item.frameIndex]?.src ?? item.image} alt="" width={160} height={100} unoptimized /></div>
      <span className="archive-exhibit-thumb-copy"><strong>{item.text}</strong><small>{item.project.name}</small></span>
      <FiArrowUpRight aria-hidden="true" />
    </button>)}
  </div>
  </div>;
}
