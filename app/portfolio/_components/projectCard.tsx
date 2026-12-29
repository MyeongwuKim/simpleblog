"use client";

import ProjectPeriod from "./projectPeriod";
import ProjectStatus from "./projectStatus";
import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { FiArrowUpRight } from "react-icons/fi";
import { getProjectPreviewImages, type PortfolioProject } from "../projects";
import PortfolioPreviewImages from "./portfolioPreviewImages";

interface ProjectCardProps { project: PortfolioProject; priority: boolean; onOpen: () => void; }

/** 목록 카드는 대표 이미지의 비율에 맞춰 높이를 정한다. 마우스 호버 또는 키보드 포커스 동안만 같은 영역에서 추가 이미지가 전환된다. */
export default function ProjectCard({ project, priority, onOpen }: ProjectCardProps) {
  const reducedMotion = useReducedMotion();
  const images = useMemo(() => getProjectPreviewImages(project), [project]);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  // 대표 화면 비율만 사용하므로 호버 중 다른 이미지가 보여도 카드 높이가 바뀌지 않는다.
  const [coverRatio, setCoverRatio] = useState(1.6);
  function stopPreview() { setHovered(false); setFocused(false); }

  return (
    <motion.article className="portfolio-gallery-card" layoutId={reducedMotion ? undefined : `portfolio-card-${project.id}`}
      onPointerEnter={(event) => { if (event.pointerType === "mouse" || event.pointerType === "pen") setHovered(true); }}
      onPointerLeave={() => setHovered(false)}
      transition={{ layout: { duration: reducedMotion ? 0 : .42, ease: [.16, 1, .3, 1] } }}>
      <div className="portfolio-card-media" style={{ aspectRatio: coverRatio }}><PortfolioPreviewImages images={images} alt={`${project.name} 미리보기 화면`} priority={priority} active={hovered || focused}
        onCoverLoad={(width, height) => { if (width > 0 && height > 0) setCoverRatio(Math.max(.8, Math.min(2, width / height))); }} /></div>
      <div className="portfolio-card-copy">
        <div className="portfolio-card-heading">
          <div>
            <p className="portfolio-card-kind">{project.kind === "web" ? "웹 프로젝트" : "모바일 프로젝트"} <ProjectStatus isCompleted={project.isCompleted} /></p>
            <h2>{project.name}</h2>
            <ProjectPeriod project={project} />
          </div>
          <span className="portfolio-card-arrow" aria-hidden="true"><FiArrowUpRight /></span>
        </div>
        <p className="portfolio-card-description">{project.description}</p>
        {project.stack.length > 0 && (
          <ul className="portfolio-card-technologies" aria-label="기술 스택">
            {project.stack.slice(0, 3).map((item) => <li key={item}>{item}</li>)}
          </ul>
        )}
      </div>
      <button className="portfolio-card-trigger" type="button" aria-label={`${project.name} 상세 보기`} aria-haspopup="dialog"
        onFocus={(event) => { if (event.currentTarget.matches(":focus-visible")) setFocused(true); }}
        onBlur={() => setFocused(false)} onClick={() => { stopPreview(); onOpen(); }} />
    </motion.article>
  );
}
