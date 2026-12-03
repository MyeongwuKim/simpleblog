"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { PortfolioProject } from "../projects";
import ProjectCard from "./projectCard";

const ROW_UNIT = 8;

/** Masonry 방식으로 실제 카드 높이를 8px 단위의 그리드 행으로 변환한다. 카드 하단 여백도 측정 높이에 포함되며, 크기가 바뀌면 행 수를 다시 계산한다. */
export default function PortfolioMasonryGallery({ projects, onOpen }: {
  projects: PortfolioProject[];
  onOpen: (project: PortfolioProject) => void;
}) {
  const gridRef = useRef<HTMLDivElement>(null);
  const [spans, setSpans] = useState<Record<string, number>>({});
  const reducedMotion = useReducedMotion();
  const packed = projects.every((project) => spans[project.id]);

  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid || typeof ResizeObserver === "undefined") return;
    const items = Array.from(grid.children) as HTMLElement[];
    // 이미지 로딩 및 화면 폭 변경으로 카드의 실제 높이가 달라져도 다음 카드와 겹치지 않게 한다.
    function measure() {
      const next: Record<string, number> = {};
      for (const item of items) {
        const id = item.dataset.projectId;
        if (id && item.offsetHeight > 0) next[id] = Math.ceil(item.offsetHeight / ROW_UNIT);
      }
      setSpans((previous) => Object.keys(previous).length === Object.keys(next).length &&
        Object.keys(next).every((id) => previous[id] === next[id]) ? previous : next);
    }
    measure();
    const observer = new ResizeObserver(measure);
    items.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, [projects]);

  return <div ref={gridRef} className="portfolio-gallery" data-packed={packed} data-count={projects.length}>
    {projects.map((project, index) => (
      <motion.div key={project.id} className="portfolio-masonry-item" data-project-id={project.id}
        style={packed ? { gridRowEnd: `span ${spans[project.id]}` } : undefined}
        layout={reducedMotion ? false : "position"}
        initial={reducedMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ opacity: { duration: .28, delay: Math.min(index, 5) * .045 }, y: { duration: .34, delay: Math.min(index, 5) * .045, ease: [.16, 1, .3, 1] }, layout: { duration: .32, ease: [.16, 1, .3, 1] } }}>
        <ProjectCard project={project} priority={index === 0} onOpen={() => onOpen(project)} />
      </motion.div>
    ))}
  </div>;
}
