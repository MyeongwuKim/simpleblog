"use client";

import ProjectPeriod from "./projectPeriod";
import ProjectStatus from "./projectStatus";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import dynamic from "next/dynamic";
import Link from "next/link";
import PortfolioAuthorLink from "./portfolioAuthorLink";
import PortfolioImageExpand from "./portfolioImageExpand";
import { motion, useReducedMotion } from "framer-motion";
import { FiArrowUpRight, FiChevronDown, FiEdit2, FiPause, FiPlay, FiX } from "react-icons/fi";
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
export default function ProjectDetailsDialog({ project, onClose, initialFrame = -1, canEdit = false }: ProjectDetailsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const frameControlsRef = useRef<HTMLDivElement>(null);
  const headingId = useId();
  const demoId = useId();
  const reducedMotion = useReducedMotion();
  const coverIndex = project.media.frames.findIndex((item) => item.src === project.media.poster);
  const distinctCover = coverIndex < 0;
  const frameOrder = useMemo(() => [distinctCover ? -1 : coverIndex, ...project.media.frames.map((_, index) => index).filter((index) => index !== coverIndex)], [project.media.frames, coverIndex, distinctCover]);
  // 대표 화면에서 시작하고, 직접 선택하거나 확대할 때 자동 전환을 멈춘다.
  const [frameIndex, setFrameIndex] = useState(initialFrame < 0 ? frameOrder[0] : initialFrame);
  const [autoPlay, setAutoPlay] = useState(true);
  const [loaded, setLoaded] = useState<Set<string>>(() => new Set());
  const [demoOpen, setDemoOpen] = useState(false);
  const frame = project.media.frames[frameIndex];
  const features = project.highlights.filter((item) => item.type !== "problem");
  const problems = project.highlights.filter((item) => item.type === "problem");
  const playing = autoPlay && !reducedMotion && frameOrder.length > 1;

  function markLoaded(src: string) {
    setLoaded((previous) => previous.has(src) ? previous : new Set([...previous, src]));
  }

  /** 현재 이미지 다음부터 등록 순서대로 전환하되 아직 로드되지 않은 화면은 건너뛴다. */
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setFrameIndex((current) => {
      const position = frameOrder.indexOf(current);
      for (let offset = 1; offset <= frameOrder.length; offset++) {
        const next = frameOrder[(position + offset) % frameOrder.length];
        const src = project.media.frames[next]?.src ?? project.media.poster;
        if (loaded.has(src)) return next;
      }
      return current;
    }), 2000);
    return () => window.clearInterval(timer);
  }, [playing, frameOrder, loaded, project.media.frames, project.media.poster]);

  // 모바일 썸네일 스트립에서는 현재 선택이 화면 밖으로 나갈 때만 가로로 이동한다.
  useEffect(() => {
    const strip = frameControlsRef.current;
    const selected = strip?.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    if (!strip || !selected || strip.scrollWidth <= strip.clientWidth) return;
    const viewport = strip.getBoundingClientRect();
    const item = selected.getBoundingClientRect();
    if (item.left < viewport.left || item.right > viewport.right) {
      const left = strip.scrollLeft + item.left - viewport.left - (strip.clientWidth - item.width) / 2;
      strip.scrollTo?.({ left, behavior: reducedMotion ? "instant" : "smooth" });
    }
  }, [frameIndex, reducedMotion]);

  function selectFrame(index: number) {
    setAutoPlay(false);
    setFrameIndex(index);
  }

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
          <span>{project.kind === "web" ? "웹 프로젝트" : "모바일 프로젝트"} <ProjectStatus isCompleted={project.isCompleted} /></span>
          <div className="portfolio-detail-actions">
            {canEdit && <PortfolioAuthorLink href={`/portfolio/manage/${project.id}?from=detail`} eager><FiEdit2 aria-hidden="true" /> 프로젝트 수정</PortfolioAuthorLink>}
            <button ref={closeRef} className="portfolio-modal-close" type="button" aria-label="프로젝트 상세 닫기" onClick={onClose}><FiX aria-hidden="true" /></button>
          </div>
        </header>
        <div className="portfolio-detail-content">
          <div className="portfolio-detail-intro">
            <div className="portfolio-detail-gallery">
              <div className="portfolio-detail-media" onFocusCapture={() => setAutoPlay(false)} onClickCapture={() => setAutoPlay(false)}>
                <motion.div key={frame?.src ?? project.media.poster} initial={reducedMotion ? false : { opacity: 0.6 }} animate={{ opacity: 1 }} transition={{ duration: reducedMotion ? 0 : 0.2 }}>
                  <PortfolioImageExpand src={frame?.src ?? project.media.poster} label={`${project.name} ${frame?.label ?? "대표 화면"}`}>
                    <Image src={frame?.src ?? project.media.poster} alt={`${project.name} ${frame?.label ?? "대표 화면"} 예시`} width={960} height={600} unoptimized loading="eager" onLoad={() => markLoaded(frame?.src ?? project.media.poster)} />
                  </PortfolioImageExpand>
                </motion.div>
              </div>
              <p className="portfolio-media-note">{project.id === "simpleblog" ? "기능 체험 화면을 캡처한 예시입니다." : "프로젝트 화면"}</p>
            </div>
            {frameOrder.length > 1 && <section className="portfolio-detail-frame-list" aria-label="프로젝트 화면 미리보기">
              <div className="portfolio-detail-frame-heading">
                <h3>프로젝트 화면 <small>{frameOrder.indexOf(frameIndex) + 1} / {frameOrder.length}</small></h3>
                {!reducedMotion && <button type="button" className="portfolio-detail-play" aria-label={playing ? "자동 재생 일시정지" : "자동 재생 시작"} onClick={() => setAutoPlay((previous) => !previous)}>{playing ? <FiPause aria-hidden="true" /> : <FiPlay aria-hidden="true" />} {playing ? "일시정지" : "자동 재생"}</button>}
              </div>
              <div ref={frameControlsRef} className="portfolio-detail-frame-controls">
                {frameOrder.map((index) => {
                  const item = project.media.frames[index];
                  const src = item?.src ?? project.media.poster;
                  return <button key={`${index}-${src}`} type="button" aria-pressed={index === frameIndex} onClick={() => selectFrame(index)}>
                    <Image src={src} alt="" width={128} height={80} unoptimized loading="eager" onLoad={() => markLoaded(src)} />
                    <span>{item?.label ?? "대표 화면"}</span>
                  </button>;
                })}
              </div>
            </section>}
            <div className="portfolio-detail-summary">
              <h2 id={headingId}>{project.name}</h2>
              <ProjectPeriod project={project} />
              <p>{project.description}</p>
              {project.stack.length > 0 && <><h3>기술 스택</h3>
                <ul className="portfolio-detail-stack" aria-label="기술 스택">{project.stack.map((technology) => <li key={technology}>{technology}</li>)}</ul></>}
              {project.href && <Link className="portfolio-detail-visit" href={project.href}>서비스 보기 <FiArrowUpRight aria-hidden="true" /></Link>}
              {project.id === "simpleblog" && <Link className="portfolio-detail-related" href="/collections">관련 개발 기록 <FiArrowUpRight aria-hidden="true" /></Link>}
            </div>
          </div>
          {project.githubActivity&&<section className="portfolio-case-study portfolio-github-activity" aria-labelledby={headingId+"-github"}>
            <h3 id={headingId+"-github"}>최근 개발 기록</h3>
            <p className="portfolio-github-date">GitHub 자동 갱신 · {new Date(project.githubActivity.updatedAt).toLocaleDateString("ko-KR",{timeZone:"Asia/Seoul"})}</p>
            {project.githubActivity.repository&&<ul className="portfolio-github-commits">{project.githubActivity.commits.map(commit=><li key={commit.sha}><a href={"https://github.com/"+project.githubActivity!.repository+"/commit/"+commit.sha} target="_blank" rel="noreferrer">{commit.title}</a><small>{new Date(commit.date).toLocaleDateString("ko-KR",{timeZone:"Asia/Seoul"})} · {commit.sha.slice(0,7)}</small></li>)}</ul>}
            {!project.githubActivity.repository&&<p>비공개 저장소에서 개발 기록이 갱신되었습니다.</p>}
            {project.githubActivity.repository&&<p className="portfolio-github-date">열린 이슈 {project.githubActivity.openIssues??"미확인"} · 배포 {({"success":"성공","pending":"진행 중","failure":"실패","error":"오류"} as Record<string,string>)[project.githubActivity.deployment??""]??"미확인"}</p>}
          </section>}
          {features.length > 0 && <section className="portfolio-case-study portfolio-detail-features" aria-labelledby={`${headingId}-features`}>
            <h3 id={`${headingId}-features`}>주요 기능</h3>
            <dl className="portfolio-feature-grid">{features.map((item, index) => <div key={index}><dt>{item.title}</dt><dd>{item.description}</dd></div>)}</dl>
          </section>}
          {problems.length > 0 && <section className="portfolio-case-study portfolio-detail-problems" aria-labelledby={`${headingId}-problems`}>
            <h3 id={`${headingId}-problems`}>문제 해결</h3>
            <div className="portfolio-problem-list">{problems.map((item, index) => <article className="portfolio-problem-case" key={index}>
              <h4>{item.title}</h4>
              <dl>
                <div><dt>문제</dt><dd>{item.description}</dd></div>
                {item.solution && <div><dt>원인 및 해결</dt><dd>{item.solution}</dd></div>}
                {item.result && <div><dt>결과</dt><dd>{item.result}</dd></div>}
              </dl>
            </article>)}</div>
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
