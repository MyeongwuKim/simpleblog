"use client";

import { useEffect, useId, useState } from "react";
import { FiChevronDown, FiList } from "react-icons/fi";

type Heading = { id: string; text: string; level: number };

/** 마지막 제목까지 도달 가능한 스크롤 여백과 실제 읽기 기준선을 계산한다. */
function getReadingGeometry(last?: HTMLElement | null) {
  const offset = window.innerWidth <= 600 ? 88 : 120;
  const scrollingElement = document.scrollingElement ?? document.documentElement;
  const maxScroll = Math.max(0, scrollingElement.scrollHeight - window.innerHeight);
  const remaining = Math.max(0, maxScroll - window.scrollY);
  // 마지막 제목을 기준선까지 올릴 수 없는 페이지에서만 끝부분의 읽기 기준선을 조금씩 내려 중간 목차도 순서대로 활성화한다.
  const extra = last && maxScroll > 0 ? Math.max(0, last.getBoundingClientRect().top - remaining - offset) : 0;
  const range = Math.max(1, Math.min(maxScroll, window.innerHeight - offset));
  const progress = remaining <= 2 ? 1 : Math.max(0, 1 - remaining / range);
  const readingLine = offset + extra * progress + (extra > 0 && remaining <= 2 ? 2 : 0);
  return { offset, maxScroll, extra, range, readingLine };
}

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
      const { readingLine } = getReadingGeometry(nodes.at(-1));
      const current = nodes.filter((node) => node.getBoundingClientRect().top <= readingLine).at(-1);
      setActiveId(current?.id ?? null);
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

  /** 스크롤과 클릭에 같은 읽기 기준선을 적용해 하단 제목들도 각각의 위치로 이동한다. */
  function goToHeading(id: string) {
    const heading = document.getElementById(id);
    if (!heading) return;
    const last = document.getElementById(headings.at(-1)?.id ?? "");
    const { offset, maxScroll, extra, range } = getReadingGeometry(last);
    const documentTop = heading.getBoundingClientRect().top + window.scrollY;
    const start = maxScroll - range;
    const startLine = start + offset;
    // 끝부분의 기준선이 보정되는 구간이라면 그 보정식을 역산해 클릭한 제목의 활성화 위치를 구한다.
    const target = extra > 0 && documentTop > startLine
      ? start + (documentTop - startLine) * range / (range + extra)
      : documentTop - offset;
    window.scrollTo({
      top: Math.max(0, Math.min(maxScroll, Math.ceil(target))),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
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
