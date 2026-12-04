import { feedback } from "@/app/lib/feedback";
import type { Collection, Post } from "@prisma/client";
import type { FetchFailure, FetchPage, FetchSuccess } from "./types";

export type CollectionOption = Pick<Collection, "id" | "slug"> & { updatedAt: string };
/** 폴더에 표시하는 공개 글의 제목, 이동 주소, 대표 이미지. 컬렉션 순서대로 최대 3개를 반환한다. */
export type CollectionPreviewPost = Pick<Post, "id" | "title" | "slug" | "thumbnail">;
export type CollectionFeedItem = CollectionOption & Pick<Collection, "title" | "thumbnail"> & {
  _count: { posts: number };
  previewPosts: CollectionPreviewPost[];
};

type CollectionDetailData = { title: string; items: CollectionItemType[] };
type CollectionPostsData = { title: string; items: Pick<Post, "id" | "title" | "slug">[] };
type CollectionFeedPage = FetchPage<CollectionFeedItem>;

export const fetchFeedCollections = async (
  cursor: string | undefined
): Promise<InfiniteResponse<CollectionFeedItem>> => {
  const baseUrl = process.env.NEXTAUTH_URL ?? ""; // undefined면 빈 문자열
  const search = new URLSearchParams();

  if (cursor) search.set("cursor", cursor);

  const url = `${baseUrl}/api/collections${
    search.toString() ? `?${search.toString()}` : ""
  }`;

  const res = await fetch(url);

  if (!res.ok) {
    return { ok: false, data: [], error: (await res.json().catch(() => null))?.error ?? feedback.unexpected };
  }

  const jsonData: CollectionFeedPage | FetchFailure = await res.json();

  if (!jsonData.ok) {
    return { ok: false, data: [], error: jsonData.error };
  }

  return jsonData;
};

/** 컬렉션 상세와 글 목록 요청에 같은 서버 캐시 태그를 사용한다. */
async function fetchCollection<T>(
  collectionId: string,
  mode?: "post"
): Promise<FetchSuccess<T>> {
  const baseUrl = process.env.NEXTAUTH_URL ?? "";
  const url = `${baseUrl}/api/collections/${collectionId}${mode ? `?mode=${mode}` : ""}`;
  const res = await fetch(url, {
    next: { revalidate: 600, tags: [`collections:${collectionId}`] },
  });

  const jsonData: FetchSuccess<T> | FetchFailure = await res.json();

  if (!jsonData.ok) {
    throw new Error(jsonData.error ?? feedback.unexpected);
  }

  return jsonData;
}

export const fetchCollectionDetail = (
  collectionId: string
): Promise<FetchSuccess<CollectionDetailData>> =>
  fetchCollection<CollectionDetailData>(collectionId);

export const fetchCollectionPostList = (
  collectionId: string
): Promise<FetchSuccess<CollectionPostsData>> =>
  fetchCollection<CollectionPostsData>(collectionId, "post");

export function fetchAllCollections(mode: "all"): Promise<FetchSuccess<CollectionOption[]>>;
export function fetchAllCollections(mode: "feed"): Promise<CollectionFeedPage>;
export function fetchAllCollections(
  mode: "all" | "feed"
): Promise<FetchSuccess<CollectionOption[]> | CollectionFeedPage>;
export async function fetchAllCollections(
  mode: "all" | "feed"
): Promise<FetchSuccess<CollectionOption[]> | CollectionFeedPage> {
  const baseUrl = process.env.NEXTAUTH_URL ?? ""; // undefined면 빈 문자열
  const search = new URLSearchParams();
  search.set("mode", mode);

  const url = `${baseUrl}/api/collections${
    search.toString() ? `?${search.toString()}` : ""
  }`;

  const res = await fetch(url);

  const jsonData: FetchSuccess<CollectionOption[]> | CollectionFeedPage | FetchFailure =
    await res.json();

  if (!jsonData.ok) {
    throw new Error(jsonData.error ?? feedback.unexpected);
  }

  return jsonData;
}
