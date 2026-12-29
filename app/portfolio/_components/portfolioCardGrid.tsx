"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { PortfolioProject } from "../projects";
import ProjectCard from "./projectCard";

/** 같은 행의 카드 높이는 CSS Grid가 맞추고, 목록 순서와 상세 열기 동작은 그대로 유지한다. */
export default function PortfolioCardGrid({ projects, onOpen }: {
  projects: PortfolioProject[];
  onOpen: (project: PortfolioProject) => void;
}) {
  const reducedMotion = useReducedMotion();
  return <div className="portfolio-gallery" data-count={projects.length}>
    {projects.map((project, index) => (
      <motion.div key={project.id} className="portfolio-grid-item"
        layout={reducedMotion ? false : "position"}
        initial={reducedMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ opacity: { duration: .28, delay: Math.min(index, 5) * .045 }, y: { duration: .34, delay: Math.min(index, 5) * .045, ease: [.16, 1, .3, 1] }, layout: { duration: .32, ease: [.16, 1, .3, 1] } }}>
        <ProjectCard project={project} priority={index === 0} onOpen={() => onOpen(project)} />
      </motion.div>
    ))}
  </div>;
}
