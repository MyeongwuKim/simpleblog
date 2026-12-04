"use client";
import { feedback } from "@/app/lib/feedback";
import { requestMutation } from "@/app/lib/fetchers/mutation";

import {
  InfiniteData,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { useUI } from "@/components/providers/uiProvider";
import type { CommentData } from "@/app/lib/fetchers/comments";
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
    QueryResponse<CommentData>,
    Error,
    Omit<CommentData, "id" | "createdAt"> & { token: unknown }
  >({
    mutationFn: async (data) => {
      return requestMutation("/api/comments", {
        method: "POST",
        body: JSON.stringify({ ...data }),
      });
    },
    onSuccess: (res) => {
      openToast(false, res.message ?? feedback.commentCreated);
      setName("");
      setContent("");
      setCaptchaToken(null);
      setCaptchaKey((prev) => prev + 1);

      queryClient.setQueryData<InfiniteData<InfiniteResponse<CommentData>>>(["comments"], (oldData) => {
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
          <InputField
            label="이름"
            size="sm"
            className="guestbook-name"
            value={name}
            onChange={onChangeText}
            id="name"
            placeholder="닉네임"
            type="text"
          />
      )}
      <div className="guestbook-field">
        <TextAreaField
          label="내용"
          value={content}
          maxLength={300}
          id="content"
          aria-describedby="guestbook-length"
          placeholder="남기고 싶은 이야기를 적어주세요."
          onChange={onChangeText}
        />
        <div className="guestbook-field-label"><span id="guestbook-length">10~300자 · {content.length}/300</span></div>
      </div>
      <div className="guestbook-actions">
        <CommentsCaptcha
          captchaKey={captchaKey}
          onTokenChange={setCaptchaToken}
        />
        <div className="guestbook-submit"><DefButton type="submit" btnColor="cyan" innerItem="방명록 남기기" isLoading={isPending} loadingLabel="방명록 등록 중" /></div>
      </div>
    </form>
  );
}
