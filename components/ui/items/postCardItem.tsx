"use client";

import { formatRelativeTime, getDeliveryDomain } from "@/app/hooks/useUtil";
import type { PostListItemData } from "@/app/lib/fetchers/post";
import Image from "next/image";
import Link from "next/link";
import React from "react";
import { FiArrowUpRight } from "react-icons/fi";

/** 실제 썸네일을 표지로 사용하고, 제목·요약·작성일로 아카이브 카드를 구성한다. 이미지가 없는 글은 텍스트 카드로 표시한다. */
function PostCardItem({ createdAt, preview, thumbnail, title, slug, images }: PostListItemData) {
  const imageSrc = thumbnail ?? images?.[0]?.imageId;
  return (
    <Link href={`/post/${slug}`} className="post-list-item" data-image={Boolean(imageSrc)}>
      {imageSrc && (
        <div className="post-list-thumbnail">
          <Image fill src={getDeliveryDomain(imageSrc, "thumbnail")} alt=""
            sizes="(max-width: 600px) 88vw, (max-width: 1000px) 42vw, 400px" className="object-cover" />
        </div>
      )}
      <div className="post-list-copy">
        <h2>{title}</h2>
        {preview && <p>{preview}</p>}
        <div className="archive-card-footer">
          <time dateTime={new Date(createdAt).toISOString()} suppressHydrationWarning>{formatRelativeTime(createdAt)}</time>
          <FiArrowUpRight aria-hidden="true" />
        </div>
      </div>
    </Link>
  );
}

export default React.memo(PostCardItem);
