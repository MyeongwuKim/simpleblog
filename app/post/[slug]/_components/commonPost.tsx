"use client";
import { feedback } from "@/app/lib/feedback";
import { requestMutation } from "@/app/lib/fetchers/mutation";

import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  InfiniteData,
  UseMutateFunction,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Collection, Image as ImageType, Tag } from "@prisma/client";
import { formateDate, getDeliveryDomain } from "@/app/hooks/useUtil";
import { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import PostMarkdown from "@/components/write/reactMD";

import {
  fetchSiblingPost,
  type PostImageData,
  type PostLinkData,
  type PostListItemData,
} from "@/app/lib/fetchers/post";
import { postDetailQuery, postListKey } from "@/app/lib/queries/post";

import { useSession } from "next-auth/react";

import Image from "next/image";
import { FiArrowLeft } from "react-icons/fi";
import { useUI } from "@/components/providers/uiProvider";
import PostSkeleton from "@/components/ui/skeleton";
import RelatedPosts from "./relatedPosts";
import PostActions from "./postActions";
import FooterItem from "@/components/ui/items/postFooterItem";
import ReadingProgress from "./readingProgress";
import PostCollectionNav from "./postCollectionNav";

const PostSide = dynamic(() => import("./postSide"), {
  ssr: false,
  loading: () => null,
});

interface CommonPostProps {
  postId: string;
  /** 페이지가 조회한 현재 컬렉션 연결. null이면 컬렉션 목록을 표시하지 않는다. */
  collection: Pick<Collection, "id" | "slug"> | null;
}

/** 글 본문과 인접 글을 조회하고, 페이지에서 받은 연결로 컬렉션 목록을 표시한다. */
export default function CommonPost({ postId, collection }: CommonPostProps) {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const route = useRouter();
  const { openToast } = useUI();
  const hasTrackedViewRef = useRef(false);
  const postQuery = postDetailQuery(postId);
  /** 삭제 성공 시 기본 목록과 필터 목록의 모든 캐시 페이지에서 글을 제거한다. */
  const { mutate, isPending } = useMutation<
    QueryResponse<{ tag: Tag[] }>,
    Error
  >({
    mutationFn: async () => {
      return requestMutation(`/api/post/${postId}`, {
        method: "DELETE",
      });
    },
    onSuccess: async (res) => {
      const postLists = { queryKey: postListKey() };
      // 삭제 전에 시작한 목록 요청이 끝나도 제거한 글이 캐시에 다시 들어오지 않게 한다.
      await queryClient.cancelQueries(postLists);
      queryClient.setQueriesData<InfiniteData<InfiniteResponse<PostListItemData>>>(postLists, (oldData) => {
        if (!oldData) return oldData;
        return {
          ...oldData,
          pages: oldData.pages.map((page) => ({
            ...page,
            data: page.data.filter((p) => p.id !== postId),
          })),
        };
      });
      //태그 캐시 업데이트(삭제)
      queryClient.setQueryData<
        QueryResponse<(Tag & { _count: { posts: number } })[]>
      >(["tag"], (old) => {
        if (!old) return old;

        let data = [...old.data];
        data = data.map((t) =>
          t.body === "전체"
            ? {
                ...t,
                _count: { posts: Math.max(t._count.posts - 1, 0) }, // 음수 방지
              }
            : t
        );

        for (const deletedTag of res.data.tag) {
          const existing = data.find((t) => t.body === deletedTag.body);
          if (existing) {
            if (existing._count.posts > 1) {
              existing._count.posts -= 1;
            } else {
              data = data.filter((t) => t.body !== deletedTag.body);
            }
          }
        }
        return { ...old, data };
      });
      // 해당 post 상세 캐시 제거
      openToast(false, res.message ?? feedback.postDeleted);
      route.replace("/");
      queryClient.setQueryData(postQuery.queryKey, undefined);
      queryClient.invalidateQueries(postLists);
      queryClient.invalidateQueries({ queryKey: ["tag"] });
      // 삭제된 글의 썸네일이 컬렉션 폴더에 남지 않게 피드를 갱신한다.
      queryClient.invalidateQueries({ queryKey: ["collections"], exact: true });
    },
    onError: (error) => openToast(true, error.message, 1),
  });

  const { mutate: postStatsMutate } = useMutation<QueryResponse<null>, Error>({
    mutationFn: async () => {
      const result = await (
        await fetch(`/api/post/${postId}/view`, {
          method: "POST",
        })
      ).json();

      return result;
    },
    onSuccess: async (res) => {
      if (res.ok) {
        queryClient.invalidateQueries({
          queryKey: ["poststats", postId],
          type: "inactive",
        });
        if (window.umami) {
          window.umami.track("post_view", {
            postId,
            slug: postData?.data?.slug,
          });
        }
      }
    },
  });

  const {
    data: postData,
    isLoading: isPostLoading,
    isError: postError,
  } = useQuery({
    ...postQuery,
    staleTime: 600 * 1000,
  });

  const { data: sibData, isError: sibError } = useQuery({
    queryKey: ["post", postId, "siblings"],
    queryFn: () => fetchSiblingPost(postId),
    staleTime: 0,
  });


  useEffect(() => {
    if (!postData?.ok || session || hasTrackedViewRef.current) return;
    hasTrackedViewRef.current = true;
    postStatsMutate();
  }, [postData?.ok, postStatsMutate, session]);

  if (isPostLoading || !postData?.ok || isPending || postError) {
    return (
      <div className="layout h-full relative">
        <PostSkeleton />;
      </div>
    );
  }

  return (
    <div className="archive-reading">
      <ReadingProgress postId={postId} />
      <Link href="/" className="archive-back-link"><FiArrowLeft aria-hidden="true" /> 게시글 목록</Link>
      <article className="archive-reader-grid">
        <PostHead title={postData.data.title} tag={postData.data.tag} createdAt={postData.data.createdAt} postId={postData.data.id} mutate={mutate} />
        <div className="archive-series-slot">
          {collection && <PostCollectionNav postId={postId} collectionId={collection.id} slug={collection.slug} />}
        </div>
        <PostSide content={postData.data.content} />
        <PostBody content={postData.data.content} thumbnail={postData.data.thumbnail} images={postData.data.images} thumbData={postData.data.thumbData} />
        <div className="archive-reading-end">
          <PostFooter next={sibData?.data.next} prev={sibData?.data.prev} isError={sibError} />
          <RelatedPosts postId={postId} tags={postData.data.tag.map((tag) => tag.body)} />
        </div>
      </article>
    </div>
  );
}

export function PostBody({
  content,
  thumbnail,
  images,
  thumbData,
}: {
  content: string;
  thumbnail: string | null;
  images: PostImageData[];
  thumbData: Pick<ImageType, "width" | "height"> | null;
}) {
  const getFirstImageUrlFromMarkdown = (markdown: string) => {
    const match = markdown.match(/!\[[^\]]*\]\((https?:\/\/[^\s)]+)\)/);
    return match?.[1] ?? null;
  };

  const extractImageIdFromDeliveryUrl = (url: string) => {
    const match = url.match(/imagedelivery\.net\/[^/]+\/([^/]+)\/public/);
    return match?.[1] ?? null;
  };

  const firstImageUrl = getFirstImageUrlFromMarkdown(content);
  const firstImageId = firstImageUrl
    ? extractImageIdFromDeliveryUrl(firstImageUrl)
    : null;

  const shouldHideThumbnail =
    !!thumbnail && !!firstImageId && thumbnail === firstImageId;

  return (
    <div id="post-body" className="archive-post-body min-h-[100px]">
      {!shouldHideThumbnail && thumbnail && thumbData && (
        <div className="archive-post-cover">
          <Image
            src={getDeliveryDomain(thumbnail, "public")}
            alt=""
            width={thumbData.width ?? 768}
            height={thumbData.height ?? 432}
            className="h-auto w-full object-contain"
            style={{ maxWidth: `${thumbData.width}px` }}
            sizes="(max-width: 768px) 100vw, 768px"
            priority
          />
        </div>
      )}
      <PostMarkdown doc={content} images={images} />
    </div>
  );
}

