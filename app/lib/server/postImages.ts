import type { Prisma } from "@prisma/client";

export class UnavailablePostImageError extends Error {
  constructor() {
    super("사용할 수 없는 이미지가 있습니다. 이미지를 다시 올려주세요.");
    this.name = "UnavailablePostImageError";
  }
}

/**
 * 본문과 썸네일에 쓰이는 이미지의 연결 조건을 만든다.
 * 글 저장 트랜잭션 안에서 등록 여부와 삭제 대기 상태를 확인한다.
 */
export async function getPostImageConnections(
  tx: Prisma.TransactionClient,
  bodyImageIds: string[],
  thumbnail: string | null
) {
  const imageIds = new Set(bodyImageIds);
  if (thumbnail) imageIds.add(thumbnail);
  if (imageIds.size === 0) return [];

  const images = await tx.image.findMany({
    where: { imageId: { in: [...imageIds] } },
    select: { imageId: true, cleanupPending: true },
  });
  if (images.length !== imageIds.size || images.some((image) => image.cleanupPending)) {
    throw new UnavailablePostImageError();
  }

  return [...imageIds].map((imageId) => ({ imageId }));
}
