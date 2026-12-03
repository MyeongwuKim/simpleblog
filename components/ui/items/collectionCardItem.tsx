"use client";

import { formatRelativeTime, getDeliveryDomain } from "@/app/hooks/useUtil";
import type { CollectionFeedItem } from "@/app/lib/fetchers/collections";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useMemo } from "react";
import { preload } from "react-dom";
import { FiArrowUpRight, FiLayers } from "react-icons/fi";

const Folder = dynamic(() => import("@/components/ui/vendor/react-bits/Folder"), {
  ssr: false,
  loading: () => <FiLayers aria-hidden="true" className="collection-cover-placeholder" />,
});
const colors = ["#8f9cc9", "#a0ac8e", "#c8a38b", "#a7a0cf"];

/** 컬렉션 순서대로 실제 글의 썸네일과 제목을 종이에 표시한다. 첫 행은 폴더 모듈이 준비되기 전부터 이미지를 요청한다. 문서를 선택하면 해당 글, 폴더 또는 제목을 선택하면 전체 글 목록으로 이동한다. */
function CollectionCardItem({ updatedAt, slug, title, previewPosts = [], _count: { posts }, preloadPreview = false }: CollectionFeedItem & { preloadPreview?: boolean }) {
  const router = useRouter();
  const href = `/collections/${slug}`;
  const color = colors[Array.from(title).reduce((sum, character) => sum + character.charCodeAt(0), 0) % colors.length];
  if (preloadPreview) {
    for (const post of previewPosts) {
      if (post.thumbnail) preload(getDeliveryDomain(post.thumbnail, "thumbnail"), { as: "image" });
    }
  }
  const items = useMemo(() => previewPosts.length ? previewPosts.map((post) => ({
    content: <div className="collection-paper">
      {post.thumbnail && <div className="collection-paper-image">
        <Image src={getDeliveryDomain(post.thumbnail, "thumbnail")} alt="" width={240} height={156} unoptimized loading={preloadPreview ? "eager" : "lazy"}
          onError={(event) => { event.currentTarget.style.display = "none"; }} />
      </div>}
      <span className="collection-paper-title">{post.title}</span>
    </div>,
  })) : [{ title, description: posts ? `${posts}개의 글 보기` : "아직 작성된 글이 없습니다." }], [previewPosts, title, posts, preloadPreview]);

  return (
    <article className="collection-card studio-collection-card">
      <div className="collection-cover studio-collection-cover">
        <span className="archive-folder-count"><FiLayers aria-hidden="true" /> {posts}개의 글</span>
        <Folder
          items={items}
          label={title.length > 15 ? `${title.slice(0, 15)}…` : title}
          color={color}
          paperColor="#fbfbfd"
          variant="matte"
          layout="spread"
          openOn="hover"
          size={0.91}
          theme="light"
          draggable={false}
          zoomOnClick={false}
          intro={false}
          tilt={0.15}
          bounce={0.12}
          folderAriaLabel={`${title} 컬렉션 전체 보기`}
          onFolderClick={() => router.push(href)}
          onItemClick={(_, index) => router.push(previewPosts[index] ? `/post/${previewPosts[index].slug}` : href)}
        />
      </div>
      <Link href={href} className="collection-card-title"><h2>{title}</h2><FiArrowUpRight aria-hidden="true" /></Link>
      <div className="collection-card-meta"><time dateTime={new Date(updatedAt).toISOString()} suppressHydrationWarning>업데이트 {formatRelativeTime(updatedAt)}</time></div>
    </article>
  );
}

export default React.memo(CollectionCardItem);
