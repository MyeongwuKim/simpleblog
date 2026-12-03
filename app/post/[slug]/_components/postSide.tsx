"use client";

import { useEffect, useId, useState } from "react";
import { FiChevronDown, FiList } from "react-icons/fi";

type Heading = { id: string; text: string; level: number };

/** 실제 렌더링한 본문의 제목 ID로 목차를 구성한다. 데스크톱은 고정된 색인, 모바일은 펼칠 수 있는 목차로 제공한다. */
export default function PostSide({ content }: { content: string }) {
  const [headings, setHeadings] = useState<Heading[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const indexId = useId();

  useEffect(() => {
    const body = document.getElementById("post-body");
    if (!body) return;
    let nodes: HTMLElement[] = [];
    let frame = 0;
    const updateActive = () => {
      const offset = 120;
      const current = nodes.filter((node) => node.getBoundingClientRect().top <= offset).at(-1);
      const bodyRect = body.getBoundingClientRect();
      const last = nodes.at(-1);
      const scrollingElement = document.scrollingElement ?? document.documentElement;
      const maxScroll = scrollingElement.scrollHeight - window.innerHeight;
      const atPageEnd = maxScroll > 0 && window.scrollY >= maxScroll - 2;
      // 마지막 제목이 상단 기준선까지 올라갈 여백이 없어도 본문 끝을 읽으면 마지막 목차를 활성화한다.
      const atArticleEnd = bodyRect.bottom <= window.innerHeight + 2 && (bodyRect.top <= offset || atPageEnd);
      setActiveId(atArticleEnd && last ? last.id : current?.id ?? null);
    };
    const refresh = () => {
      nodes = Array.from(body.querySelectorAll<HTMLElement>("h1[id],h2[id],h3[id],h4[id],h5[id],h6[id]"));
      setHeadings(nodes.map((node) => ({ id: node.id, text: node.textContent?.trim() || node.id, level: Number(node.tagName.slice(1)) })));
      updateActive();
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(updateActive);
    };
    refresh();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    const observer = typeof MutationObserver !== "undefined" ? new MutationObserver(refresh) : null;
    observer?.observe(body, { childList: true, subtree: true });
    const sizeObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    sizeObserver?.observe(body);
    const reader = body.closest(".archive-reader-grid");
    if (reader) sizeObserver?.observe(reader);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      observer?.disconnect();
      sizeObserver?.disconnect();
    };
  }, [content]);

  if (!headings.length) return null;
  const firstLevel = Math.min(...headings.map((heading) => heading.level));

  /** 해당 제목으로 이동한다. 모션 줄이기 환경에서는 애니메이션 없이 이동한다. */
  function goToHeading(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
  }

  return <aside className="archive-reader-toc">
    <nav className="archive-toc-panel" aria-label="글 목차" data-open={open}>
      <h2 className="archive-toc-desktop-title"><FiList aria-hidden="true" /> 목차</h2>
      <button type="button" className="archive-toc-toggle" aria-expanded={open} aria-controls={indexId} onClick={() => setOpen(!open)}>
        <span><FiList aria-hidden="true" /> 목차 <small>{headings.length}개</small></span><FiChevronDown aria-hidden="true" />
      </button>
      <ul id={indexId} className="archive-toc-list">
        {headings.map((heading) => <li key={heading.id} style={{ paddingInlineStart: Math.min(3, heading.level - firstLevel) * 10 }}>
          <button type="button" aria-current={activeId === heading.id ? "location" : undefined} onClick={() => goToHeading(heading.id)}>{heading.text}</button>
        </li>)}
      </ul>
    </nav>
  </aside>;
}
