"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import dynamic from "next/dynamic";
import Link from "next/link";
import PortfolioAuthorLink from "./portfolioAuthorLink";
import PortfolioImageExpand from "./portfolioImageExpand";
import { motion, useReducedMotion } from "framer-motion";
import { FiArrowUpRight, FiChevronDown, FiEdit2, FiX, FiCode, FiTool } from "react-icons/fi";
import type { PortfolioProject } from "../projects";

// 실제 체험 컴포넌트는 상세 모달에서 체험 영역을 펼칠 때만 로딩한다.
const BlogPreview = dynamic(() => import("./blogPreview"), {
  loading: () => <p className="portfolio-demo-loading" role="status">체험 화면 준비 중...</p>,
});

interface ProjectDetailsDialogProps {
  project: PortfolioProject;
  onClose: () => void;
  initialFrame?: number;
  canEdit?: boolean;
}

/** 선택한 프로젝트의 캡처, 개요 및 구현 내용을 같은 페이지의 모달에서 제공한다. Escape와 배경 클릭으로 닫을 수 있다. */
export default function ProjectDetailsDialog({ project, onClose, initialFrame = 0, canEdit = false }: ProjectDetailsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const headingId = useId();
  const demoId = useId();
  const reducedMotion = useReducedMotion();
  // 처음에는 대표 썸네일을 표시하고, 캡처 목록에서 선택한 화면으로 변경한다.
  const [frameIndex, setFrameIndex] = useState(initialFrame);
  const [demoOpen, setDemoOpen] = useState(false);
  const frame = project.media.frames[frameIndex];
  const coverIndex = project.media.frames.findIndex((item) => item.src === project.media.poster);
  const distinctCover = coverIndex < 0;

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="portfolio-detail-dialog"
      aria-labelledby={headingId}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <motion.article
        className="portfolio-detail-panel"
        layoutId={reducedMotion ? undefined : `portfolio-card-${project.id}`}
        initial={reducedMotion ? false : { opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
        transition={{ duration: reducedMotion ? 0 : 0.23, layout: { duration: reducedMotion ? 0 : 0.42, ease: [0.16, 1, 0.3, 1] } }}
      >
        <header className="portfolio-detail-top">
          <span>{project.kind === "web" ? "웹 프로젝트" : "모바일 프로젝트"}</span>
          <div className="portfolio-detail-actions">
            {canEdit && <PortfolioAuthorLink href={`/portfolio/manage/${project.id}?from=detail`} eager><FiEdit2 aria-hidden="true" /> 프로젝트 수정</PortfolioAuthorLink>}
            <button ref={closeRef} className="portfolio-modal-close" type="button" aria-label="프로젝트 상세 닫기" onClick={onClose}><FiX aria-hidden="true" /></button>
          </div>
        </header>
        <div className="portfolio-detail-content">
          <div className="portfolio-detail-intro">
            <div className="portfolio-detail-gallery">
              <div className="portfolio-detail-media">
                <motion.div key={frame?.src ?? project.media.poster} initial={reducedMotion ? false : { opacity: 0.6 }} animate={{ opacity: 1 }} transition={{ duration: reducedMotion ? 0 : 0.2 }}>
                  <PortfolioImageExpand src={frame?.src ?? project.media.poster} label={`${project.name} ${frame?.label ?? "대표 화면"}`}>
                    <Image src={frame?.src ?? project.media.poster} alt={`${project.name} ${frame?.label ?? "대표 화면"} 예시`} width={960} height={600} unoptimized />
                  </PortfolioImageExpand>
                </motion.div>
              </div>
              {project.media.frames.length + (distinctCover ? 1 : 0) > 1 && <div className="portfolio-detail-frame-controls" aria-label="프로젝트 화면 미리보기">
                {distinctCover && <button type="button" aria-pressed={frameIndex < 0} onClick={() => setFrameIndex(-1)}><Image src={project.media.poster} alt="" width={128} height={80} unoptimized /><span>대표 화면</span></button>}
                {project.media.frames.map((item, index) => (
                  <button key={`${index}-${item.src}`} type="button" aria-pressed={index === frameIndex || (frameIndex < 0 && index === coverIndex)} onClick={() => setFrameIndex(index)}>
                    <Image src={item.src} alt="" width={128} height={80} unoptimized />
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>}
              <p className="portfolio-media-note">{project.id === "simpleblog" ? "기능 체험 화면을 캡처한 예시입니다." : "프로젝트 화면"}</p>
            </div>
            <div className="portfolio-detail-summary">
              <h2 id={headingId}>{project.name}</h2>
              <p>{project.description}</p>
              {project.stack.length > 0 && <><h3>기술 스택</h3>
                <ul className="portfolio-detail-stack" aria-label="기술 스택">{project.stack.map((technology) => <li key={technology}>{technology}</li>)}</ul></>}
              {project.href && <Link className="portfolio-detail-visit" href={project.href}>서비스 보기 <FiArrowUpRight aria-hidden="true" /></Link>}
              {project.id === "simpleblog" && <Link className="portfolio-detail-related" href="/collections">관련 개발 기록 <FiArrowUpRight aria-hidden="true" /></Link>}
            </div>
          </div>
          {project.highlights.length > 0 && <section className="portfolio-case-study" aria-labelledby={`${headingId}-features`}>
            <h3 id={`${headingId}-features`}>주요 기능 및 문제 해결</h3>
            <dl>{project.highlights.map((item, index) => {
              const problem = item.type === "problem";
              return <div key={index}>
                <dt><span className="portfolio-highlight-badge" data-type={problem ? "problem" : "feature"}>{problem ? <FiTool aria-hidden="true" /> : <FiCode aria-hidden="true" />}{problem ? "문제 해결" : "기능 구현"}</span><span>{item.title}</span></dt>
                <dd>{problem && <strong>문제</strong>}{item.description}</dd>
                {problem && item.solution && <dd><strong>원인 및 해결</strong>{item.solution}</dd>}
                {problem && item.result && <dd><strong>결과</strong>{item.result}</dd>}
              </div>;
            })}</dl>
          </section>}
          {project.id === "simpleblog" && <section className="portfolio-modal-demo">
            <button className="portfolio-demo-toggle" type="button" aria-expanded={demoOpen} aria-controls={demoId} onClick={() => setDemoOpen(!demoOpen)}>
              <span><strong>기능 직접 체험해 보기</strong><small>실제 글에는 영향을 주지 않는 조작 가능한 데모</small></span>
              <motion.span animate={{ rotate: demoOpen ? 180 : 0 }} transition={{ duration: reducedMotion ? 0 : 0.2 }}><FiChevronDown aria-hidden="true" /></motion.span>
            </button>
            <div id={demoId} hidden={!demoOpen}>{demoOpen && <BlogPreview />}</div>
          </section>}
        </div>
      </motion.article>
    </dialog>
  );
}
