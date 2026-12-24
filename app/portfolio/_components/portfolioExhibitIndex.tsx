"use client";

import ProjectStatus from "./projectStatus";
import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useReducedMotion } from "framer-motion";
import { FiChevronsLeft, FiChevronsRight } from "react-icons/fi";
import type { PortfolioGalleryEntry } from "../projects";

/** 갤러리의 실제 프로젝트를 가로로 보여준다. 스크롤 가능한 방향만 화살표로 안내하고, 선택한 카드가 화면 밖이면 목록을 가로로 이동시킨다. */
export default function PortfolioExhibitIndex({ entries, activeIndex, onSelect, hasMore, loading, onLoadMore }: {
  entries: PortfolioGalleryEntry[];
  activeIndex: number;
  onSelect: (index: number) => void;
  hasMore: boolean;
  loading: boolean;
  onLoadMore: () => void;
}) {
  const shellRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const [edges, setEdges] = useState({ overflow: false, previous: false, next: false });

  /** 현재 가로 위치와 콘텐츠 너비를 비교해 표시할 이동 버튼을 결정한다. */
  const syncEdges = useCallback(() => {
    const track = trackRef.current;
    const shell = shellRef.current;
    if (!track || !shell) return;
    const overflow = track.scrollWidth > shell.clientWidth + 2;
    const previous = track.scrollLeft > 2;
    const next = track.scrollLeft + track.clientWidth < track.scrollWidth - 2;
    setEdges((current) => current.overflow === overflow && current.previous === previous && current.next === next ? current : { overflow, previous, next });
  }, []);

  useEffect(() => {
    syncEdges();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", syncEdges);
      return () => window.removeEventListener("resize", syncEdges);
    }
    const observer = new ResizeObserver(syncEdges);
    if (shellRef.current) observer.observe(shellRef.current);
    if (trackRef.current) observer.observe(trackRef.current);
    return () => observer.disconnect();
  }, [entries.length, syncEdges]);

  useEffect(() => {
    const track = trackRef.current;
    const card = track?.children[activeIndex] as HTMLElement | undefined;
    if (!track || !card) return;
    const container = track.getBoundingClientRect();
    const target = card.getBoundingClientRect();
    const offset = target.left < container.left ? target.left - container.left - 4 : target.right > container.right ? target.right - container.right + 4 : 0;
    if (offset) track.scrollBy({ left: offset, behavior: reducedMotion ? "instant" : "smooth" });
  }, [activeIndex, reducedMotion]);

  function scroll(direction: number) {
    const track = trackRef.current;
    if (direction > 0 && !edges.next && hasMore) { onLoadMore(); return; }
    if (track) track.scrollBy({ left: direction * Math.max(220, track.clientWidth * .8), behavior: reducedMotion ? "instant" : "smooth" });
  }

  return <div ref={shellRef} className="archive-exhibit-index-shell" data-overflow={edges.overflow}>
    {edges.overflow && <button type="button" className="archive-exhibit-scroll" aria-label="이전 프로젝트 목록" disabled={!edges.previous} onClick={() => scroll(-1)}><FiChevronsLeft aria-hidden="true" /></button>}
    <div ref={trackRef} className="archive-exhibit-index" role="group" aria-label="프로젝트 선택" onScroll={syncEdges}>
      {entries.map((item, index) => <button key={item.project.id} type="button" aria-pressed={index === activeIndex}
        onClick={() => onSelect(index)} className="archive-exhibit-thumb">
        <div className="archive-exhibit-image"><Image src={item.project.media.frames[item.frameIndex]?.src ?? item.image} alt="" width={160} height={100} unoptimized /></div>
        <span className="archive-exhibit-thumb-copy"><strong>{item.text}</strong><small>{item.project.kind === "web" ? "웹 프로젝트" : "모바일 프로젝트"} <ProjectStatus isCompleted={item.project.isCompleted} /></small></span>
      </button>)}
    </div>
    {edges.overflow && <button type="button" className="archive-exhibit-scroll" aria-label="다음 프로젝트 목록" disabled={!edges.next && !hasMore} aria-busy={!edges.next && loading} onClick={() => scroll(1)}><FiChevronsRight aria-hidden="true" /></button>}
  </div>;
}
