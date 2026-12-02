"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import DefButton from "../buttons/defButton";
import { FiUser, FiEdit2 } from "react-icons/fi";
import {
  getCloudflareImageErrorMessage,
  getDeliveryDomain,
  timeStamp,
} from "@/app/hooks/useUtil";
import { useUI } from "@/components/providers/uiProvider";
import InputField from "../input/inputField";
import { useProfileMutate } from "./query";

const MAX_IMAGE_FILE_BYTES = 10 * 1024 * 1024;

/** 프로필 사진, 제목, 한 줄 소개를 표시하고 기존 업로드·편집·저장 동작을 제공한다. */
export default function IntroCard({
  title,
  pImg,
  introduce,
}: {
  title: string | undefined;
  pImg: string | null;
  introduce: string | undefined;
}) {
  const { openToast } = useUI();
  const [isEdit, setIsEdit] = useState(false);
  const [profileImg, setProfileImg] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { mutate } = useProfileMutate({
    onSuccessCallback: (result) => {
      setUploading(false);
      if (result?.data?.profileImg) {
        setProfileImg(getDeliveryDomain(result.data.profileImg, "thumbnail"));
      }
    },
    onErrorCallback: (error) => {
      openToast(true, error.message, 1);
      setUploading(false);
    },
  });

  useEffect(() => {
    if (pImg) {
      setProfileImg(getDeliveryDomain(pImg, "thumbnail"));
    }
  }, [pImg]);

  const renderMap = {
    edit: (
      <EditIntro
        _title={title || ""}
        _intro={introduce || ""}
        onCancel={() => setIsEdit(false)}
        onConfirm={({ title, intro }) => {
          mutate({ form: "intro", title, introduce: intro });
          setIsEdit(false);
        }}
      />
    ),
    read: (
      <ReadIntro
        title={title || ""}
        intro={introduce || ""}
        onEdit={() => setIsEdit(true)}
      />
    ),
  };

  const handleUploadClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleRemove = useCallback(async () => {
    if (pImg) {
      fetch(`/api/upload?id=${pImg}`, {
        method: "DELETE",
      });
      if (fileInputRef.current) fileInputRef.current.value = "";
      mutate({ form: "profileimg", profileImg: null });
      setProfileImg(null);
    }
  }, [mutate, pImg]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > MAX_IMAGE_FILE_BYTES) {
        openToast(
          true,
          "파일 용량이 너무 큽니다. 10MB 이하 이미지로 업로드해주세요.",
          1
        );
        return;
      }
      // ✅ 미리보기
      const previewUrl = URL.createObjectURL(file);
      setProfileImg(previewUrl);
      setUploading(true);

      if (process.env.NEXT_PUBLIC_DEMO) {
        const randomImg = `https://picsum.photos/seed/${Date.now()}/600/400`;
        setProfileImg(randomImg);
        mutate({ profileImg: randomImg, form: "profileimg" });
        return;
      }
      try {
        const uploadMeta = await (
          await fetch(`/api/upload`, { method: "POST" })
        ).json();
        if (!uploadMeta?.ok || !uploadMeta?.uploadURL) {
          throw new Error(uploadMeta?.error ?? "이미지 업로드 URL 생성에 실패하였습니다.");
        }

        const form = new FormData();
        form.append(
          "file",
          file as File,
          `${process.env.NODE_ENV}_simpleblog_profile_${timeStamp()}`
        );

        const uploadRes = await fetch(uploadMeta.uploadURL, {
          method: "POST",
          body: form,
        });
        const uploadJson = await uploadRes.json();
        const id = uploadJson?.result?.id as string | undefined;
        if (!uploadRes.ok || !id) {
          throw new Error(
            uploadJson?.errors?.[0]?.message ??
              "Cloudflare 이미지 업로드에 실패하였습니다."
          );
        }

        if (pImg)
          fetch(`/api/upload?id=${pImg}`, {
            method: "DELETE",
          });

        mutate({ profileImg: id, form: "profileimg" });
      } catch (e: unknown) {
        setUploading(false);
        openToast(true, getCloudflareImageErrorMessage(e), 1);
      }
    }
  };

  return (
    <section className="archive-settings-card" aria-labelledby="profile-settings-title">
      <header className="archive-settings-heading"><div><h2 id="profile-settings-title">프로필</h2><p>게시글 목록에 표시되는 작성자 정보입니다.</p></div></header>
      <div className="archive-profile-editor">
        <div className="archive-profile-photo">
          <div className="archive-profile-preview">
            {profileImg ? <Image src={profileImg} alt="프로필 사진" fill sizes="112px" className="object-cover" />
              : uploading ? <span>업로드 중...</span> : <FiUser aria-hidden="true" />}
          </div>
          <div className="archive-profile-photo-actions">
            <DefButton className="archive-settings-primary" btnColor="cyan" innerItem={uploading ? "업로드 중" : "이미지 업로드"} onClickEvt={handleUploadClick} disabled={uploading} />
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
            <button type="button" className="archive-settings-secondary" onClick={handleRemove} disabled={uploading || !profileImg}>이미지 제거</button>
          </div>
        </div>
        <div className="archive-profile-fields">{isEdit ? renderMap.edit : renderMap.read}</div>
      </div>
    </section>
  );
}

function EditIntro({
  onConfirm,
  onCancel,
  _intro,
  _title,
}: {
  onConfirm: ({ title, intro }: { title: string; intro: string }) => void;
  onCancel: () => void;
  _title: string;
  _intro: string;
}) {
  const [title, setTitle] = useState<string>(_title);
  const [intro, setIntro] = useState<string>(_intro);

  return <div className="archive-settings-form">
    <InputField label="블로그 제목" size="md" type="text" maxLength={30} value={title} onChange={(e) => setTitle(e.target.value)} />
    <InputField label="한 줄 소개" size="md" type="text" maxLength={200} value={intro} onChange={(e) => setIntro(e.target.value)} />
    <div className="archive-settings-form-actions"><button type="button" className="archive-settings-secondary" onClick={onCancel}>취소</button><DefButton className="archive-settings-primary" btnColor="cyan" innerItem="저장" onClickEvt={() => onConfirm({ title, intro })} /></div>
  </div>;
}

function ReadIntro({
  onEdit,
  intro,
  title,
}: {
  onEdit: () => void;
  title: string;
  intro: string;
}) {
  return <div className="archive-profile-read">
    <div><span className="archive-setting-label">블로그 제목</span><h3>{title || "등록된 제목이 없습니다."}</h3></div>
    <div><span className="archive-setting-label">한 줄 소개</span><p>{intro || "등록된 소개가 없습니다."}</p></div>
    <button type="button" className="archive-settings-secondary" onClick={onEdit}><FiEdit2 aria-hidden="true" /> 수정</button>
  </div>;
}
