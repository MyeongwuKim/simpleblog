"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import InputField from "@/components/ui/input/inputField";
import { FiImage, FiUpload } from "react-icons/fi";

export type PortfolioImageDraft = { url: string; file?: File };

/** 파일은 저장 전까지 브라우저에서 미리보기만 제공한다. 주소를 직접 입력하면 이전 파일 선택을 해제한다. */
export default function PortfolioImageField({ label, value, onChange, disabled }: { label: string; value: PortfolioImageDraft; onChange: (value: PortfolioImageDraft) => void; disabled?: boolean }) {
  const [preview, setPreview] = useState("");
  useEffect(() => {
    if (!value.file) { setPreview(""); return; }
    const url = URL.createObjectURL(value.file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [value.file]);
  const address = preview || value.url;
  const validPreview = /^(https:\/\/[^\s]+|\/portfolio\/[\w./-]+|data:image\/(jpeg|png|webp);base64,|blob:)/.test(address);
  return <div className="portfolio-editor-image-field">
    <div className="portfolio-editor-image-preview">
      {validPreview ? <Image src={address} alt={`${label} 미리보기`} width={240} height={150} unoptimized /> : <FiImage aria-hidden="true" />}
    </div>
    <div className="portfolio-editor-image-inputs">
      <InputField size="sm" type="text" label={`${label} 주소`} labelPinned={value.url.startsWith("data:image/")} value={value.url.startsWith("data:image/") ? "" : value.url} placeholder={value.url.startsWith("data:image/") ? "업로드된 이미지" : "https://…"} onChange={(event) => onChange({ url: event.target.value })} disabled={disabled} />
      <label className="portfolio-file-label" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); const file = event.dataTransfer.files[0]; if (!disabled && file) onChange({ url: "", file }); }}><FiUpload aria-hidden="true" /> {label} 파일 선택<input type="file" accept="image/jpeg,image/png,image/webp" disabled={disabled} onChange={(event) => { const file = event.target.files?.[0]; if (file) onChange({ url: "", file }); event.target.value = ""; }} /></label>
      {value.file && <span className="portfolio-file-name">{value.file.name} · 저장 시 업로드</span>}
    </div>
  </div>;
}
