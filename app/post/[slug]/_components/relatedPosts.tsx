"use client";

import { useQuery } from "@tanstack/react-query";
import type { Image as PostImage, Post } from "@prisma/client";
import Image from "next/image";
import Link from "next/link";
import { fetchRelatedPosts } from "@/app/lib/fetchers/post";
import { formatRelativeTime, getDeliveryDomain } from "@/app/hooks/useUtil";
import { Skeleton } from "@/components/ui/skeleton";

type RelatedPost = Pick<Post, "id" | "slug" | "title" | "createdAt" | "thumbnail"> & { images: PostImage[] };

/** 현재 글을 제외한 글을 최대 4개 안내한다. 태그가 있으면 같은 태그로 좁히고, 결과가 없으면 영역을 숨긴다. 추가 페이지는 조회하지 않는다. */
export default function RelatedPosts({ postId, tags }: { postId: string; tags: string[] }) {
  const { data, isLoading } = useQuery<InfiniteResponse<RelatedPost>>({
    queryKey: ["relatedPosts", "recommendations", { postId, tags }],
    queryFn: () => fetchRelatedPosts(undefined, { excludeId: postId, tags }),
    staleTime: 5 * 60 * 1000,
  });
  const posts = data?.ok ? data.data.slice(0, 4) : [];
  if (!isLoading && posts.length === 0) return null;

  return (
    <section className="related-posts" aria-labelledby="related-posts-heading">
      <h2 id="related-posts-heading">함께 읽기</h2>
      <div className="related-post-grid">
        {isLoading ? [0, 1].map((key) => <div key={key} className="related-post-link" aria-hidden="true"><Skeleton className="h-4 w-3/4" /></div>)
          : posts.map((post) => <RelatedPostLink key={post.id} post={post} />)}
      </div>
    </section>
  );
}

/** 요약 없이 글 제목·작성일과 선택적인 작은 썸네일만 표시해 읽을 글로 이동한다. */
function RelatedPostLink({ post }: { post: RelatedPost }) {
  const thumbnail = post.thumbnail ?? post.images?.[0]?.imageId;
  return (
    <Link href={`/post/${post.slug}`} className="related-post-link">
      <div className="related-post-copy">
        <h3>{post.title}</h3>
        <time dateTime={new Date(post.createdAt).toISOString()}>{formatRelativeTime(post.createdAt)}</time>
      </div>
      {thumbnail && <div className="related-post-thumbnail">
        <Image fill src={getDeliveryDomain(thumbnail, "thumbnail")} alt="" sizes="64px" className="object-cover" />
      </div>}
    </Link>
  );
}
