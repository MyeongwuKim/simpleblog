"use client";

import ArchiveEmptyState from "@/components/ui/empty/archiveEmptyState";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { FiGrid, FiLayers, FiPlus, FiSettings } from "react-icons/fi";
import PortfolioAuthorLink from "./portfolioAuthorLink";
import useBlogSession from "@/app/hooks/useBlogSession";
import { getPortfolioGalleryEntries, type PortfolioGalleryEntry, type PortfolioProject } from "../projects";
import type { PortfolioPageData } from "../_lib/pagination";
import usePortfolioPages from "../_lib/usePortfolioPages";
import PortfolioMasonryGallery from "./portfolioMasonryGallery";
import PortfolioListPagination from "./portfolioListPagination";
import ProjectDetailsDialog from "./projectDetailsDialog";
import PortfolioCircularGallery from "./portfolioCircularGallery";

/** SSR 첫 페이지와 이후 페이지를 두 보기 방식에서 공유한다. 상세 팝업은 이미 읽은 프로젝트 또는 서버가 별도로 조회한 공유 주소의 프로젝트를 사용한다. */
export default function ProjectShowcase({ firstPage, initialSelectedProject }: { firstPage: PortfolioPageData; initialSelectedProject?: PortfolioProject | null }) {
  const { projects, total, hasMore, loading, error, loadMore } = usePortfolioPages(firstPage);
  const { isLoggedIn: canEdit } = useBlogSession();
  const [view, setView] = useState<"gallery" | "list">("gallery");
  const reducedMotion = useReducedMotion();
  const [frameSelection, setFrameSelection] = useState<{ projectId: string; frameIndex: number } | null>(null);
  const searchParams = useSearchParams();
  const projectId = searchParams.get("project");
  const selectedProject = projects.find((project) => project.id === projectId) ?? (initialSelectedProject?.id === projectId ? initialSelectedProject : undefined);
  const openedFromGallery = useRef<string | null>(null);
  const entries = useMemo(() => getPortfolioGalleryEntries(projects), [projects]);
  useEffect(() => { if (!projectId) openedFromGallery.current = null; }, [projectId]);

  /** 갤러리에서 고른 화면을 유지하고 주소에 ID를 추가해 새로고침해도 프로젝트 상세를 다시 열 수 있게 한다. */
  function openProject(project: PortfolioProject, frameIndex: number) {
    setFrameSelection({ projectId: project.id, frameIndex });
    const url = new URL(window.location.href);
    url.searchParams.set("project", project.id);
    if (projectId !== project.id) {
      openedFromGallery.current = project.id;
      window.history.pushState(null, "", url);
    }
  }

  function closeProject() {
    // 직접 상세 주소로 들어온 경우에는 다른 사이트로 돌아가지 않고 목록 주소로 바꾼다.
    if (openedFromGallery.current === projectId && projectId) {
      openedFromGallery.current = null;
      window.history.back();
    } else {
      const url = new URL(window.location.href);
      url.searchParams.delete("project");
      window.history.replaceState(null, "", url);
    }
  }

  function openEntry(entry: PortfolioGalleryEntry) {
    openProject(entry.project, entry.frameIndex);
  }

  return (
    <LayoutGroup>
      {canEdit && <div className="portfolio-owner-actions"><PortfolioAuthorLink href="/portfolio/manage"><FiSettings aria-hidden="true" /> 관리</PortfolioAuthorLink><PortfolioAuthorLink className="archive-start-reading" href="/portfolio/manage/new" eager><FiPlus aria-hidden="true" /> 포트폴리오 등록</PortfolioAuthorLink></div>}
      {projects.length === 0 ? <ArchiveEmptyState kind="portfolio" title="아직 공개된 프로젝트가 없습니다." description="새 프로젝트가 공개되면 이곳에 표시됩니다." /> : <>
      <div className="portfolio-viewbar">
        <span>{hasMore ? `프로젝트 ${projects.length} / ${total}개` : `프로젝트 ${total}개`}</span>
        <div className="portfolio-view-switch" aria-label="포트폴리오 보기 방식">
          <button type="button" aria-pressed={view === "gallery"} onClick={() => setView("gallery")}><FiLayers aria-hidden="true" /> 갤러리</button>
          <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")}><FiGrid aria-hidden="true" /> 목록</button>
        </div>
      </div>
      {/* 기존 보기가 먼저 사라진 뒤 새 보기를 표시한다. 최초 진입과 모션 감소 설정에서는 이동 효과를 적용하지 않는다. */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={view} data-portfolio-view={view}
          initial={{ opacity: reducedMotion ? 1 : 0, y: reducedMotion ? 0 : 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: reducedMotion ? 1 : 0, y: reducedMotion ? 0 : -5, transition: { duration: reducedMotion ? 0 : .14, ease: "easeIn" } }}
          transition={{ duration: reducedMotion ? 0 : .28, ease: [.16, 1, .3, 1] }}>
          {view === "gallery" ? <PortfolioCircularGallery entries={entries} total={total} hasMore={hasMore} loading={loading} error={error} onLoadMore={loadMore} onOpen={openEntry} /> : <>
            <PortfolioMasonryGallery projects={projects} onOpen={(project) => openProject(project, -1)} />
            <PortfolioListPagination hasMore={hasMore} loading={loading} error={error} onLoadMore={loadMore} />
          </>}
        </motion.div>
      </AnimatePresence>
      </>}
      <AnimatePresence>
        {selectedProject && (
          <ProjectDetailsDialog key={selectedProject.id} project={selectedProject} canEdit={canEdit}
            initialFrame={frameSelection?.projectId === selectedProject.id ? frameSelection.frameIndex : -1} onClose={closeProject} />
        )}
      </AnimatePresence>
    </LayoutGroup>
  );
}
