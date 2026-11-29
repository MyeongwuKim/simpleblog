import { db } from "@/app/lib/db";
import type { PostDetailData } from "@/app/lib/fetchers/post";
import { unstable_cache } from "next/cache";

/** 글 상세 API와 공개 페이지에서 사용하는 본문, 이미지 크기, 태그를 조회한다. */
export async function getPostDetail(postId: string): Promise<PostDetailData | null> {
  const post = await db.post.findUnique({
    where: { id: postId },
    select: {
      id: true,
      title: true,
      content: true,
      isTemp: true,
      thumbnail: true,
      createdAt: true,
      slug: true,
      images: true,
      collectionId: true,
      collection: { select: { id: true, slug: true } },
      tag: { select: { body: true } },
    },
  });
  if (!post) return null;

  const thumbData = post.thumbnail
    ? await db.image.findUnique({
        where: { imageId: post.thumbnail },
        select: { width: true, height: true },
      })
    : null;

  return {
    ...post,
    createdAt: post.createdAt.toISOString(),
    images: post.images.map((image) => ({
      ...image,
      createdAt: image.createdAt.toISOString(),
    })),
    thumbData,
  };
}

/** 공개 페이지의 본문 조회는 글 수정 때 무효화하는 태그로 10분간 캐시한다. */
export function getCachedPostDetail(postId: string) {
  return unstable_cache(
    () => getPostDetail(postId),
    ["post-detail", postId],
    { revalidate: 600, tags: ["post", `post:${postId}`] }
  )();
}
