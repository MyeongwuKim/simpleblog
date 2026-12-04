import { v4 as uuid } from "uuid";
import { getCloudflareImageErrorMessage, timeStamp } from "@/app/hooks/useUtil";
import type { PostImageData } from "./post";
import type { FetchFailure, FetchSuccess } from "./types";

const MAX_IMAGE_FILE_BYTES = 10 * 1024 * 1024;

function readImageSize(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => reject(new Error("이미지 크기를 읽을 수 없습니다."));
    image.src = url;
  });
}

async function registerDemoImage(imageId: string) {
  const response = await fetch("/api/image", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ imageId }),
  });
  const result: FetchSuccess<PostImageData> | FetchFailure = await response.json();
  if (!result.ok) throw new Error(result.error);
  if (!response.ok) throw new Error("이미지 정보 등록에 실패하였습니다.");
  return result.data;
}

/**
 * 10MB 이하 파일의 ID와 크기를 먼저 DB에 기록하고, Cloudflare 전송이 끝나면 기록을 반환한다.
 * onPreview에 전달한 임시 URL은 요청이 끝날 때 해제한다. 데모에서는 샘플 이미지 주소만 등록한다.
 */
export async function uploadPostImage(file: File, onPreview: (url: string) => void): Promise<PostImageData> {
  if (file.size > MAX_IMAGE_FILE_BYTES) throw new Error("이미지는 10MB 이하로 선택해 주세요.");

  const previewUrl = URL.createObjectURL(file);
  try {
    onPreview(previewUrl);

    if (process.env.NEXT_PUBLIC_DEMO) {
      const imageId = `https://picsum.photos/seed/${uuid()}/600/400`;
      return await registerDemoImage(imageId);
    }

    const size = await readImageSize(previewUrl);
    const uploadResponse = await fetch("/api/upload?scope=post", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(size),
    });
    const uploadMeta: {
      ok?: boolean;
      uploadURL?: string;
      image?: PostImageData;
      error?: string;
    } = await uploadResponse.json();
    if (!uploadResponse.ok || !uploadMeta.ok || !uploadMeta.uploadURL || !uploadMeta.image) {
      throw new Error(uploadMeta.error ?? "이미지 업로드 URL 생성에 실패하였습니다.");
    }

    const form = new FormData();
    form.append("file", file, `${process.env.NODE_ENV}_simpleblog_${timeStamp()}`);
    const cloudflareResponse = await fetch(uploadMeta.uploadURL, { method: "POST", body: form });
    const uploaded: { result?: { id?: string }; errors?: { message?: string }[] } = await cloudflareResponse.json();
    const imageId = uploaded.result?.id;
    if (!cloudflareResponse.ok || !imageId || imageId !== uploadMeta.image.imageId) {
      throw new Error(getCloudflareImageErrorMessage(uploaded.errors?.[0]?.message));
    }

    return uploadMeta.image;
  } finally {
    URL.revokeObjectURL(previewUrl);
  }
}
