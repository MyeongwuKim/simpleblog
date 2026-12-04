import { feedback } from "@/app/lib/feedback";
import type { Collection, Image, Post, Tag } from "@prisma/client";
import type { FetchFailure, FetchPage, FetchSuccess } from "./types";

export type PostImageData = Omit<Image, "createdAt" | "cleanupPending"> & { createdAt: string };

export type PostListItemData = Pick<Post, "id" | "title" | "slug" | "preview" | "thumbnail"> & {
  createdAt: string;
  images: PostImageData[];
};

export type DraftPostData = Pick<Post, "id" | "title" | "slug" | "preview"> & {
  updatedAt: string;
};

export type PostLinkData = Pick<Post, "id" | "title" | "slug">;

type SiblingPostsData = {
  prev: PostLinkData | null;
  next: PostLinkData | null;
};

export type PostDetailData = Pick<
  Post,
  "id" | "title" | "content" | "isTemp" | "thumbnail" | "slug" | "collectionId"
> & {
  createdAt: string;
  images: PostImageData[];
  tag: Pick<Tag, "body">[];
  collection: Pick<Collection, "id" | "slug"> | null;
  thumbData: Pick<Image, "width" | "height"> | null;
};

type PostDetailResponse =
  | FetchSuccess<PostDetailData>
  | { ok: false; data?: null; error: string };

export interface FetchParams {
  excludeId?: string;
  tag?: string;
  tags?: string[];
  datetype?: string;
}

export async function fetchPosts(
  cursor: string | undefined,
  params: FetchParams
): Promise<InfiniteResponse<PostListItemData>> {
  const baseUrl = process.env.NEXTAUTH_URL ?? "";
  const search = new URLSearchParams();

  if (cursor) search.set("cursor", cursor);
  if (params.tag) search.set("tag", params.tag);
  if (params.datetype) search.set("datetype", params.datetype);

  const url = `${baseUrl}/api/post${
    search.toString() ? `?${search.toString()}` : ""
  }`;

  const res = await fetch(url);

  if (!res.ok) {
    return {
      ok: false,
      data: [],
      error: (await res.json().catch(() => null))?.error ?? feedback.unexpected,
      nextCursor: cursor,
    };
  }

  const jsonData: FetchPage<PostListItemData> = await res.json();
  return jsonData;
}

export const fetchTempPosts = async (
  cursor: string | undefined
): Promise<InfiniteResponse<DraftPostData>> => {
  const baseUrl = process.env.NEXTAUTH_URL ?? "";
  const search = new URLSearchParams();

  // ✅ cursor 있을 때만 붙임
  if (cursor) search.set("cursor", cursor);

  const url = `${baseUrl}/api/temp?${search.toString()}`;

  const res = await fetch(url);

  if (!res.ok) {
    return { ok: false, data: [], error: (await res.json().catch(() => null))?.error ?? feedback.unexpected };
  }

  const jsonData: FetchPage<DraftPostData> | FetchFailure = await res.json();

  if (!jsonData.ok) {
    return { ok: false, data: [], error: jsonData.error };
  }

  return jsonData;
};

export const fetchPostContentByPostId = async (
  postId: string
): Promise<PostDetailResponse> => {
  const baseUrl = process.env.NEXTAUTH_URL ?? ""; // undefined면 빈 문자열
  const url = `${baseUrl}/api/post/${postId}`;
  const res = await fetch(url, {
    next: { revalidate: 600, tags: ["post", `post:${postId}`] },
  });

  const jsonData: PostDetailResponse = await res.json();

  return jsonData;
};

export const fetchSiblingPost = async (
  postId: string
): Promise<FetchSuccess<SiblingPostsData>> => {
  const baseUrl = process.env.NEXTAUTH_URL ?? ""; // undefined면 빈 문자열
  const url = `${baseUrl}/api/post/${postId}/siblings`;

  const res = await fetch(url, {
    cache: "no-store",
  });

  const jsonData: FetchSuccess<SiblingPostsData> | FetchFailure = await res.json();

  if (!jsonData.ok) {
    throw new Error(jsonData.error ?? feedback.unexpected);
  }

  return jsonData;
};

export async function fetchRelatedPosts(
  cursor?: string,
  params: FetchParams = {},
  fail?: string
): Promise<InfiniteResponse<PostListItemData>> {
  const query = new URLSearchParams();

  params.tags?.forEach((t) => query.append("tags", t));

  if (cursor) query.set("cursor", cursor);

  if (fail) query.set("fail", fail);

  const url = `/api/post/${params.excludeId}/related${
    query.toString() ? `?${query.toString()}` : ""
  }`;
  const res = await fetch(url, {
    cache: "no-store",
  });

  if (!res.ok) {
    return {
      ok: false,
      data: [],
      error: (await res.json().catch(() => null))?.error ?? feedback.unexpected,
      nextCursor: cursor,
    };
  }

  const jsonData: FetchPage<PostListItemData> = await res.json();
  return jsonData;
}
