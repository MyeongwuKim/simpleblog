"use client";

import type { ReactNode } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { FiMove, FiStar, FiTrash2 } from "react-icons/fi";

/** 프리뷰 이미지의 입력값은 부모가 관리하고 드래그 핸들만 정렬 동작을 실행한다. */
export default function PortfolioSortableFrame({ id, index, disabled, canPromote, onPromote, onRemove, children }: { id: string; index: number; disabled: boolean; canPromote: boolean; onPromote: () => void; onRemove: () => void; children: ReactNode }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id, disabled });
  return <div ref={setNodeRef} className="portfolio-editor-repeat portfolio-sortable-frame" data-dragging={isDragging || undefined} style={{ transform: CSS.Transform.toString(transform), transition }}>
    <div className="portfolio-frame-toolbar">
      <button ref={setActivatorNodeRef} type="button" className="archive-settings-secondary portfolio-frame-handle" {...attributes} {...listeners} aria-label={`${index + 1}번째 이미지 순서 변경`} disabled={disabled}><FiMove aria-hidden="true" /><span>{index + 1}</span></button>
      <div className="portfolio-frame-actions">
        <button type="button" className="archive-settings-secondary" disabled={disabled || !canPromote} onClick={onPromote}><FiStar aria-hidden="true" /> 대표 이미지로 지정</button>
        <button type="button" className="archive-settings-secondary portfolio-frame-remove" aria-label={`${index + 1}번째 화면 제거`} disabled={disabled} onClick={onRemove}><FiTrash2 aria-hidden="true" /></button>
      </div>
    </div>
    {children}
  </div>;
}
