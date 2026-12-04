"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { FiMaximize2, FiX } from "react-icons/fi";
import "./portfolioImageExpand.css";

/** 미리보기는 기존 크기로 유지하고 클릭했을 때만 원본 이미지를 모달에서 표시한다. */
export default function PortfolioImageExpand({ src, label, children, disabled }: { src: string; label: string; children: ReactNode; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className="portfolio-image-expand" aria-label={`${label} 확대 보기`} aria-haspopup="dialog" disabled={disabled} onClick={() => setOpen(true)}>
      {children}
      <span className="portfolio-image-expand-icon"><FiMaximize2 aria-hidden="true" /></span>
    </button>
    {open && createPortal(<ImageLightbox src={src} label={label} onClose={() => setOpen(false)} />, document.body)}
  </>;
}

/** 상세 모달 위에서도 독립적으로 닫히고, 이전 버튼으로 키보드 포커스를 복원한다. */
function ImageLightbox({ src, label, onClose }: { src: string; label: string; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [failed, setFailed] = useState(false);
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      if (dialog.open) dialog.close();
      // 기존 상세 모달이 스크롤을 잠근 경우 그 상태는 상세 모달이 관리한다.
      if (previousOverflow !== "hidden") document.body.style.overflow = previousOverflow;
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, []);

  return <dialog ref={dialogRef} className="portfolio-image-lightbox" aria-label={`${label} 확대 보기`}
    onCancel={(event) => { event.preventDefault(); event.stopPropagation(); onClose(); }}
    onClick={(event) => { event.stopPropagation(); if (event.target === event.currentTarget) onClose(); }}>
    <header className="portfolio-image-lightbox-header">
      <span>{label}</span>
      <button ref={closeRef} type="button" aria-label="확대 이미지 닫기" onClick={onClose}><FiX aria-hidden="true" /></button>
    </header>
    <div className="portfolio-image-lightbox-stage" onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      {failed ? <p role="status">이미지를 불러오지 못했습니다.</p> : <Image src={src} alt={`${label} 원본 이미지`} width={1600} height={1000} unoptimized loading="eager" onError={() => setFailed(true)} />}
    </div>
  </dialog>;
}
