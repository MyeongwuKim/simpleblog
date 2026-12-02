"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, LayoutGroup } from "framer-motion";
import { FiGrid, FiLayers } from "react-icons/fi";
import { getPortfolioGalleryEntries, type PortfolioGalleryEntry, type PortfolioProject } from "../projects";
import ProjectCard from "./projectCard";
import ProjectDetailsDialog from "./projectDetailsDialog";
import PortfolioCircularGallery from "./portfolioCircularGallery";

/** 곡선 갤러리와 프로젝트 목록을 전환하며, 같은 프로젝트 상세 팝업을 연다. */
export default function ProjectShowcase({ projects }: { projects: PortfolioProject[] }) {
  const [view, setView] = useState<"gallery" | "list">("gallery");
  const [selection, setSelection] = useState<{ project: PortfolioProject; frameIndex: number } | null>(null);
  const entries = useMemo(() => getPortfolioGalleryEntries(projects), [projects]);

  function openEntry(entry: PortfolioGalleryEntry) {
    setSelection({ project: entry.project, frameIndex: entry.frameIndex });
  }

  if (projects.length === 0) return <p className="archive-detail-empty">아직 공개된 프로젝트가 없습니다.</p>;

  return (
    <LayoutGroup>
      <div className="portfolio-viewbar">
        <span>{view === "gallery" ? `전시 화면 ${entries.length}개` : `프로젝트 ${projects.length}개`}</span>
        <div className="portfolio-view-switch" aria-label="포트폴리오 보기 방식">
          <button type="button" aria-pressed={view === "gallery"} onClick={() => setView("gallery")}><FiLayers aria-hidden="true" /> 갤러리</button>
          <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")}><FiGrid aria-hidden="true" /> 목록</button>
        </div>
      </div>
      {view === "gallery" ? <PortfolioCircularGallery entries={entries} onOpen={openEntry} /> : (
        <div className="portfolio-gallery">
          {projects.map((project, index) => (
            <ProjectCard key={project.id} project={project} priority={index === 0} onOpen={() => setSelection({ project, frameIndex: -1 })} />
          ))}
        </div>
      )}
      <AnimatePresence>
        {selection && (
          <ProjectDetailsDialog key={selection.project.id} project={selection.project} initialFrame={selection.frameIndex} onClose={() => setSelection(null)} />
        )}
      </AnimatePresence>
    </LayoutGroup>
  );
}