interface HeadProps {
  title: string;
  tag: Pick<Tag, "body">[];
  createdAt: string;
  postId: string;
  mutate: UseMutateFunction;
}
/** 제목, 작성일, 태그와 작성자 전용 작업을 읽기 화면의 헤더에 배치한다. */
function PostHead({ tag, title, createdAt, postId, mutate }: HeadProps) {
  const { data: session } = useSession();
  const { openModal } = useUI();
  const removeEvt = async () => {
    const result = await openModal("CONFIRM", { title: "글 삭제", msg: "글을 지우시겠습니까?", btnMsg: ["취소", "확인"] });
    if (result) mutate();
  };
  return <header id="post-head" className="post-detail-heading archive-post-heading">
    <h1>{title}</h1>
    <div className="archive-post-metadata">
      <time dateTime={new Date(createdAt).toISOString()}>{formateDate(createdAt, "NOR")}</time>
      {session && <PostActions postId={postId} onDelete={removeEvt} />}
    </div>
    {tag.length > 0 && <div className="archive-post-tags">
      {tag.map((item) => <Link key={item.body} href={`/?tag=${encodeURIComponent(item.body)}`}>#{item.body}</Link>)}
    </div>}
  </header>;
}

interface PostFooterProps {
  next: PostLinkData | null | undefined;
  prev: PostLinkData | null | undefined;
  isError: boolean;
}
function PostFooter({ next, prev, isError }: PostFooterProps) {
  if ((!prev || isError) && !next) return null;
  return (
    <nav aria-label="이전·다음 글" className={`post-navigation ${!prev || isError || !next ? "single" : ""}`}>
        {!isError && prev && (
          <FooterItem slug={prev?.slug} title={prev?.title} dir={0} />
        )}
        {next && (
          <FooterItem slug={next?.slug} title={next?.title} dir={1} />
        )}
    </nav>
  );
}
