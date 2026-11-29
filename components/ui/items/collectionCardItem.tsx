"use client";

import { formatRelativeTime, getDeliveryDomain } from "@/app/hooks/useUtil";
import type { CollectionFeedItem } from "@/app/lib/fetchers/collections";
import Image from "next/image";
import Link from "next/link";
import React from "react";
import { FiArrowUpRight, FiLayers } from "react-icons/fi";

/** 실제 썸네일과 제목·글 개수로 컬렉션 묶음을 표시한다. 표지가 없으면 중립적인 묶음 아이콘을 표시한다. */
function CollectionCardItem({ updatedAt, slug, title, thumbnail, _count: { posts } }: CollectionFeedItem) {
  return (
    <Link href={`/collections/${slug}`} className="collection-card">
      <div className="collection-cover">
        {thumbnail ? <Image fill src={getDeliveryDomain(thumbnail, "thumbnail")} alt=""
          sizes="(max-width: 600px) calc(100vw - 40px), (max-width: 900px) 45vw, 406px" className="object-cover" />
          : <FiLayers aria-hidden="true" className="collection-cover-placeholder" />}
      </div>
      <div className="collection-card-title"><h2>{title}</h2><FiArrowUpRight aria-hidden="true" /></div>
      <div className="collection-card-meta"><span><FiLayers aria-hidden="true" />{posts}개의 글</span><time dateTime={new Date(updatedAt).toISOString()}>업데이트 {formatRelativeTime(updatedAt)}</time></div>
    </Link>
  );
}

export default React.memo(CollectionCardItem);
