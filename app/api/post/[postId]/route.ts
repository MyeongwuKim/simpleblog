import { getServerSession } from "next-auth";
import { authOptions } from "@/app/lib/authOptions";
import { feedback } from "@/app/lib/feedback";
import { apiFailure, apiServerFailure, apiSuccess } from "@/app/lib/server/apiResponse";
import { db } from "@/app/lib/db";
import { getPostDetail } from "@/app/lib/server/postDetail";
import { getPostImageConnections, UnavailablePostImageError } from "@/app/lib/server/postImages";
import { CollectionItem, Image, Prisma, Tag } from "@prisma/client";
import { NextResponse, NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { revalidateTag } from "next/cache";

type PostRouteContext = {
  params: Promise<{ postId: string }>;
};

/* ---------------- util ---------------- */

function reindexItems(items: CollectionItem[]) {
  return [...items]
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((it, idx) => ({ ...it, order: idx }));
}

async function updateCollectionThumbnailByItems(
  tx: Prisma.TransactionClient,
  collectionId: string,
  items: CollectionItem[]
) {
  if (items.length === 0) {
    await tx.collection.update({
      where: { id: collectionId },
      data: { thumbnail: null },
    });
    return;
  }

  const first = [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))[0];

  const post = await tx.post.findUnique({
    where: { id: first.postId },
    select: { thumbnail: true },
  });

  await tx.collection.update({
    where: { id: collectionId },
    data: { thumbnail: post?.thumbnail ?? null },
  });
}

/** 컬렉션 이동·해제를 저장하고, 글에 최종 반영된 컬렉션 ID를 반환한다. */
async function syncPostCollection({
  tx,
  postId,
  previousCollectionId,
  nextCollectionId,
}: {
  tx: Prisma.TransactionClient;
  postId: string;
  previousCollectionId: string | null;
  nextCollectionId: string | null;
}): Promise<string | null> {
  if (previousCollectionId === nextCollectionId) return nextCollectionId;

  const detach = async (collectionId: string) => {
    const col = await tx.collection.findUnique({
      where: { id: collectionId },
      select: { items: true },
    });
    if (!col) return;

    const items = reindexItems(col.items.filter((it) => it.postId !== postId));

    await tx.collection.update({
      where: { id: collectionId },
      data: { items: { set: items }, updatedAt: new Date() },
    });

    await updateCollectionThumbnailByItems(tx, collectionId, items);
  };

  const attach = async (collectionId: string) => {
    const col = await tx.collection.findUnique({
      where: { id: collectionId },
      select: { items: true },
    });
    if (!col) throw new Error("Collection not found");

    const base = col.items.filter((it) => it.postId !== postId);
    const nextOrder =
      base.length === 0 ? 0 : Math.max(...base.map((it) => it.order ?? 0)) + 1;

    const items: CollectionItem[] = [
      ...base,
      { postId, order: nextOrder, createdAt: new Date() },
    ];

    await tx.collection.update({
      where: { id: collectionId },
      data: { items: { set: items }, updatedAt: new Date() },
    });

    await updateCollectionThumbnailByItems(tx, collectionId, items);
  };

  if (previousCollectionId) await detach(previousCollectionId);
  if (nextCollectionId) await attach(nextCollectionId);

  const post = await tx.post.update({
    where: { id: postId },
    data: { collectionId: nextCollectionId },
    select: { collectionId: true },
  });

  return post.collectionId;
}

/* ---------------- GET ---------------- */

export const GET = async (
  req: NextRequest,
  { params }: PostRouteContext
) => {
  const { postId } = await params;

  if (!ObjectId.isValid(postId)) {
    return apiFailure(400, "글 ID가 올바르지 않습니다.", { data: null });
  }

  try {
    const postData = await getPostDetail(postId);
    if (!postData) {
      return apiFailure(404, "존재하지 않는 글입니다.", { data: null });
    }
    if (postData.isTemp && process.env.NEXT_PUBLIC_DEMO !== "true" && !await getServerSession(authOptions)) {
      return apiFailure(404, "존재하지 않는 글입니다.", { data: null });
    }
    return NextResponse.json({ ok: true, data: postData }, postData.isTemp ? { headers: { "Cache-Control": "private, no-store" } } : undefined);
  } catch (e) {
    return apiServerFailure("글을 불러오지 못했습니다.", e);
  }
};

