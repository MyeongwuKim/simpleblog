"use client";
import { useState } from "react";
import Link from "next/link";
import DropdownBox from "@/components/ui/dropdown/dropdownBox";
import TagInput from "@/components/ui/input/tagInput";
import InputField from "@/components/ui/input/inputField";
import { TextAreaField } from "@/components/ui/input/textAreaField";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { PORTFOLIO_QUERY_KEY } from "../_lib/pagination";
import { FiPlus, FiTrash2, FiUpload } from "react-icons/fi";
import type { ManagedPortfolioProject } from "../_lib/projectRepository";
import { MAX_PORTFOLIO_FRAMES, MAX_PORTFOLIO_HIGHLIGHTS, parsePortfolioInput, type PortfolioInput } from "../_lib/projectInput";
import type { PortfolioImageDraft, PortfolioScreenDraft } from "../_lib/portfolioMediaDraft";
import PortfolioImageField from "./portfolioImageField";

/** 입력값은 폼에서 관리하고 파일 업로드와 데이터 저장은 등록·수정 버튼을 눌렀을 때 실행한다. */
export default function PortfolioEditor({ project, returnToDetail = false }: { project?: ManagedPortfolioProject; returnToDetail?: boolean }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const returnUrl = project && returnToDetail && project.isPublished ? `/portfolio?project=${project.id}` : "/portfolio/manage";
  const [name, setName] = useState(project?.name ?? "");
  const [kind, setKind] = useState<"web" | "mobile">(project?.kind ?? "web");
  const [description, setDescription] = useState(project?.description ?? "");
  const [stack, setStack] = useState(project?.stack ?? []);
  const [href, setHref] = useState(project?.href ?? "");
  const [poster, setPoster] = useState<PortfolioImageDraft>({ url: project?.media.poster ?? "" });
  const [frames, setFrames] = useState<PortfolioScreenDraft[]>(project?.media.frames.map((frame) => ({ label: frame.label, url: frame.src, galleryPoster: frame.galleryPoster })) ?? []);
  const [highlights, setHighlights] = useState(project?.highlights ?? []);
  const [isPublished, setPublished] = useState(project?.isPublished ?? true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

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
    setFrames((previous) => [...previous, ...valid.slice(0, Math.max(0, MAX_PORTFOLIO_FRAMES - previous.length)).map((file, index) => ({ label: `화면 ${previous.length + index + 1}`, url: "", file }))]);
  }

  /** 모든 입력을 먼저 검증한 뒤 새 파일만 제한된 병렬 업로드로 처리한다. 저장 실패 시 이미 받은 주소는 폼에 유지하여 재시도할 수 있다. */
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");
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
      const response = await fetch("/api/portfolio", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...(project && { id: project.id }), project: buildInput(uploaded.poster.url, uploaded.frames) }) });
      const result: { ok?: boolean; error?: string } = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "프로젝트 저장에 실패했습니다.");
      queryClient.removeQueries({ queryKey: PORTFOLIO_QUERY_KEY, exact: true });
      router.push(isPublished ? returnUrl : "/portfolio/manage"); router.refresh();
    } catch (err) { setError(err instanceof Error ? err.message : "저장에 실패했습니다."); }
    finally { setBusy(false); }
  }

  return <form className="portfolio-editor" onSubmit={save}>
    <fieldset disabled={busy}>
      <section className="archive-settings-card"><header className="archive-settings-heading"><div><h2>프로젝트 정보</h2><p>전시 카드와 상세 팝업에 표시될 정보입니다.</p></div></header>
        <div className="portfolio-editor-fields">
          <InputField label="프로젝트 이름" size="sm" type="text" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required placeholder="예: 북마크블로그" />
          <div className="portfolio-editor-choice"><DropdownBox fieldLabel="유형" value={kind} disabled={busy} items={[{ content: "웹 프로젝트", value: "web" }, { content: "모바일 프로젝트", value: "mobile" }]} clickEvt={(value) => setKind(value === "mobile" ? "mobile" : "web")} /></div>
          <TextAreaField className="portfolio-editor-wide" label="프로젝트 소개" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={1500} rows={4} required placeholder="무엇을 만들었고 어떤 문제를 해결했나요?" />
          <div className="portfolio-editor-wide portfolio-editor-choice"><TagInput showLabel tags={stack} callback={setStack} label="기술 스택" placeholder="예: Next.js" splitOnSpace maxTags={12} maxTagLength={40} suggestionsEnabled={false} /><small>쉼표 · 스페이스바 · Enter로 태그 추가 · 최대 12개</small></div>
          <InputField className="portfolio-editor-wide" label="서비스 또는 저장소 주소 (선택)" size="sm" type="text" value={href} onChange={(e) => setHref(e.target.value)} placeholder="https://…" />
        </div>
      </section>
      <section className="archive-settings-card"><header className="archive-settings-heading"><div><h2>전시 미디어</h2><p>대표 이미지와 추가 화면을 등록하면 호버할 때 순서대로 전환됩니다.</p></div></header>
        <PortfolioImageField label="대표 이미지" value={poster} onChange={setPoster} disabled={busy} />
        <div className="portfolio-editor-subheading"><div><h3>프리뷰 이미지</h3><p>등록 순서대로 호버 프리뷰와 상세 화면에 표시됩니다. ({frames.length}/{MAX_PORTFOLIO_FRAMES})</p></div><button type="button" disabled={frames.length >= MAX_PORTFOLIO_FRAMES} className="archive-settings-secondary" onClick={() => setFrames([...frames, { label: `화면 ${frames.length + 1}`, url: "" }])}><FiPlus aria-hidden="true" /> 화면 추가</button></div>
        <label className="portfolio-bulk-dropzone" onDragOver={(event) => { event.preventDefault(); }} onDrop={(event) => { event.preventDefault(); if (!busy) addImages(Array.from(event.dataTransfer.files)); }}>
          <FiUpload aria-hidden="true" /><strong>이미지를 끌어 놓거나 여러 장 선택</strong><small>첫 이미지는 대표 이미지로 자동 지정 (미등록 시) · 이후 최대 6장</small>
          <input type="file" accept="image/jpeg,image/png,image/webp" aria-label="프리뷰 이미지 여러 장 선택" multiple disabled={busy || (frames.length >= MAX_PORTFOLIO_FRAMES && Boolean(poster.url || poster.file))} onChange={(event) => { addImages(Array.from(event.currentTarget.files ?? [])); event.currentTarget.value = ""; }} />
        </label>
        {frames.map((frame, index) => <div className="portfolio-editor-repeat" key={index}>
          <div className="portfolio-editor-repeat-head"><InputField label="화면 이름" size="sm" type="text" value={frame.label} onChange={(e) => setFrames((previous) => previous.map((item, i) => i === index ? { ...item, label: e.target.value } : item))} maxLength={80} required /><button type="button" className="archive-settings-secondary" aria-label={`${index + 1}번째 화면 제거`} onClick={() => setFrames(frames.filter((_, i) => i !== index))}><FiTrash2 aria-hidden="true" /></button></div>
          <PortfolioImageField label={`상세 이미지 ${index + 1}`} value={frame} onChange={(value) => setFrames((previous) => previous.map((item, i) => i === index ? { ...value, label: item.label } : item))} disabled={busy} />
        </div>)}
      </section>
      <section className="archive-settings-card"><header className="archive-settings-heading"><div><h2>주요 기능 및 구현</h2><p>구현한 기능과 해결한 문제를 정리합니다.</p></div><button type="button" className="archive-settings-secondary" disabled={highlights.length >= MAX_PORTFOLIO_HIGHLIGHTS} onClick={() => setHighlights([...highlights, { title: "", description: "" }])}><FiPlus aria-hidden="true" /> 기능 추가</button></header>
        {highlights.map((item, index) => <div className="portfolio-editor-repeat" key={index}><div className="portfolio-editor-repeat-head"><InputField label="기능 이름" size="sm" type="text" value={item.title} onChange={(e) => setHighlights((previous) => previous.map((entry, i) => i === index ? { ...entry, title: e.target.value } : entry))} maxLength={80} required /><button type="button" className="archive-settings-secondary" aria-label={`${index + 1}번째 기능 제거`} onClick={() => setHighlights(highlights.filter((_, i) => i !== index))}><FiTrash2 aria-hidden="true" /></button></div><TextAreaField label="기능 설명" rows={3} value={item.description} onChange={(e) => setHighlights((previous) => previous.map((entry, i) => i === index ? { ...entry, description: e.target.value } : entry))} maxLength={500} required /></div>)}
        {highlights.length === 0 && <p className="portfolio-editor-empty">필요한 기능 설명을 추가할 수 있습니다.</p>}
      </section>
      <section className="archive-settings-card portfolio-editor-publish"><label><input className="archive-switch" type="checkbox" role="switch" checked={isPublished} onChange={(e) => setPublished(e.target.checked)} /> 포트폴리오에 공개</label><p>해제하면 관리 화면에만 표시됩니다.</p></section>
    </fieldset>
    {error && <p role="alert" className="portfolio-editor-error">{error}</p>}
    <div className="portfolio-editor-actions"><Link className="archive-settings-secondary" href={returnUrl} aria-disabled={busy} onClick={(e) => { if (busy) e.preventDefault(); }}>취소</Link><button className="archive-start-reading" type="submit" disabled={busy}>{busy ? "저장 중…" : project ? "수정 저장" : "프로젝트 등록"}</button></div>
  </form>;
}
