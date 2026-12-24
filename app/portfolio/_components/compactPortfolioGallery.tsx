"use client";

import ProjectPeriod from "./projectPeriod";
import ProjectStatus from "./projectStatus";
import { useEffect, useId, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { FiArrowUpRight } from "react-icons/fi";
import { getProjectPreviewImages, type PortfolioGalleryEntry } from "../projects";
import PortfolioPreviewImages from "./portfolioPreviewImages";

interface CompactGalleryProps {
  entries: PortfolioGalleryEntry[];
  activeIndex: number;
  navigateTo?: { index: number; revision: number };
  onActiveChange: (index: number) => void;
  onOpen: (entry: PortfolioGalleryEntry) => void;
}

/** 한두 프로젝트는 큰 미리보기와 소개를 함께 전시한다. 그 외에는 표지 카드만 배치하며 좁은 화면에서 스크롤 위치로 선택을 동기화한다. */
export default function CompactPortfolioGallery({ entries, activeIndex, navigateTo, onActiveChange, onOpen }: CompactGalleryProps) {
  const statusId = useId();
  const trackRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const scrollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const reducedMotion = useReducedMotion();
  const featured = entries.length <= 2;

  useEffect(() => {
    const track = trackRef.current;
    const card = navigateTo && cardRefs.current[navigateTo.index];
    if (!track || !card || track.scrollWidth <= track.clientWidth) return;
    const left = track.scrollLeft + card.getBoundingClientRect().left - track.getBoundingClientRect().left - (track.clientWidth - card.offsetWidth) / 2;
    track.scrollTo({ left, behavior: reducedMotion ? "instant" : "smooth" });
  }, [navigateTo, reducedMotion]);

  useEffect(() => () => { if (scrollTimer.current) clearTimeout(scrollTimer.current); }, []);

  function syncScroll() {
    if (scrollTimer.current) clearTimeout(scrollTimer.current);
    scrollTimer.current = setTimeout(() => {
      const track = trackRef.current;
      if (!track || track.scrollWidth <= track.clientWidth + 1) return;
      const center = track.getBoundingClientRect().left + track.clientWidth / 2;
      let nearest = activeIndex;
      let distance = Infinity;
      cardRefs.current.forEach((card, index) => {
        if (!card) return;
        const rect = card.getBoundingClientRect();
        const next = Math.abs((rect.left + rect.right) / 2 - center);
        if (next < distance) { distance = next; nearest = index; }
      });
      onActiveChange(nearest);
    }, 120);
  }

  return <div ref={trackRef} className="studio-compact-gallery" data-count={entries.length} onScroll={syncScroll} aria-label="포트폴리오 카드">
    {entries.map((entry, index) => (
      <button key={entry.project.id} ref={(node) => { cardRefs.current[index] = node; }}
        type="button" className="studio-compact-card" data-active={activeIndex === index}
        aria-label={`${entry.text} 상세 보기`} aria-describedby={`${statusId}-${index}`} aria-haspopup="dialog"
        onPointerEnter={(event) => { if (event.pointerType === "mouse" || event.pointerType === "pen") setPreviewId(entry.project.id); }}
        onPointerLeave={() => setPreviewId(null)}
        onFocus={(event) => { if (event.currentTarget.matches(":focus-visible")) { onActiveChange(index); setPreviewId(entry.project.id); } }}
        onBlur={() => setPreviewId(null)}
        onClick={() => { setPreviewId(null); onActiveChange(index); onOpen(entry); }}>
        <div className="studio-compact-card-image"><PortfolioPreviewImages images={getProjectPreviewImages(entry.project, !featured)} alt={entry.alt} active={previewId === entry.project.id} /></div>
        {featured ? <span className="studio-compact-card-info">
          <span className="studio-compact-card-title">{entry.text} <ProjectStatus id={`${statusId}-${index}`} isCompleted={entry.project.isCompleted} /></span>
          <ProjectPeriod project={entry.project} />
          <span className="studio-compact-card-description">{entry.project.description}</span>
          <span className="studio-compact-card-meta">
            <span>{[entry.project.kind === "web" ? "웹 프로젝트" : "모바일 프로젝트", ...entry.project.stack.slice(0, 3)].join(" · ")}</span>
            <span className="studio-compact-card-link">상세 보기 <FiArrowUpRight aria-hidden="true" /></span>
          </span>
        </span> : <><span className="studio-compact-card-title">{entry.text} <ProjectStatus id={`${statusId}-${index}`} isCompleted={entry.project.isCompleted} /></span><ProjectPeriod project={entry.project} /></>}
      </button>
    ))}
  </div>;
}
