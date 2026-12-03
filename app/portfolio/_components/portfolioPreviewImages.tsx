"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useReducedMotion } from "framer-motion";
import { FiLayers } from "react-icons/fi";

/** 호버·포커스 동안만 순환하고, 한 번 불러온 이미지들은 유지해 페이드 아웃과 재방문을 자연스럽게 처리한다. */
export default function PortfolioPreviewImages({ images, alt, active, priority = false, onCoverLoad }: { images: string[]; alt: string; active: boolean; priority?: boolean; onCoverLoad?: (width: number, height: number) => void }) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [visited, setVisited] = useState(false);
  const enabled = active && !reduce && images.length > 1;
  useEffect(() => {
    if (!enabled) { setIndex(0); return; }
    setVisited(true);
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % images.length), 1000);
    return () => window.clearInterval(timer);
  }, [enabled, images.length]);
  const shown = enabled ? index : 0;
  return <div className="portfolio-image-sequence" data-preview-index={shown}>
    <Image src={images[0]} alt={alt} width={960} height={600} priority={priority} unoptimized onLoad={(event) => onCoverLoad?.(event.currentTarget.naturalWidth, event.currentTarget.naturalHeight)} />
    {visited && images.slice(1).map((src, i) => <Image key={src} src={src} alt="" width={960} height={600} unoptimized loading="eager" className="portfolio-preview-frame" data-active={shown === i + 1} onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} />)}
    {images.length > 1 && <span className="portfolio-preview-badge"><FiLayers aria-hidden="true" /> {enabled ? `${shown + 1} / ${images.length}` : `${images.length}개 화면`}</span>}
    {enabled && <div className="portfolio-preview-progress" aria-hidden="true">{images.map((src, i) => <span key={src} data-active={i === shown} />)}</div>}
  </div>;
}