/** 글 수정과 컬렉션 연결 변경을 함께 저장하고, 목록 갱신에 쓰는 변경 전후의 컬렉션 ID를 반환한다. */
export const POST = async (
  req: NextRequest,
  { params }: PostRouteContext
) => {
  const { postId } = await params;
  const jsonData = await req.json().catch(() => null);
  if (!jsonData || typeof jsonData !== "object" || Array.isArray(jsonData)) return apiFailure(400, "요청 형식이 올바르지 않습니다.");

  const {
    content,
    tag,
    title,
    images,
    preview,
    thumbnail,
    isTemp,
    createdAt,
    collection,
  } = jsonData as PostType & {
    createdAt: Date;
    images: Image[];
  };

  try {
    const result = await db.$transaction(
      async (tx) => {
        const imageConnections = await getPostImageConnections(tx, images.map((image) => image.imageId), thumbnail);

        // 이전 썸네일도 본문에 남아 있으면 새 연결 목록에 포함된다.
        await tx.image.updateMany({
          where: { postId, isThumb: true, ...(thumbnail && { imageId: { not: thumbnail } }) },
          data: { isThumb: false },
        });

        const post = await tx.post.update({
          where: { id: postId },
          data: {
            content,
            title,
            preview,
            isTemp,
            thumbnail,
            ...(createdAt ? { createdAt } : {}),
            images: {
              set: [],
              connect: imageConnections,
            },
          },
          include: { images: true },
        });

        if (thumbnail) {
          await tx.image.update({
            where: { imageId: thumbnail },
            data: { isThumb: true },
          });
        }

        // tags (병렬)
        const tags: Tag[] = (
          await Promise.all(
            tag.map((body) =>
              tx.tag.upsert({
                where: { body },
                create: {
                  body,
                  isTemp: post.isTemp,
                  posts: { connect: { id: post.id } },
                },
                update: {
                  ...(post.isTemp === false ? { isTemp: false } : {}),
                  posts: { connect: { id: post.id } },
                },
              })
            )
          )
        ).filter((t) => !t.isTemp);

        const collectionId = collection
          ? (
              await tx.collection.findUnique({
                where: { slug: collection.slug },
                select: { id: true },
              })
            )?.id ?? null
          : null;

        const previousCollectionId = post.collectionId;
        const savedCollectionId = await syncPostCollection({
          tx,
          postId,
          previousCollectionId,
          nextCollectionId: collectionId,
        });

        return {
          post: { ...post, collectionId: savedCollectionId },
          tags,
          previousCollectionId,
        };
      },
      { timeout: 15000 }
    );

    revalidateTag(`post:${postId}`);
    revalidateTag(`posts`);

    const collectionIds = new Set([result.previousCollectionId, result.post.collectionId]);
    for (const collectionId of collectionIds) {
      if (collectionId) revalidateTag(`collections:${collectionId}`);
    }

    return apiSuccess({
      data: {
        post: result.post,
        tag: result.tags,
        previousCollectionId: result.previousCollectionId,
      },
    }, result.post.isTemp ? feedback.draftSaved : createdAt ? feedback.postCreated : feedback.postUpdated);
  } catch (e) {
    if (e instanceof UnavailablePostImageError) {
      return apiFailure(409, e.message);
    }
    return apiServerFailure("글을 수정하지 못했습니다.", e);
  }
};

/** 글과 태그를 정리하고, 연결된 이미지는 정리 작업에서 삭제를 재시도할 수 있게 남겨 둔다. */
export const DELETE = async (
  req: NextRequest,
  { params }: PostRouteContext
) => {
  const { postId } = await params;

  try {
    const result = await db.$transaction(async (tx) => {
      // 글을 먼저 삭제하면 이미지 기록도 지워져 Cloudflare 삭제를 재시도할 수 없다.
      const images = await tx.image.findMany({ where: { postId } });
      if (images.length > 0) {
        await tx.image.updateMany({
          where: { postId },
          data: { postId: null, isThumb: false },
        });
      }
      const deletedPost = await tx.post.delete({
        where: { id: postId },
        select: { id: true, tagIds: true, isTemp: true },
      });

      const tags: Tag[] = [];
      // 2. 태그별로 postIds 갱신
      for (const tagId of deletedPost.tagIds) {
        const tag = await tx.tag.findUnique({ where: { id: tagId } });

        if (!tag) continue;

        const newPostIds = tag.postIds.filter((pid) => pid !== deletedPost.id);

        let removeTag;
        if (newPostIds.length === 0) {
          // 연결된 post 없으면 태그 삭제
          removeTag = await tx.tag.delete({ where: { id: tagId } });
        } else {
          // 남은 postIds 업데이트
          removeTag = await tx.tag.update({
            where: { id: tagId },
            data: { postIds: { set: newPostIds } },
          });
        }
        tags.push(removeTag);
      }
      return {
        deletedPost: { id: deletedPost.id, tagIds: deletedPost.tagIds, images },
        isTemp: deletedPost.isTemp,
        tags,
      };
    });
    revalidateTag(`posts`);

    return apiSuccess({
      data: {
        post: result.deletedPost,
        tag: result.tags,
      },
    }, result.isTemp ? feedback.draftDeleted : feedback.postDeleted);
  } catch (e: unknown) {
    return apiServerFailure("글을 삭제하지 못했습니다.", e);
  }
};
