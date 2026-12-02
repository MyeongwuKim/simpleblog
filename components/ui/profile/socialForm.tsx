"use client";
import { useState } from "react";
import { FaGithub, FaInstagram } from "react-icons/fa6";
import { RiNotionFill } from "react-icons/ri";
import { FiEdit2 } from "react-icons/fi";
import InputField from "../input/inputField";
import DefButton from "../buttons/defButton";
import { useProfileMutate } from "./query";
import { useUI } from "@/components/providers/uiProvider";

type SocialValues = { github: string; instagram: string; notion: string };
const socialFields = [
  { key: "github", label: "GitHub", icon: FaGithub },
  { key: "instagram", label: "Instagram", icon: FaInstagram },
  { key: "notion", label: "Notion", icon: RiNotionFill },
] as const;

/** 설정에서 각 소셜 주소와 등록 상태를 표시한다. 수정하면 입력창을 열고 기존 프로필 갱신 기능으로 저장한다. */
export default function SocialForm({ github, instagram, notion }: { github: string | null; instagram: string | null; notion: string | null }) {
  const [isEdit, setIsEdit] = useState(false);
  const values = { github: github ?? "", instagram: instagram ?? "", notion: notion ?? "" };
  return <section className="archive-settings-card" aria-labelledby="social-settings-title">
    <header className="archive-settings-heading"><div><h2 id="social-settings-title">소셜 설정</h2><p>프로필에 표시할 소셜 링크를 관리합니다.</p></div>
      {!isEdit && <button type="button" className="archive-settings-secondary" onClick={() => setIsEdit(true)}><FiEdit2 aria-hidden="true" /> 수정</button>}
    </header>
    {isEdit ? <EditSocialForm values={values} onConfirm={() => setIsEdit(false)} onCancel={() => setIsEdit(false)} /> : <div className="archive-social-list">
      {socialFields.map(({ key, label, icon: Icon }) => <div className="archive-social-row" key={key}>
        <span className="archive-social-icon"><Icon aria-hidden="true" /></span><div className="archive-social-value"><strong>{label}</strong><span>{values[key] || "미등록"}</span></div>
      </div>)}
    </div>}
  </section>;
}

/** 입력한 주소를 프로필 수정 mutation에 전달하고 기존 동작대로 읽기 모드로 돌아간다. */
function EditSocialForm({ values, onConfirm, onCancel }: { values: SocialValues; onConfirm: () => void; onCancel: () => void }) {
  const { openToast } = useUI();
  const [draft, setDraft] = useState(values);
  const { mutate } = useProfileMutate({ onErrorCallback: (error) => openToast(true, error.message, 1) });
  return <form id="sub-form" className="archive-settings-form" onSubmit={(event) => {
    event.preventDefault();
    mutate({ form: "social", github: draft.github || null, instagram: draft.instagram || null, notion: draft.notion || null });
    onConfirm();
  }}>
    {socialFields.map(({ key, label }) => <InputField key={key} label={label} size="md" type="text" value={draft[key]} onChange={(event) => setDraft((prev) => ({ ...prev, [key]: event.target.value }))} />)}
    <div className="archive-settings-form-actions"><button type="button" className="archive-settings-secondary" onClick={onCancel}>취소</button><DefButton type="submit" className="archive-settings-primary" btnColor="cyan" innerItem="저장" /></div>
  </form>;
}
