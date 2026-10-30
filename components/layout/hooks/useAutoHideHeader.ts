"use client";

import { useEffect, useRef, useState } from "react";

/**
 * 아래로 스크롤한 거리만큼 헤더를 숨기고 위로 스크롤하면 다시 드러낸다.
 * 실제 헤더 높이 안에서만 이동하며, 맨 위와 화면 경로가 바뀔 때는 헤더를 전부 표시한다.
 */
export function useAutoHideHeader(routeKey: string) {
  /** 크기 측정과 ResizeObserver를 연결할 공통 헤더 요소. */
  const headerRef = useRef<HTMLElement>(null);
  /** 헤더가 위로 이동한 픽셀 수. 0이면 전체 표시 상태다. */
  const [hiddenPixels, setHiddenPixels] = useState(0);

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    let height = header.getBoundingClientRect().height;
    let previousY = Math.max(0, window.scrollY);
    let offset = 0;
    let frame: number | null = null;
    setHiddenPixels(0);

    // 메뉴 표시 여부나 화면 폭에 따라 헤더 높이가 바뀌어도 실제 크기 안에서만 숨긴다.
    const observer = new ResizeObserver(() => {
      height = header.getBoundingClientRect().height;
      offset = Math.min(offset, height);
      setHiddenPixels(offset);
    });
    observer.observe(header);

    const updatePosition = () => {
      const currentY = Math.max(0, window.scrollY);
      offset = currentY === 0 ? 0 : Math.min(height, Math.max(0, offset + currentY - previousY));
      previousY = currentY;
      setHiddenPixels(offset);
      frame = null;
    };
    const handleScroll = () => {
      if (frame === null) frame = window.requestAnimationFrame(updatePosition);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    // 경로 변경·언마운트 시 이전 화면의 스크롤 처리와 예약된 갱신을 해제한다.
    return () => {
      window.removeEventListener("scroll", handleScroll);
      observer.disconnect();
      if (frame !== null) window.cancelAnimationFrame(frame);
    };
  }, [routeKey]);

  return { headerRef, hiddenPixels };
}
