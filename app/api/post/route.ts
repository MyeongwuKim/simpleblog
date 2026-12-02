import { db } from "@/app/lib/db";
import { getPostImageConnections, UnavailablePostImageError } from "@/app/lib/server/postImages";
import { getFirstPostsPage, getPostsPage } from "@/app/lib/server/postList";
import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { CollectionItem, Image, Prisma } from "@prisma/client";

export async function GET(req: NextRequest) {
  try {
    const cursor = req.nextUrl.searchParams.get("cursor") ?? undefined;
    const tag = req.nextUrl.searchParams.get("tag") ?? "all";
    const datetype = req.nextUrl.searchParams.get("datetype") ?? "all";

    const page = cursor
      ? await getPostsPage({ cursor, tag, datetype })
      : await getFirstPostsPage(tag, datetype);

    return NextResponse.json(page);
  } catch (e) {
    console.error("❌ GET /api/posts 에러:", e);
    if (e instanceof Error) {
      return NextResponse.json(
        { ok: false, error: e.message },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { ok: false, error: "Unknown error" },
      { status: 500 }
    );
  }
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

  const first = items.reduce((a, b) =>
    (a.order ?? 0) < (b.order ?? 0) ? a : b
  );

  const post = await tx.post.findUnique({
    where: { id: first.postId },
    select: { thumbnail: true },
  });

  await tx.collection.update({
    where: { id: collectionId },
    data: { thumbnail: post?.thumbnail ?? null },
  });
}

async function createUniqueSlugOutsideTx(base: string) {
  let slug = base;
  while (true) {
    const exists = await db.post.findUnique({ where: { slug } });
    if (!exists) return slug;
    slug = `${base}-${Math.random().toString(36).slice(2, 9)}`;
  }
}

/* ================== collection sync ================== */

async function syncPostCollection({
  tx,
  postId,
  nextCollectionId,
}: {
  tx: Prisma.TransactionClient;
  postId: string;
  nextCollectionId: string;
}) {
  const col = await tx.collection.findUnique({
    where: { id: nextCollectionId },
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
    where: { id: nextCollectionId },
    data: {
      items: { set: items },
      updatedAt: new Date(),
    },
  });

  const post = await tx.post.update({
    where: { id: postId },
    data: { collectionId: nextCollectionId },
  });

  await updateCollectionThumbnailByItems(tx, nextCollectionId, items);
  return post;
}

/* ================== POST ================== */

/** 새 글을 저장하고, 컬렉션을 연결했다면 연결이 반영된 글을 반환한다. */
export const POST = async (req: NextRequest) => {
  const jsonData = await req.json();
  const {
    content,
    tag,
    title,
    images,
    preview,
    thumbnail,
    isTemp,
    slug,
    collection,
  } = jsonData as PostType & { images: Image[] };

  try {
    // ✅ slug 유니크 처리: 트랜잭션 밖
    const finalSlug = await createUniqueSlugOutsideTx(slug);

    const result = await db.$transaction(
      async (tx) => {
        const imageConnections = await getPostImageConnections(tx, images.map((image) => image.imageId), thumbnail);
        const post = await tx.post.create({
          data: {
            content,
            title,
            preview,
            thumbnail,
            isTemp,
            slug: finalSlug,
            images: {
              connect: imageConnections,
            },
          },
        });

        if (thumbnail) {
          await tx.image.update({
            where: { imageId: thumbnail },
            data: { isThumb: true },
          });
        }

        // ✅ tag upsert 병렬
        const tags = (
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
                  posts: { connect: { id: post.id } },
                },
              })
            )
          )
        ).filter((t) => !t.isTemp);

        // collection attach (정식 글만)
        if (collection && !post.isTemp) {
          const collectionId = (
            await tx.collection.findUnique({
              where: { slug: collection.slug },
              select: { id: true },
            })
          )?.id;

          if (collectionId) {
            const linkedPost = await syncPostCollection({
              tx,
              postId: post.id,
              nextCollectionId: collectionId,
            });
            return { post: linkedPost, tags };
          }
        }

        return { post, tags };
      },
      { timeout: 10000 }
    );

    revalidateTag("posts");
    if (result.post.collectionId) {
      revalidateTag(`collections:${result.post.collectionId}`);
    }

    return NextResponse.json({
      ok: true,
      data: {
        post: result.post,
        tag: result.tags,
      },
    });
  } catch (e) {
    if (e instanceof UnavailablePostImageError) {
      return NextResponse.json({ ok: false, error: e.message }, { status: 409 });
    }
    console.error(e);
    return NextResponse.json(
      { ok: false, error: "Post create failed" },
      { status: 500 }
    );
  }
};
