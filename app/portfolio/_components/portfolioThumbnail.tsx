"use client";

import { memo, useState } from "react";
import Image from "next/image";
import { CLOUDFLARE_IMAGE_DELIVERY_BASE } from "@/app/hooks/useUtil";

/** 기존 Cloudflare 공개 원본만 thumbnail variant로 바꾼다. 사용자 파일·데모·기존 외부 이미지 주소는 그대로 유지한다. */
export function getPortfolioThumbnailSrc(src: string) {
  const prefix = `${CLOUDFLARE_IMAGE_DELIVERY_BASE}/`;
  return src.startsWith(prefix) && /^[a-f0-9-]{36}\/public$/i.test(src.slice(prefix.length)) ? src.replace(/\/public$/, "/thumbnail") : src;
}

/** 관리·수정 화면에서는 작은 이미지를 표시하고 variant 조회에 실패하면 원본으로 한 번 대체한다. 저장하는 원본 주소에는 영향을 주지 않는다. */
function PortfolioThumbnail({ src, alt, width, height }: { src: string; alt: string; width: number; height: number }) {
  const [failedThumbnail, setFailedThumbnail] = useState<string>();
  const thumbnail = getPortfolioThumbnailSrc(src);
  const preview = failedThumbnail === thumbnail ? src : thumbnail;
  return <Image src={preview} alt={alt} width={width} height={height} unoptimized loading="lazy" onError={() => { if (preview !== src) setFailedThumbnail(thumbnail); }} />;
}

export default memo(PortfolioThumbnail);
