"use client";

import { formatRelativeTime, getDeliveryDomain } from "@/app/hooks/useUtil";
import type { PostListItemData } from "@/app/lib/fetchers/post";
import Image from "next/image";
import Link from "next/link";
import React from "react";

/** 제목·요약·작성일로 글을 소개한다. 대표 이미지나 첫 첨부 이미지가 있을 때만 우측 썸네일을 표시한다. */
function PostCardItem({ createdAt, preview, thumbnail, title, slug, images }: PostListItemData) {
  const imageSrc = thumbnail ?? images?.[0]?.imageId;
  return (
    <Link href={`/post/${slug}`} className="post-list-item">
      <div className="post-list-copy">
        <h2>{title}</h2>
        {preview && <p>{preview}</p>}
        <time dateTime={new Date(createdAt).toISOString()} suppressHydrationWarning>
          {formatRelativeTime(createdAt)}
        </time>
      </div>
      {imageSrc && (
        <div className="post-list-thumbnail">
          <Image fill src={getDeliveryDomain(imageSrc, "thumbnail")} alt=""
            sizes="(max-width: 600px) 84px, 136px" className="object-cover" />
        </div>
      )}
    </Link>
  );
}

export default React.memo(PostCardItem);
