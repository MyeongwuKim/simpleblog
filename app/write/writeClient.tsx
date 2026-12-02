"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
} from "react";
import WriteWorkspace from "@/components/write/workspace";
import { useUI } from "@/components/providers/uiProvider";
import {
  InfiniteData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import Slugger from "github-slugger";
import type { Post, Tag } from "@prisma/client";
import type { PostDetailData, PostImageData } from "../lib/fetchers/post";
import { collectionDetailKey } from "../lib/queries/collections";
import { postDetailQuery, postListKey } from "../lib/queries/post";

import { getFormatImagesId } from "../hooks/useUtil";
import type { WriteModalResult } from "@/redux/reducer/modalReducer";

type PostPayload = PostType & { images: PostImageData[] };
type SavedPost = { post: Post; tag: Tag[] };
type UpdatedPost = SavedPost & { previousCollectionId: string | null };
type Action =
  | { type: "SET_FORM"; payload: Partial<PostPayload> }
  | { type: "START_IMAGE_UPLOAD" }
  | { type: "FINISH_IMAGE_UPLOAD"; image?: PostImageData };
type WriteState = { form: PostPayload; pendingImageUploads: number };

const initialState: PostPayload = {
  title: "",
  tag: [],
  content: "",
  images: [],
  isTemp: false,
  preview: null,
  slug: "",
  thumbnail: null,
  collection: null,
};

const reducer = (state: WriteState, action: Action): WriteState => {
  switch (action.type) {
    case "SET_FORM":
      return { ...state, form: { ...state.form, ...action.payload } };
    case "START_IMAGE_UPLOAD":
      return { ...state, pendingImageUploads: state.pendingImageUploads + 1 };
    case "FINISH_IMAGE_UPLOAD":
      return {
        form: action.image
          ? { ...state.form, images: [...state.form.images, action.image] }
          : state.form,
        pendingImageUploads: state.pendingImageUploads - 1,
      };
    default:
      return state;
  }
};

type ContextType = {
  state: PostPayload;
  dispatch: React.Dispatch<Action>;
};

const toPostType = (data: PostDetailData): PostPayload => {
  return {
    title: data.title ?? "",
    tag: data.tag?.length > 0 ? data.tag.map((item) => item.body) : [],
    content: data.content ?? "",
    isTemp: data.isTemp ?? false,
    preview: null,
    slug: data.slug ?? "",
    thumbnail: data.thumbnail ?? null,
    images: data.images,
    collection: data.collection ?? null,
  };
};

const WriteContext = createContext<ContextType | undefined>(undefined);

export default function WriteClient({ postId }: { postId: string }) {
  const isValidPostId = typeof postId === "string" && postId.length > 0;
  const queryClient = useQueryClient();
  const router = useRouter();
  const [{ form: state, pendingImageUploads }, dispatch] = useReducer(reducer, {
    form: initialState,
    pendingImageUploads: 0,
  });
  const previewRef = useRef<HTMLDivElement>(null);
  const { openToast, openModal } = useUI();
  const editorScrollRef = useRef<HTMLDivElement | null>(null);
  const postQuery = postDetailQuery(postId);

  const { data: result } = useQuery({
    ...postQuery,
    enabled: isValidPostId,
  });

  //!---QueryData 캐시 업데이트 -------------------------------------!
  const insertNewPostCache = (item: Post) => {
    queryClient.setQueryData<InfiniteData<InfiniteResponse<Post>>>(
      postListKey(),
      (oldData) => {
        if (!oldData) return oldData;

        return {
          ...oldData,
          pages: oldData.pages.map(
            (page, i) =>
              i === 0
                ? {
                    ...page,
                    data: [item, ...page.data.filter((p) => p.id !== item.id)],
                  }
                : { ...page } // ✅ 항상 새 객체 반환
          ),
          pageParams: [...oldData.pageParams], // ✅ 배열도 새로 복사
        };
      }
    );
  };
  //게시된 글 수정했을때 post페이지에 반영`
  const updateExistingPostCache = (item: Post) => {
    queryClient.setQueryData<InfiniteData<InfiniteResponse<Post>>>(
      postListKey(),
      (oldData) => {
        if (!oldData) return oldData;

        return {
          ...oldData,
          pages: oldData.pages.map((page) => ({
            ...page,
            data: page.data.map((pItem) =>
              pItem.id === item.id ? item : pItem
            ),
          })),
        };
      }
    );
  };

  const updateTagCache = (tags: Tag[]) => {
    queryClient.setQueryData<
      QueryResponse<(Tag & { _count: { posts: number } })[]>
    >(
      ["tag"], // 태그 목록 캐시 key
      (old) => {
        if (!old) return old;

        let data = [...old.data];

        data = data.map((t) =>
          t.body === "전체"
            ? {
                ...t,
                _count: { posts: t._count.posts + 1 },
              }
            : t
        );

        for (const newTag of tags) {
          const existing = data.find((t) => t.body === newTag.body);
          if (existing) {
            existing._count.posts += 1;
          } else {
            data.push({
              ...newTag, // id, body 그대로 사용
              _count: { posts: 1 }, // count는 새로 추가니까 1부터 시작
            });
          }
        }

        return { ...old, data };
      }
    );
  };

  const insertTempPost = (res: Post) => {
    queryClient.setQueryData<InfiniteData<InfiniteResponse<Post>>>(
      ["temp"],
      (oldData) => {
        if (!oldData) {
          return oldData;
        }
        return {
          ...oldData,
          pages: oldData.pages.map((page, i) =>
            i === 0
              ? {
                  ...page,
                  data: [res, ...page.data.filter((p) => p.id !== res.id)],
                }
              : page
          ),
        };
      }
    );
    queryClient.invalidateQueries({
      queryKey: ["temp"],
      refetchType: "inactive",
    });

    router.replace(`/write?id=${res.id}`);
    openToast(false, "임시저장을 완료하였습니다.", 1);
  };

  const updateTempPost = (res: Post) => {
    queryClient.setQueryData<InfiniteData<InfiniteResponse<Post>>>(
      ["temp"],
      (oldData) => {
        if (!oldData) return oldData;

        return {
          ...oldData,
          pages: oldData.pages.map((page) => ({
            ...page,
            data: page.data.map((item) =>
              item.id === res.id ? { ...item, ...res } : item
            ),
          })),
        };
      }
    );

    if (isValidPostId) {
      queryClient.invalidateQueries({ queryKey: postQuery.queryKey });
    }
    queryClient.invalidateQueries({ queryKey: ["temp"], exact: true });
    openToast(false, "임시저장을 완료하였습니다.", 1);
  };

  const deleteTempPostCache = (res: Post) => {
    queryClient.setQueryData<InfiniteData<InfiniteResponse<Post>>>(
      ["temp"],
      (oldData) => {
        if (!oldData) return oldData;

        return {
          ...oldData,
          pages: oldData.pages.map((page) => ({
            ...page,
            data: page.data.filter((item) => item.id !== res.id),
          })),
        };
      }
    );
  };

  /** 저장 전후 컬렉션의 상세와 글 목록을 서버에서 다시 읽는다. */
  const refreshPostCollections = async (
    previousCollectionId: string | null,
    savedCollectionId: string | null
  ) => {
    if (!previousCollectionId && !savedCollectionId) return;

    const requests = [
      queryClient.invalidateQueries({ queryKey: ["collections"], exact: true }),
    ];

    for (const collectionId of new Set([previousCollectionId, savedCollectionId])) {
      if (collectionId) {
        requests.push(queryClient.invalidateQueries({
          queryKey: collectionDetailKey(collectionId),
          refetchType: "all",
        }));
      }
    }

    await Promise.all(requests);
  };

  //!-------------------------------------------------------!

  const handleUpdatePost = (res: Post, prevIsTemp: boolean) => {
    if (prevIsTemp) {
      deleteTempPostCache(res);
    }
    //임시글 -> 추가했을때..
    if (prevIsTemp) insertNewPostCache(res);
    //게시글 -> 수정했을때..
    else updateExistingPostCache(res);

    queryClient.invalidateQueries({ queryKey: postListKey(), exact: true });

    router.push(`/post/${res.slug}`);
    if (prevIsTemp) openToast(false, "글 작성을 완료하였습니다.", 1);
  };

  const handleNewPost = (res: SavedPost) => {
    insertNewPostCache(res.post);

    queryClient.invalidateQueries({ queryKey: postListKey(), exact: true });
    updateTagCache(res.tag);
    queryClient.invalidateQueries({ queryKey: ["tag"] }); // 태그 카운트도 최신화
    //관련글 무효화
    queryClient.invalidateQueries({
      queryKey: ["relatedPosts"],
      exact: false,
    });
    router.push(`/post/${res.post.slug}`);
    openToast(false, "글 작성을 완료하였습니다.", 1);
  };

  const updateMuate = useMutation<
    QueryResponse<UpdatedPost>,
    Error,
    PostPayload
  >({
    mutationFn: async (data) => {
      const result = await (
        await fetch(`/api/post/${postId}`, {
          method: "POST",
          body: JSON.stringify({
            ...data,
            ...(!data.isTemp && state.isTemp ? { createdAt: new Date() } : {}),
          }),
        })
      ).json();
      if (!result.ok) throw new Error(result.error);
      return result;
    },
    onSuccess: async (res) => {
      await refreshPostCollections(res.data.previousCollectionId, res.data.post.collectionId);
      if (res.data.post.isTemp) updateTempPost(res.data.post); //임시글 수정
      else if (isValidPostId && result?.ok)
        handleUpdatePost(res.data.post, result.data.isTemp);
      //임시글 -> 작성, 게시글 -> 수정
      else handleNewPost(res.data);
    },
    onError: (error) => openToast(true, error.message, 1),
  });

  const writeMutate = useMutation<
    QueryResponse<SavedPost>,
    Error,
    PostPayload
  >({
    mutationFn: async (data) => {
      const result = await (
        await fetch("/api/post", {
          method: "POST",
          body: JSON.stringify({ ...data }),
        })
      ).json();
      if (!result.ok) throw new Error(result.error);
      return result;
    },
    onSuccess: async (res) => {
      await refreshPostCollections(null, res.data.post.collectionId);
      if (res.data.post.isTemp) insertTempPost(res.data.post);
      else {
        handleNewPost(res.data);
      }
    },
    onError: (error) => openToast(true, error.message, 1),
  });

  useEffect(() => {
    if (result?.ok)
      dispatch({ type: "SET_FORM", payload: toPostType(result.data) });
  }, [result]);

  const validate = useCallback(() => {
    let result = { isOk: true, msg: "" };
    if (state.title.length <= 0)
      result = { isOk: false, msg: "제목을 입력해주세요." };
    else if (state.tag.length <= 0)
      result = { isOk: false, msg: "태그를 입력해주세요." };
    else if (state.content.length <= 0)
      result = { isOk: false, msg: "내용을 입력해주세요." };
    return result;
  }, [state]);

  const extractPreview = useCallback(
    (length = 150) => {
      const preview = state.content
        // 이미지 제거
        .replace(/!\[.*?\]\(.*?\)/g, "")
        // callout 마커 제거
        .replace(/^\s*>\s*\[!(TIP|NOTE|WARNING|IMPORTANT|CAUTION)\]\s*/gim, "")
        // 일반 blockquote 표시 제거
        .replace(/^\s*>\s?/gim, "")
        // markdown 문법 기호 제거
        .replace(/[#_*`+\-\[\]\(\)~|]/g, "")
        // 개행 정리
        .replace(/\n/g, " ")
        .replace(/\s+/g, " ")
        .trim();

      return preview.slice(0, length);
    },
    [state.content]
  );

  const createSlug = (title: string) => new Slugger().slug(title);

  const onMutatProcess = async (postProcess: number) => {
    // 업로드 중인 본문에는 저장할 수 없는 임시 이미지 주소가 들어 있다.
    if (pendingImageUploads > 0) {
      return openToast(true, "본문 이미지 업로드가 끝난 뒤 다시 시도해주세요.", 1);
    }

    const { isOk, msg } = validate();
    if (!isOk) return openToast(true, msg, 1);

    const preview = extractPreview();
    const imageIds = getFormatImagesId(state.content);
    let popupResult: WriteModalResult = {
      thumbnail: null,
      collection: null,
    };
    if (postProcess == 1) {
      //컬렉션 id와 slug를 합쳐서 보냄, 오브젝트 만들기 귀차늠
      const result = await openModal("WRITE", {
        preview,
        thumbnail:
          state.thumbnail ?? (state.images.length > 0 ? state.images[0].imageId : null),
        title: state.title,
        collection: state.collection
          ? state.collection.id + "," + state.collection.slug
          : null,
      });
      if (result == 0) return;

      popupResult = result;
    }
    const { thumbnail, collection } = popupResult;

    const filteredImages = state.images.filter((img) => imageIds.includes(img.imageId));

    const mutate = isValidPostId ? updateMuate : writeMutate;
    const collecionData = collection ? collection.split(",") : null;

    mutate.mutate({
      ...state,
      isTemp: postProcess === 2,
      preview,
      thumbnail,
      collection: collecionData ? { id: collecionData[0], slug: collecionData[1] } : null,
      images: process.env.NEXT_PUBLIC_DEMO ? state.images : filteredImages,
      ...(isValidPostId ? { slug: state.slug } : { slug: createSlug(state.title) }),
    });
  };

  const handleChange = useCallback((content: string) => {
    dispatch({ type: "SET_FORM", payload: { content } });
  }, []);

  useEffect(() => {
    if (!previewRef.current || !editorScrollRef.current) return;

    const editor = editorScrollRef.current;
    const preview = previewRef.current;

    const isEditorAtBottom =
      editor.scrollTop + editor.clientHeight >= editor.scrollHeight - 2;

    if (isEditorAtBottom) {
      preview.scrollTo({
        top: preview.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [state.content]);

  return (
    <WriteContext.Provider value={{ state, dispatch }}>
      <WriteWorkspace
        content={state.content}
        onChange={handleChange}
        editorScrollRef={editorScrollRef}
        previewRef={previewRef}
        isPublished={isValidPostId && !!result?.ok && !result.data.isTemp}
        isSaving={writeMutate.isPending || updateMuate.isPending}
        onExit={() => router.back()}
        onSaveDraft={() => onMutatProcess(2)}
        onPublish={() => onMutatProcess(1)}
      />
    </WriteContext.Provider>
  );
}

export const useWrite = () => {
  const context = useContext(WriteContext);
  if (!context)
    throw new Error("useUploadModal must be used within UploadModalProvider");
  return context;
};
