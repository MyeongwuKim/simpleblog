"use client";
import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import DropdownBox from "@/components/ui/dropdown/dropdownBox";
import TagInput from "@/components/ui/input/tagInput";
import InputField from "@/components/ui/input/inputField";
import { TextAreaField } from "@/components/ui/input/textAreaField";
import { useRouter } from "next/navigation";
import { useUI } from "@/components/providers/uiProvider";
import { requestMutation } from "@/app/lib/fetchers/mutation";
import { feedback } from "@/app/lib/feedback";
import { useQueryClient } from "@tanstack/react-query";
import { PORTFOLIO_QUERY_KEY } from "../_lib/pagination";
import { FiPlus, FiTrash2, FiUpload, FiCheck, FiCode, FiTool } from "react-icons/fi";
import type { PortfolioHighlight } from "../projects";
import type { ManagedPortfolioProject } from "../_lib/projectRepository";
import { MAX_PORTFOLIO_FRAMES, MAX_PORTFOLIO_HIGHLIGHTS, parsePortfolioInput, type PortfolioInput } from "../_lib/projectInput";
import type { PortfolioImageDraft, PortfolioScreenDraft } from "../_lib/portfolioMediaDraft";
import PortfolioImageField from "./portfolioImageField";
import PortfolioRequiredField from "./portfolioRequiredField";
import PortfolioSortableFrame from "./portfolioSortableFrame";
import { DndContext, PointerSensor, KeyboardSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";

/** 입력값은 폼에서 관리하고 파일 업로드와 데이터 저장은 등록·수정 버튼을 눌렀을 때 실행한다. */
export default function PortfolioEditor({ project, returnToDetail = false }: { project?: ManagedPortfolioProject; returnToDetail?: boolean }) {
  const router = useRouter();
  const { openToast } = useUI();
  const queryClient = useQueryClient();
  const returnUrl = project && returnToDetail && project.isPublished ? `/portfolio?project=${project.id}` : "/portfolio/manage";
  const [name, setName] = useState(project?.name ?? "");
  const [kind, setKind] = useState<"web" | "mobile">(project?.kind ?? "web");
  const [description, setDescription] = useState(project?.description ?? "");
  const [stack, setStack] = useState(project?.stack ?? []);
  const [href, setHref] = useState(project?.href ?? "");
  const [poster, setPoster] = useState<PortfolioImageDraft>({ url: project?.media.poster ?? "" });
  const [frames, setFrames] = useState<PortfolioScreenDraft[]>(project?.media.frames.map((frame, index) => ({ draftId: `frame-${index}`, label: frame.label, url: frame.src, galleryPoster: frame.galleryPoster })) ?? []);
  const nextFrameId = useRef(project?.media.frames.length ?? 0);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const [highlights, setHighlights] = useState<PortfolioHighlight[]>(project?.highlights ?? []);
  const [isPublished, setPublished] = useState(project?.isPublished ?? true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [validationAttempts, setValidationAttempts] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const requiredError = (missing: boolean, message: string) => validationAttempts > 0 && missing ? message : undefined;
  const hasMissingFields = !name.trim() || !description.trim() || (!poster.url && !poster.file)
    || frames.some((frame) => !frame.label.trim() || (!frame.url && !frame.file))
    || highlights.some((item) => !item.title.trim() || !item.description.trim() || (item.type === "problem" && !item.solution?.trim()));

  // 등록 시도 후 첫 번째 누락 입력으로 이동하며, 수정 중에는 오류를 실시간으로 해제한다.
  useLayoutEffect(() => {
    if (!validationAttempts) return;
    const first = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    first?.focus({ preventScroll: true });
    first?.scrollIntoView?.({ block: "center", behavior: "instant" });
  }, [validationAttempts]);

  const frameAddRef = useRef<HTMLButtonElement>(null);
  const highlightAddRef = useRef<HTMLButtonElement>(null);
  const pendingScroll = useRef<"frame" | "highlight" | null>(null);

  // 추가된 항목이 렌더링된 다음 리스트 끝의 추가 버튼이 계속 보이도록 스크롤한다.
  useLayoutEffect(() => {
    const button = pendingScroll.current === "frame" ? frameAddRef.current : pendingScroll.current === "highlight" ? highlightAddRef.current : null;
    pendingScroll.current = null;
    button?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [frames.length, highlights.length]);

  function buildInput(cover: string, screens: PortfolioScreenDraft[]): PortfolioInput {
    return { name, kind, description, stack, href, isPublished,
      media: { poster: cover, video: project?.media.video, frames: screens.map(({ label, url, galleryPoster }) => ({ label, src: url, galleryPoster })) }, highlights };
  }

  /** 여러 사진을 선택하면 선택 순서대로 상세 화면에 추가한다. 초과 개수와 지원하지 않는 형식은 안내한다. */
  function addImages(files: File[]) {
    if (!files.length) return;
    const valid = files.filter((file) => ["image/jpeg", "image/png", "image/webp"].includes(file.type));
    const needsCover = !poster.url && !poster.file;
    const remaining = MAX_PORTFOLIO_FRAMES - frames.length + Number(needsCover);
    setError(valid.length !== files.length ? "JPG, PNG, WebP 이미지만 선택해주세요." : valid.length > remaining ? "대표 이미지 외에 프리뷰 이미지는 최대 6장까지 등록할 수 있습니다." : "");
    if (needsCover && valid[0]) setPoster({ url: "", file: valid.shift() });
    const additions = valid.slice(0, Math.max(0, MAX_PORTFOLIO_FRAMES - frames.length)).map((file, index) => ({ draftId: `frame-${nextFrameId.current++}`, label: `화면 ${frames.length + index + 1}`, url: "", file }));
    setFrames((previous) => [...previous, ...additions].slice(0, MAX_PORTFOLIO_FRAMES));
  }

  /** 드래그한 이미지의 이름과 파일을 함께 이동해 저장 순서를 변경한다. */
  function reorderFrames({ active, over }: DragEndEvent) {
    if (busy || !over || active.id === over.id) return;
    setFrames((previous) => {
      const from = previous.findIndex((frame) => frame.draftId === active.id);
      const to = previous.findIndex((frame) => frame.draftId === over.id);
      return from < 0 || to < 0 ? previous : arrayMove(previous, from, to);
    });
  }

  /** 선택한 프리뷰를 대표로 교체하고 기존 대표 이미지는 같은 위치에 보관한다. */
  function promoteFrame(index: number) {
    const frame = frames[index];
    if (busy || !frame || (!frame.url && !frame.file)) return;
    setPoster({ url: frame.url, file: frame.file });
    setFrames((previous) => poster.url || poster.file
      ? previous.map((item, i) => i === index ? { ...poster, draftId: item.draftId, label: "이전 대표 이미지" } : item)
      : previous.filter((_, i) => i !== index));
  }

  /** 모든 입력을 먼저 검증한 뒤 새 파일만 제한된 병렬 업로드로 처리한다. 저장 실패 시 이미 받은 주소는 폼에 유지하여 재시도할 수 있다. */
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");
    if (hasMissingFields) {
      setValidationAttempts((previous) => previous + 1);
      return;
    }
    setBusy(true);
    try {
      const mock = "/portfolio/simpleblog/posts.webp";
      parsePortfolioInput(buildInput(poster.file ? mock : poster.url, frames.map((frame) => frame.file ? { ...frame, url: mock } : frame)), process.env.NEXT_PUBLIC_DEMO === "true");
      let uploaded = { poster, frames };
      // 이미지를 변경한 경우에만 압축·업로드 모듈을 불러온다. 제목이나 소개만 수정하면 기존 주소를 그대로 저장한다.
      if (poster.file || frames.some((frame) => frame.file)) {
        const { uploadPortfolioDrafts } = await import("../_lib/portfolioMediaDraft");
        uploaded = await uploadPortfolioDrafts(uploaded, (next) => { setPoster(next.poster); setFrames(next.frames); });
      }
      const result = await requestMutation<{ message?: string }>("/api/portfolio", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...(project && { id: project.id }), project: buildInput(uploaded.poster.url, uploaded.frames) }) });
      openToast(false, result.message ?? (project ? feedback.portfolioUpdated : feedback.portfolioCreated));
      queryClient.removeQueries({ queryKey: PORTFOLIO_QUERY_KEY, exact: true });
      router.push(isPublished ? returnUrl : "/portfolio/manage"); router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : feedback.portfolioFailed;
      setError(message);
      openToast(true, message);
    }
    finally { setBusy(false); }
  }

  return <form ref={formRef} className="portfolio-editor" onSubmit={save} noValidate>
    <fieldset disabled={busy}>
      <section className="archive-settings-card"><header className="archive-settings-heading"><div><h2>프로젝트 정보</h2><p>전시 카드와 상세 팝업에 표시될 정보입니다.</p></div></header>
        <div className="portfolio-editor-fields">
          <PortfolioRequiredField error={requiredError(!name.trim(), "프로젝트 이름을 입력해 주세요.")} label="프로젝트 이름" size="sm" type="text" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required placeholder="예: 북마크블로그" />
          <div className="portfolio-editor-choice"><DropdownBox fieldLabel="유형" value={kind} disabled={busy} items={[{ content: "웹 프로젝트", value: "web" }, { content: "모바일 프로젝트", value: "mobile" }]} clickEvt={(value) => setKind(value === "mobile" ? "mobile" : "web")} /></div>
          <PortfolioRequiredField multiline error={requiredError(!description.trim(), "프로젝트 소개를 입력해 주세요.")} className="portfolio-editor-wide" label="프로젝트 소개" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={1500} rows={4} required placeholder="무엇을 만들었고 어떤 문제를 해결했나요?" />
          <div className="portfolio-editor-wide portfolio-editor-choice"><TagInput showLabel tags={stack} callback={setStack} label="기술 스택" placeholder="예: Next.js" splitOnSpace maxTags={12} maxTagLength={40} suggestionsEnabled={false} /><small>쉼표 · 스페이스바 · Enter로 태그 추가 · 최대 12개</small></div>
          <InputField className="portfolio-editor-wide" label="서비스 또는 저장소 주소 (선택)" size="sm" type="text" value={href} onChange={(e) => setHref(e.target.value)} placeholder="https://…" />
        </div>
      </section>
      <section className="archive-settings-card"><header className="archive-settings-heading"><div><h2>전시 미디어</h2><p>대표 이미지와 추가 화면을 등록하면 호버할 때 순서대로 전환됩니다.</p></div></header>
        <PortfolioImageField error={requiredError(!poster.url && !poster.file, "대표 이미지를 선택해 주세요.")} label="대표 이미지" value={poster} onChange={setPoster} disabled={busy} />
        <div className="portfolio-editor-subheading"><div><h3>프리뷰 이미지</h3><p>드래그하여 전시 순서를 변경하고 원하는 이미지를 대표로 지정할 수 있습니다. ({frames.length}/{MAX_PORTFOLIO_FRAMES})</p></div></div>
        <label className="portfolio-bulk-dropzone" onDragOver={(event) => { event.preventDefault(); }} onDrop={(event) => { event.preventDefault(); if (!busy) addImages(Array.from(event.dataTransfer.files)); }}>
          <FiUpload aria-hidden="true" /><strong>이미지를 끌어 놓거나 여러 장 선택</strong><small>첫 이미지는 대표 이미지로 자동 지정 (미등록 시) · 이후 최대 6장</small>
          <input type="file" accept="image/jpeg,image/png,image/webp" aria-label="프리뷰 이미지 여러 장 선택" multiple disabled={busy || (frames.length >= MAX_PORTFOLIO_FRAMES && Boolean(poster.url || poster.file))} onChange={(event) => { addImages(Array.from(event.currentTarget.files ?? [])); event.currentTarget.value = ""; }} />
        </label>
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={reorderFrames}>
          <SortableContext items={frames.map((frame) => frame.draftId!)} strategy={verticalListSortingStrategy}>
            {frames.map((frame, index) => <PortfolioSortableFrame key={frame.draftId} id={frame.draftId!} index={index} disabled={busy} canPromote={!!(frame.url || frame.file)} onPromote={() => promoteFrame(index)} onRemove={() => setFrames((previous) => previous.filter((item) => item.draftId !== frame.draftId))}>
              <PortfolioRequiredField error={requiredError(!frame.label.trim(), "화면 이름을 입력해 주세요.")} label="화면 이름" size="sm" type="text" value={frame.label} onChange={(e) => setFrames((previous) => previous.map((item) => item.draftId === frame.draftId ? { ...item, label: e.target.value } : item))} maxLength={80} required />
              <PortfolioImageField error={requiredError(!frame.url && !frame.file, "상세 이미지를 선택해 주세요.")} label={`상세 이미지 ${index + 1}`} value={frame} onChange={(value) => setFrames((previous) => previous.map((item) => item.draftId === frame.draftId ? { ...value, draftId: item.draftId, label: item.label } : item))} disabled={busy} />
            </PortfolioSortableFrame>)}
          </SortableContext>
        </DndContext>
        <button ref={frameAddRef} type="button" className="portfolio-editor-add" aria-label="화면 추가" title="화면 추가" disabled={frames.length >= MAX_PORTFOLIO_FRAMES} onClick={() => { pendingScroll.current = "frame"; const draftId = `frame-${nextFrameId.current++}`; setFrames((previous) => [...previous, { draftId, label: `화면 ${previous.length + 1}`, url: "" }]); }}><FiPlus aria-hidden="true" /></button>
      </section>
      <section className="archive-settings-card">
        <header className="archive-settings-heading"><div><h2>주요 기능 및 문제 해결</h2><p>구현한 기능과 기술적 문제 해결 사례를 정리합니다.</p></div></header>
        {highlights.map((item, index) => {
          const type = item.type ?? "feature";
          const problem = type === "problem";
          const update = (patch: Partial<PortfolioHighlight>) => setHighlights((previous) => previous.map((entry, i) => i === index ? { ...entry, ...patch } : entry));
          return <div className="portfolio-editor-repeat" key={index}>
            <div className="portfolio-highlight-header">
              <span>항목 유형</span>
              <button type="button" className="archive-settings-secondary" aria-label={`${index + 1}번째 항목 제거`} onClick={() => setHighlights((previous) => previous.filter((_, i) => i !== index))}><FiTrash2 aria-hidden="true" /></button>
            </div>
            <div className="portfolio-highlight-selector" role="group" aria-label={`${index + 1}번째 항목 유형`}>
              <button type="button" aria-pressed={!problem} data-type="feature" onClick={() => update({ type: "feature" })}><FiCode aria-hidden="true" /> 기능 구현 {!problem && <FiCheck aria-hidden="true" />}</button>
              <button type="button" aria-pressed={problem} data-type="problem" onClick={() => update({ type: "problem" })}><FiTool aria-hidden="true" /> 문제 해결 {problem && <FiCheck aria-hidden="true" />}</button>
            </div>
            <PortfolioRequiredField error={requiredError(!item.title.trim(), problem ? "문제 제목을 입력해 주세요." : "기능 이름을 입력해 주세요.")} label={problem ? "문제 제목" : "기능 이름"} size="sm" type="text" value={item.title} onChange={(e) => update({ title: e.target.value })} maxLength={80} required />
            <PortfolioRequiredField multiline error={requiredError(!item.description.trim(), problem ? "문제 발생 배경을 입력해 주세요." : "기능 설명을 입력해 주세요.")} label={problem ? "문제 발생 배경" : "기능 설명"} rows={3} value={item.description} onChange={(e) => update({ description: e.target.value })} maxLength={500} required />
            {problem && <>
              <PortfolioRequiredField multiline error={requiredError(!item.solution?.trim(), "원인 및 해결 방법을 입력해 주세요.")} label="원인 및 해결 방법" rows={3} value={item.solution ?? ""} onChange={(e) => update({ solution: e.target.value })} maxLength={500} required />
              <TextAreaField label="해결 결과 (선택)" rows={2} value={item.result ?? ""} onChange={(e) => update({ result: e.target.value })} maxLength={500} />
            </>}
          </div>;
        })}
        {highlights.length === 0 && <p className="portfolio-editor-empty">기능 구현 또는 문제 해결 사례를 추가할 수 있습니다.</p>}
        <button ref={highlightAddRef} type="button" className="portfolio-editor-add" aria-label="항목 추가" title="항목 추가" disabled={highlights.length >= MAX_PORTFOLIO_HIGHLIGHTS} onClick={() => { pendingScroll.current = "highlight"; setHighlights((previous) => [...previous, { type: "feature", title: "", description: "" }]); }}><FiPlus aria-hidden="true" /></button>
      </section>
      <section className="archive-settings-card portfolio-editor-publish"><label><input className="archive-switch" type="checkbox" role="switch" checked={isPublished} onChange={(e) => setPublished(e.target.checked)} /> 포트폴리오에 공개</label><p>해제하면 관리 화면에만 표시됩니다.</p></section>
    </fieldset>
    {error && <p role="alert" className="portfolio-editor-error">{error}</p>}
    <div className="portfolio-editor-actions"><Link className="archive-settings-secondary" href={returnUrl} aria-disabled={busy} onClick={(e) => { if (busy) e.preventDefault(); }}>취소</Link><button className="archive-start-reading" type="submit" disabled={busy}>{busy ? "저장 중…" : project ? "수정 저장" : "포트폴리오 등록"}</button></div>
  </form>;
}
