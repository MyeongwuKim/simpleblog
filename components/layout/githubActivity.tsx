"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import type { GitHubActivityData, GitHubContributionDay } from "@/app/lib/githubActivity";
import { Skeleton } from "../ui/skeleton";
import "./githubActivity.css";

const numberFormat = new Intl.NumberFormat("ko-KR");
const dayFormat = new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric", timeZone: "UTC" });

/** 일요일부터 시작하는 7일 단위 전시 슬롯을 만들고 비어 있는 첫·마지막 주는 데이터 없는 공간으로 남긴다. */
function calendarLayout(days: GitHubContributionDay[]) {
  const offset = new Date(`${days[0].date}T00:00:00Z`).getUTCDay();
  const weeks = Math.ceil((offset + days.length) / 7);
  const slots = Array.from({ length: weeks * 7 }, (_, index) => days[index - offset] ?? null);
  const months: { key: string; column: number; label: string }[] = [];
  for (const [index, day] of days.entries()) {
    const key = day.date.slice(0, 7);
    if (months.at(-1)?.key !== key) months.push({ key, column: Math.floor((index + offset) / 7) + 1, label: `${Number(day.date.slice(5, 7))}월` });
  }
  // 첫 달이 며칠만 포함되어 다음 달 이름과 겹치면 첫 달 표시는 생략한다.
  const labels = months.length > 1 && months[1].column - months[0].column < 3 ? months.slice(1) : months;
  return { weeks, slots, months: labels };
}

function formatDay(day: GitHubContributionDay) {
  return `${dayFormat.format(new Date(`${day.date}T00:00:00Z`))} · 기여 ${numberFormat.format(day.count)}건`;
}

/** 60일마다 활동량이 가장 높은 실제 기여 셀 하나를 선택해 은은한 반짝임을 분산한다. 빈 날에는 효과를 넣지 않는다. */
function highlightDates(days: GitHubContributionDay[]) {
  const dates = new Map<string, number>();
  for (let start = 0; start < days.length; start += 60) {
    const active = days.slice(start, start + 60).reduce<GitHubContributionDay | undefined>((best, day) => day.count > 0 && (!best || day.count > best.count) ? day : best, undefined);
    if (active) dates.set(active.date, start / 60);
  }
  return dates;
}

