"use client";

import { useId, useRef, useState } from "react";
import { FiCalendar, FiChevronLeft, FiChevronRight, FiX } from "react-icons/fi";
import SpotlightCard from "./vendor/react-bits/SpotlightCard";
import "./portfolioPeriodFields.css";

type Period = { startMonth: string | null; endMonth: string | null };
type Props = {
  period: Period;
  onChange: (period: Period) => void;
  isCompleted: boolean;
  error?: string;
};

/** 시작 월과 종료 월이 하나의 달력을 공유한다. 진행 중에는 종료 월 초안을 숨기고 저장 대상에서 제외한다. */
export default function PortfolioPeriodFields({ period, onChange, isCompleted, error }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const errorId = useId();
  const [field, setField] = useState<keyof Period | null>(null);
  const [year, setYear] = useState(0);
  const { startMonth, endMonth } = period;
  const minimum = field === "endMonth" ? startMonth : null;

  function open(key: keyof Period) {
    const initial = period[key] ?? startMonth;
    setYear(initial ? Number(initial.slice(0, 4)) : new Date().getFullYear());
    setField(key);
    dialog.current?.showModal();
  }

  // 시작 월을 지우거나 기존 종료 월보다 뒤로 옮기면 유효하지 않은 종료 월도 함께 비운다.
  function select(month: string | null) {
    if (field === "startMonth") {
      onChange({ startMonth: month, endMonth: month && endMonth && month <= endMonth ? endMonth : null });
    } else {
      onChange({ startMonth, endMonth: month });
    }
    dialog.current?.close();
  }

  return <div className="portfolio-editor-wide portfolio-period">
    {(["startMonth", "endMonth"] as const).map((key) => {
      const end = key === "endMonth";
      const value = end && !isCompleted ? "현재" : period[key]?.replace("-", ".") ?? "선택";
      return <button key={key} type="button" className="archive-select-trigger" aria-haspopup="dialog"
        disabled={end && (!isCompleted || !startMonth)} onClick={() => open(key)}
        data-invalid={end && !!error} aria-describedby={end && error ? errorId : undefined}>
        <span className="archive-select-copy"><span className="archive-field-caption">{end ? "종료 월" : "시작 월 (선택)"}</span>{value}</span>
        <FiCalendar aria-hidden="true" />
      </button>;
    })}
    {error && <p id={errorId} role="alert" className="portfolio-editor-wide portfolio-editor-error">{error}</p>}
    <dialog ref={dialog} className="portfolio-calendar" aria-label={field === "endMonth" ? "종료 월 선택" : "시작 월 선택"}
      onClose={(event) => { if (!event.currentTarget.open) setField(null); }} onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      {field && <SpotlightCard className="portfolio-calendar-panel" spotlightColor="#899aff" intensity={0.16} proximity={0}>
        <div className="portfolio-calendar-heading">
          <strong>{field === "endMonth" ? "종료 월 선택" : "시작 월 선택"}</strong>
          <button type="button" aria-label="닫기" onClick={() => dialog.current?.close()}><FiX /></button>
        </div>
        <div className="portfolio-calendar-year">
          <button type="button" aria-label="이전 연도" disabled={year <= (minimum ? Number(minimum.slice(0, 4)) : 1)} onClick={() => setYear(year - 1)}><FiChevronLeft /></button>
          <strong aria-live="polite">{year}년</strong>
          <button type="button" aria-label="다음 연도" disabled={year >= 9999} onClick={() => setYear(year + 1)}><FiChevronRight /></button>
        </div>
        <div className="portfolio-calendar-months">
          {Array.from({ length: 12 }, (_, index) => {
            const month = String(year).padStart(4, "0") + "-" + String(index + 1).padStart(2, "0");
            return <button type="button" key={month} disabled={!!minimum && month < minimum}
              aria-pressed={period[field] === month} onClick={() => select(month)}>{index + 1}월</button>;
          })}
        </div>
        <button className="portfolio-calendar-clear" type="button" disabled={!period[field]} onClick={() => select(null)}>
          {field === "startMonth" ? "기간 지우기" : "종료 월 지우기"}
        </button>
      </SpotlightCard>}
    </dialog>
  </div>;
}
