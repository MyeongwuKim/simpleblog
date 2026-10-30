"use client";

import {
  InfiniteData,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { useUI } from "@/components/providers/uiProvider";
import { Comment } from "@prisma/client";
import { useSession } from "next-auth/react";
import dynamic from "next/dynamic";
import InputField from "@/components/ui/input/inputField";
import { TextAreaField } from "@/components/ui/input/textAreaField";
import DefButton from "@/components/ui/buttons/defButton";
import "./commentsLayout.css";
import CommentsFormSkeleton from "./commentsFormSkeleton";

const CommentsCaptcha = dynamic(() => import("./commentsCaptcha"), {
  ssr: false,
  loading: () => (
    <div
      aria-hidden="true"
      className="h-[78px] w-[304px] max-w-full rounded-sm bg-background2"
    />
  ),
});

/** 세션 확인 중에는 스켈레톤을 표시하고, 확인 후 이름 입력 여부를 결정한다. 등록 성공 시 입력·인증을 초기화하고 목록을 갱신한다. */
export default function CommentsLayout() {
  const queryClient = useQueryClient();
  const { openToast } = useUI();
  const { data: session, status } = useSession();
  const [name, setName] = useState<string>("");
  const [content, setContent] = useState<string>("");
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaKey, setCaptchaKey] = useState(0);

  const { mutate, isPending } = useMutation<
    QueryResponse<Comment>,
    Error,
    Omit<Comment, "id" | "createdAt"> & { token: unknown }
  >({
    mutationFn: async (data) => {
      const result = await (
        await fetch("/api/comments", {
          method: "POST",
          body: JSON.stringify({ ...data }),
        })
      ).json();
      if (!result.ok) throw new Error(result.error);
      return result;
    },
    onSuccess: (res) => {
      setName("");
      setContent("");
      setCaptchaToken(null);
      setCaptchaKey((prev) => prev + 1);

      queryClient.setQueryData<
        InfiniteData<{
          data: Comment[];
          nextCursor?: string;
        }>
      >(["comments"], (oldData) => {
        if (!oldData) return oldData;

        return {
          ...oldData,
          pages: oldData.pages.map((page, idx) =>
            idx === 0
              ? {
                  ...page,
                  data: [res.data, ...page.data],
                }
              : page
          ),
        };
      });

      queryClient.invalidateQueries({ queryKey: ["comments"] });
    },
    onError: (error) => {
      openToast(true, error.message, 1);
    },
  });

  const onChangeText = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const { id, value } = e.target;

      switch (id) {
        case "name":
          setName(value);
          break;
        case "content":
          setContent(value);
          break;
      }
    },
    []
  );
  const rules = [
    ...(!session
      ? [
          {
            check: name.trim().length > 0,
            message: "이름을 입력해주세요.",
          },
        ]
      : []),
    {
      check: content.trim().length > 0,
      message: "내용을 입력해주세요.",
    },
    {
      check: content.trim().length >= 10,
      message: "내용은 최소 10자 이상 입력해주세요.",
    },
  ];

  const validate = () => {
    for (const rule of rules) {
      if (!rule.check) {
        openToast(true, rule.message, 1);
        return false;
      }
    }
    return true;
  };

  if (status === "loading") return <CommentsFormSkeleton />;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!validate()) return;
        if (!captchaToken) {
          openToast(true, "로봇이 아님을 인증해주세요.", 1);
          return;
        }

        mutate({ content, name, isMe: !!session, token: captchaToken });
      }}
      className="guestbook-form"
    >
      {!session && (
        <label htmlFor="name">이름
          <InputField
            size="sm"
            className="guestbook-name"
            value={name}
            onChange={onChangeText}
            id="name"
            placeholder="이름"
            type="text"
          />
        </label>
      )}
      <label htmlFor="content">내용
        <TextAreaField
          value={content}
          maxLength={300}
          id="content"
          placeholder="남기고 싶은 이야기를 적어주세요. (10자 이상)"
          onChange={onChangeText}
        />
      </label>
      <div className="guestbook-actions">
        <CommentsCaptcha
          captchaKey={captchaKey}
          onTokenChange={setCaptchaToken}
        />
        <div className="guestbook-submit"><DefButton type="submit" btnColor="cyan" innerItem="댓글 작성" isLoading={isPending} loadingLabel="댓글 등록 중" /></div>
      </div>
    </form>
  );
}