/** 활동일을 선택하면 정확한 날짜와 횟수를 보여준다. 화살표 키도 일·주 단위로 이동하며 모바일에서는 최근 날짜부터 보인다. */
function ActivityCalendar({ data }: { data: GitHubActivityData }) {
  const { weeks, slots, months } = useMemo(() => calendarLayout(data.days), [data.days]);
  const highlights = useMemo(() => highlightDates(data.days), [data.days]);
  const [selectedDate, setSelectedDate] = useState(data.days.at(-1)!.date);
  const selected = data.days.find((day) => day.date === selectedDate) ?? data.days.at(-1)!;
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollLeft = element.scrollWidth;
  }, []);

  function handleDayKey(event: KeyboardEvent<HTMLButtonElement>, day: GitHubContributionDay) {
    const index = data.days.findIndex((item) => item.date === day.date);
    const delta = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[event.key];
    const next = event.key === "Home" ? 0 : event.key === "End" ? data.days.length - 1 : delta === undefined ? -1 : Math.min(data.days.length - 1, Math.max(0, index + delta));
    if (next < 0) return;
    event.preventDefault();
    const date = data.days[next].date;
    setSelectedDate(date);
    scrollRef.current?.querySelector<HTMLButtonElement>(`[data-contribution-date="${date}"]`)?.focus();
  }

  return <>
    <div className="github-activity-statline">기여 <strong>{numberFormat.format(data.total)}</strong>건 <span aria-hidden="true" className="github-activity-separator" /> 활동일 <strong>{numberFormat.format(data.activeDays)}</strong>일</div>
    <div className="github-activity-scroll" ref={scrollRef}>
      <div className="github-activity-calendar" style={{ "--activity-weeks": weeks } as CSSProperties}>
        <div className="github-activity-months" aria-hidden="true">{months.map((month) => <span key={month.key} style={{ gridRow: 1, gridColumn: `${Math.min(month.column, weeks - 2)} / span 3`, ...(month.column > weeks - 2 && { justifySelf: "end" }) }}>{month.label}</span>)}</div>
        <div className="github-activity-weekdays" aria-hidden="true"><span>월</span><span>수</span><span>금</span></div>
        <div className="github-activity-days" role="group" aria-label="최근 365일 GitHub 기여도. 화살표 키로 날짜를 선택할 수 있습니다.">
          {slots.map((day, index) => {
            if (!day) return <span key={`blank-${index}`} className="github-activity-cell is-blank" aria-hidden="true" />;
            const highlightIndex = highlights.get(day.date);
            return <button key={day.date} type="button" className="github-activity-cell"
              data-level={day.level} data-contribution-date={day.date} data-selected={day.date === selected.date || undefined}
              data-sparkle={highlightIndex !== undefined || undefined}
              style={{ "--activity-reveal-delay": `${Math.floor(index / 7) * 18 + (index % 7) * 20}ms`, "--activity-spark-delay": `${(highlightIndex ?? 0) * 920}ms` } as CSSProperties}
              title={`${day.date} · 기여 ${numberFormat.format(day.count)}건`} aria-label={`${day.date}, 기여 ${numberFormat.format(day.count)}건`}
              tabIndex={day.date === selected.date ? 0 : -1} onFocus={() => setSelectedDate(day.date)} onPointerEnter={() => setSelectedDate(day.date)} onClick={() => setSelectedDate(day.date)} onKeyDown={(event) => handleDayKey(event, day)} />;
          })}
        </div>
      </div>
    </div>
    <div className="github-activity-footer">
      <span className="github-activity-day-detail" aria-live="polite">{formatDay(selected)}</span>
      <div className="github-activity-legend" aria-label="기여도 단계, 적음에서 많음"><span>적음</span>{[0, 1, 2, 3, 4].map((level) => <span key={level} className="github-activity-cell" data-level={level} aria-hidden="true" />)}<span>많음</span></div>
    </div>
  </>;
}

/** 작성자 소개의 GitHub 주소가 확인된 경우에만 비동기로 공개 활동을 읽는다. 목록 렌더링은 이 요청을 기다리지 않는다. */
export default function GitHubActivity({ username }: { username: string }) {
  const query = useQuery({
    queryKey: ["github-activity", username.toLowerCase()],
    queryFn: async ({ signal }): Promise<GitHubActivityData> => {
      const response = await fetch("/api/github/activity", { signal });
      const result = await response.json();
      if (!response.ok || !result.ok || result.data?.username?.toLowerCase() !== username.toLowerCase()) throw new Error("GitHub 활동을 불러오지 못했습니다.");
      return result.data;
    },
    staleTime: 60 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    retry: false,
  });

  return <section className="github-activity" aria-label="쌓아온 기록">
    <header className="github-activity-header"><h3>쌓아온 기록</h3><div><span>최근 365일</span><span className="github-activity-scroll-hint">좌우로 이동</span></div></header>
    {query.isPending ? <GitHubActivityPlaceholder /> : query.data ? <ActivityCalendar key={query.data.days.at(-1)?.date} data={query.data} /> : <div className="github-activity-unavailable"><p>지금은 GitHub 활동을 불러올 수 없습니다.</p><button type="button" onClick={() => void query.refetch()}>다시 시도</button></div>}
  </section>;
}

/** 공개 활동을 기다리는 동안 통계·달력·하단 정보의 공간을 미리 확보한다. */
export function GitHubActivityPlaceholder() {
  return <div className="github-activity-placeholder" role="status" aria-label="GitHub 활동 불러오는 중"><Skeleton className="h-4 w-40" /><Skeleton className="h-[93px] w-full" /><Skeleton className="h-3 w-28" /></div>;
}
