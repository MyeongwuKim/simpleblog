"use client";

import { useEffect, useState } from "react";

/** 문서 상단부터 본문 끝이 화면에 도달할 때까지의 스크롤 비율을 계산한다. 이미지 로딩에 따른 본문 높이 변화도 반영한다. */
export default function ReadingProgress({ postId }: { postId: string }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const body = document.getElementById("post-body");
    if (!body) return;
    let frame = 0;
    const update = () => {
      const rect = body.getBoundingClientRect();
      const end = window.scrollY + rect.bottom - window.innerHeight;
      const fraction = end > 0 ? window.scrollY / end : rect.height > 0 ? 1 : 0;
      setProgress(Math.round(Math.min(1, Math.max(0, fraction)) * 100));
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    observer?.observe(body);
    const reader = body.closest(".archive-reader-grid");
    if (reader) observer?.observe(reader);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      observer?.disconnect();
    };
  }, [postId]);

  return <div className="archive-reading-progress" role="progressbar" aria-label="읽기 진행률" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
    <span style={{ transform: `scaleX(${progress / 100})` }} />
  </div>;
}
