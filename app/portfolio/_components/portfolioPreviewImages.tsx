"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useReducedMotion } from "framer-motion";
import { FiLayers } from "react-icons/fi";

/** 호버·포커스 동안만 순환하고, 로드된 이미지만 단독으로 표시해 비율이 다른 이미지가 겹치거나 빈 화면으로 전환되지 않도록 한다. */
export default function PortfolioPreviewImages({ images, alt, active, priority = false, onCoverLoad }: { images: string[]; alt: string; active: boolean; priority?: boolean; onCoverLoad?: (width: number, height: number) => void }) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [visited, setVisited] = useState(false);
  const [ready, setReady] = useState<Set<string>>(() => new Set());
  function markReady(src: string, loaded: boolean) {
    setReady((previous) => {
      if (previous.has(src) === loaded) return previous;
      const next = new Set(previous);
      if (loaded) next.add(src);
      else next.delete(src);
      return next;
    });
  }
  const enabled = active && !reduce && images.length > 1;
  useEffect(() => {
    if (!enabled) { setIndex(0); return; }
    setVisited(true);
    const timer = window.setInterval(() => setIndex((current) => {
      for (let offset = 1; offset <= images.length; offset++) {
        const next = (current + offset) % images.length;
        if (next === 0 || ready.has(images[next])) return next;
      }
      return 0;
    }), 2000);
    return () => window.clearInterval(timer);
  }, [enabled, images, ready]);
  const shown = enabled && index < images.length && (index === 0 || ready.has(images[index])) ? index : 0;
  return <div className="portfolio-image-sequence" data-preview-index={shown}>
    <Image src={images[0]} alt={alt} width={960} height={600} priority={priority} unoptimized data-active={shown === 0} onLoad={(event) => onCoverLoad?.(event.currentTarget.naturalWidth, event.currentTarget.naturalHeight)} />
    {visited && images.slice(1).map((src, i) => <Image key={src} src={src} alt="" width={960} height={600} unoptimized loading="eager" className="portfolio-preview-frame" data-active={shown === i + 1} onLoad={() => markReady(src, true)} onError={() => markReady(src, false)} />)}
    {images.length > 1 && <span className="portfolio-preview-badge"><FiLayers aria-hidden="true" /> {enabled ? `${shown + 1} / ${images.length}` : `${images.length}개 화면`}</span>}
    {enabled && <div className="portfolio-preview-progress" aria-hidden="true">{images.map((src, i) => <span key={src} data-active={i === shown} />)}</div>}
  </div>;
}
