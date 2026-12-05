"use client";
import { useEffect, useId, useState } from "react";
import { FiImage, FiUpload, FiAlertCircle } from "react-icons/fi";
import PortfolioThumbnail from "./portfolioThumbnail";
import PortfolioImageExpand from "./portfolioImageExpand";
import type { PortfolioImageDraft } from "../_lib/portfolioMediaDraft";

/** 기존 저장 이미지 또는 새로 선택한 파일을 미리 보여준다. 파일 업로드는 프로젝트 저장 시 처리하며 주소는 직접 입력하지 않는다. */
export default function PortfolioImageField({ label, value, onChange, disabled, error }: { label: string; value: PortfolioImageDraft; onChange: (value: PortfolioImageDraft) => void; disabled?: boolean; error?: string }) {
  const errorId = useId();
  const [preview, setPreview] = useState("");
  useEffect(() => {
    if (!value.file) { setPreview(""); return; }
    const url = URL.createObjectURL(value.file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [value.file]);
  const address = preview || value.url;
  const validPreview = /^(https:\/\/[^\s]+|\/portfolio\/[\w./-]+|data:image\/(jpeg|png|webp);base64,|blob:)/.test(address);
  const hasImage = Boolean(value.file || value.url);
  return <div className="portfolio-editor-image-field">
    <div className="portfolio-editor-image-preview">
      {validPreview ? <PortfolioImageExpand src={address} label={label} disabled={disabled}><PortfolioThumbnail src={address} alt={`${label} 미리보기`} width={240} height={150} /></PortfolioImageExpand> : <FiImage aria-hidden="true" />}
    </div>
    <div className="portfolio-editor-image-inputs">
      <strong className="portfolio-image-field-title">{label}</strong>
      <span className="portfolio-file-name">{value.file ? `${value.file.name} · 저장 시 업로드` : value.url ? "등록된 이미지" : "JPG, PNG, WebP 파일을 선택하세요."}</span>
      <label className="portfolio-file-label" onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
        event.preventDefault();
        const file = event.dataTransfer.files[0];
        if (!disabled && file) onChange({ url: "", file });
      }}>
        <FiUpload aria-hidden="true" /> {hasImage ? "이미지 변경" : "파일 선택"}
        <input type="file" aria-invalid={!!error} aria-describedby={error ? errorId : undefined} aria-label={`${label} 파일 선택`} accept="image/jpeg,image/png,image/webp" disabled={disabled} onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onChange({ url: "", file });
          event.target.value = "";
        }} />
      </label>
      {error && <p id={errorId} className="portfolio-field-error"><FiAlertCircle aria-hidden="true" />{error}</p>}
    </div>
  </div>;
}
