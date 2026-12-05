"use client";

import { useId, type Ref } from "react";
import { FiPlus, FiTrash2 } from "react-icons/fi";
import { TextAreaField } from "@/components/ui/input/textAreaField";
import type { PortfolioHighlight } from "../projects";
import { MAX_PORTFOLIO_HIGHLIGHTS } from "../_lib/projectInput";
import PortfolioRequiredField from "./portfolioRequiredField";

type HighlightSectionProps = {
  type: "feature" | "problem";
  entries: { item: PortfolioHighlight; index: number }[];
  total: number;
  showErrors: boolean;
  addRef: Ref<HTMLButtonElement>;
  onAdd: () => void;
  onChange: (index: number, patch: Partial<PortfolioHighlight>) => void;
  onRemove: (index: number) => void;
};

/** 하나의 유형만 입력받으며 실제 배열 인덱스를 통해 기존 저장 항목의 수정·삭제 대상을 유지한다. */
export default function PortfolioHighlightSection({ type, entries, total, showErrors, addRef, onAdd, onChange, onRemove }: HighlightSectionProps) {
  const headingId = useId();
  const problem = type === "problem";
  const title = problem ? "문제 해결" : "주요 기능";
  const addLabel = problem ? "문제 해결 추가" : "기능 추가";
  const titleLabel = problem ? "문제 제목" : "기능 이름";
  const descriptionLabel = problem ? "문제 발생 배경" : "기능 설명";
  const requiredError = (value: string | undefined, message: string) => showErrors && !value?.trim() ? message : undefined;

  return <section className="archive-settings-card portfolio-highlight-section" aria-labelledby={headingId}>
    <header className="archive-settings-heading">
      <div><h2 id={headingId}>{title}</h2><p>{problem ? "기술적 문제와 해결 과정, 검증 결과를 정리합니다." : "프로젝트에서 구현한 주요 기능을 소개합니다."}</p></div>
      <span className="portfolio-highlight-count">{entries.length}개</span>
    </header>
    {entries.map(({ item, index }, position) => <div className="portfolio-editor-repeat" key={index}>
      <div className="portfolio-highlight-header">
        <span>{problem ? "문제 해결" : "기능"} {position + 1}</span>
        <button type="button" className="archive-settings-secondary" aria-label={`${position + 1}번째 ${problem ? "문제 해결" : "기능"} 제거`} onClick={() => onRemove(index)}><FiTrash2 aria-hidden="true" /></button>
      </div>
      <PortfolioRequiredField error={requiredError(item.title, problem ? "문제 제목을 입력해 주세요." : "기능 이름을 입력해 주세요.")} label={titleLabel} size="sm" type="text" value={item.title} onChange={(e) => onChange(index, { title: e.target.value })} maxLength={80} required />
      <PortfolioRequiredField multiline error={requiredError(item.description, problem ? "문제 발생 배경을 입력해 주세요." : "기능 설명을 입력해 주세요.")} label={descriptionLabel} rows={3} value={item.description} onChange={(e) => onChange(index, { description: e.target.value })} maxLength={500} required />
      {problem && <>
        <PortfolioRequiredField multiline error={requiredError(item.solution, "원인 및 해결 방법을 입력해 주세요.")} label="원인 및 해결 방법" rows={3} value={item.solution ?? ""} onChange={(e) => onChange(index, { solution: e.target.value })} maxLength={500} required />
        <TextAreaField label="해결 결과 (선택)" rows={2} value={item.result ?? ""} onChange={(e) => onChange(index, { result: e.target.value })} maxLength={500} />
      </>}
    </div>)}
    {!entries.length && <p className="portfolio-editor-empty">{problem ? "등록된 문제 해결 사례가 없습니다." : "등록된 기능이 없습니다."}</p>}
    {total >= MAX_PORTFOLIO_HIGHLIGHTS && <p className="portfolio-editor-empty">두 섹션을 합쳐 최대 {MAX_PORTFOLIO_HIGHLIGHTS}개까지 등록할 수 있습니다.</p>}
    <button ref={addRef} type="button" className="portfolio-editor-add portfolio-highlight-add" disabled={total >= MAX_PORTFOLIO_HIGHLIGHTS} onClick={onAdd}><FiPlus aria-hidden="true" />{addLabel}</button>
  </section>;
}
