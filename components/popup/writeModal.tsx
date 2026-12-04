"use client";
import { feedback } from "@/app/lib/feedback";
import { requestMutation } from "@/app/lib/fetchers/mutation";

import { AnimatePresence, motion } from "framer-motion";
import { useRef, useState } from "react";
import {
  getCloudflareImageErrorMessage,
  getDeliveryDomain,
} from "@/app/hooks/useUtil";
import { uploadPostImage } from "@/app/lib/fetchers/uploadPostImage";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import DefButton from "../ui/buttons/defButton";
import UploadButton from "../ui/buttons/uploadButton";
import Image from "next/image";
import { Card } from "flowbite-react";
import { LuFolders } from "react-icons/lu";
import InputField from "../ui/input/inputField";
import { fetchAllCollections, type CollectionOption } from "@/app/lib/fetchers/collections";
import type { FetchSuccess } from "@/app/lib/fetchers/types";
import LabelButton from "../ui/buttons/labelButton";
import { IoMdSettings } from "react-icons/io";
import type { ModalComponentProps } from "./modalRegistry";
import { useUI } from "../providers/uiProvider";

type WriteModalProps = ModalComponentProps<"WRITE">;
/** 발행 전 썸네일을 미리 보고 등록된 이미지 ID와 선택한 컬렉션을 작성 화면에 돌려준다. */
export default function WriteModal({
  onClose,
  preview,
  thumbnail,
  title,
  collection,
  show = true,
}: WriteModalProps) {
  const { openToast } = useUI();
  const [uploading, setUploading] = useState(false);
  const [useCollectionModal, setUseCollectionModal] = useState<boolean>(false);
  const [collectionData, setCollectionData] = useState<string | null>(
    collection
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [savedThumbnail, setSavedThumbnail] = useState(() =>
    thumbnail ? { imageId: thumbnail, url: getDeliveryDomain(thumbnail, "thumbnail") } : null
  );
  const [uploadPreview, setUploadPreview] = useState<string | null>(null);
  const writeThumbnail = uploadPreview ?? savedThumbnail?.url;

  /** 새 이미지가 등록되면 썸네일을 교체한다. 실패하면 기존 썸네일로 돌아간다. */
  const handleFileSelect = async (file: File | null) => {
    if (!file || uploading) return;

    setUploading(true);
    try {
      const { imageId } = await uploadPostImage(file, setUploadPreview);
      setSavedThumbnail({ imageId, url: getDeliveryDomain(imageId, "public") });
    } catch (error: unknown) {
      openToast(true, getCloudflareImageErrorMessage(error), 1);
    } finally {
      setUploadPreview(null);
      setUploading(false);
    }
  };

  return (
    <>
      <AnimatePresence>
        {show && (
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[99] flex items-center justify-center 
                     dark:bg-[rgba(0,0,0,0.85)] bg-[rgba(249,249,249,0.85)]"
          >
            <motion.div
              key="content"
              initial={{ opacity: 0, y: -40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -40 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="dark:bg-background1 bg-background1 rounded-md shadow-lg max-w-md w-full"
            >
              {/* Header */}
              <div className="border-b-2 border-border1 p-6">
                <h2 className="text-lg font-bold">포스트 미리보기</h2>
              </div>

              {/* Body */}
              <div className="p-6">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  disabled={uploading}
                  onChange={(event) => {
                    const file = event.currentTarget.files?.[0] ?? null;
                    event.currentTarget.value = "";
                    void handleFileSelect(file);
                  }}
                />
                <div className="relative w-full mb-4 flex justify-end gap-2 [&_span]:text-lg [&_span]:text-text3">
                  {writeThumbnail && (
                    <>
                      <span
                        className="cursor-pointer"
                        onClick={() => {
                          if (!uploading) fileInputRef.current?.click();
                        }}
                      >
                        수정
                      </span>
                      <span
                        className="cursor-pointer"
                        onClick={() => {
                          if (!uploading) setSavedThumbnail(null);
                        }}
                      >
                        제거
                      </span>
                    </>
                  )}
                </div>

                <Card
                  theme={{
                    root: {
                      base: "border-0 shadow-none",
                      children:
                        "flex h-full flex-col justify-center gap-2 p-2 bg-background1",
                    },
                  }}
                  className="w-full h-full"
                  renderImage={() => (
                    <div className="relative bg-background2 w-full h-[240px] flex justify-center items-center">
                      {writeThumbnail ? (
                        <Image
                          fill
                          src={writeThumbnail}
                          alt={title}
                          sizes="(max-width: 768px) 100vw, 400px"
                          className="object-cover"
                        />
                      ) : (
                        <UploadButton onSelect={handleFileSelect} />
                      )}
                    </div>
                  )}
                >
                  <div
                    id="CardItemWrapper"
                    className="flex flex-col flex-auto gap-1 mt-4"
                  >
                    <h4 className="text-[1rem] text-box font-bold tracking-tight text-gray-900 dark:text-white">
                      {title}
                    </h4>
                    <p className="line-clamp-1 text-text2 leading-[1.5em]">
                      {preview}
                    </p>
                  </div>
                </Card>
                <div className="mt-4">
                  <div className="h-12">
                    {collectionData ? (
                      <div className="flex w-full h-full overflow-hidden  bg-transparent">
                        <div
                          className="rounded-lg rounded-r-none flex-1 px-4 py-3
    text-text1 select-text border-1 border-border1 border-r-0"
                        >
                          {collectionData.split(",")[1]}
                        </div>

                        <DefButton
                          btnColor="cyan"
                          type="button"
                          aria-label="컬렉션 설정"
                          onClickEvt={() => setUseCollectionModal(true)}
                          innerItem={
                            <IoMdSettings className="text-button1"></IoMdSettings>
                          }
                          className="rounded-l-none
          flex items-center justify-center w-[55px] h-12 text-white"
                        />
                      </div>
                    ) : (
                      <DefButton
                        className=" border-2 border-gray-300 bg-gray-50 
                        hover:bg-gray-100 dark:border-gray-600 dark:bg-gray-700 
                        dark:hover:border-gray-500 dark:hover:bg-gray-600 text-cyan-500"
                        btnColor="black"
                        innerItem={
                          <div className="flex gap-4 items-center">
                            <LuFolders />
                            <span>컬렉션 추가하기</span>
                          </div>
                        }
                        onClickEvt={() => setUseCollectionModal(true)}
                      />
                    )}
                  </div>

                  <div
                    className={`mt-2 flex justify-end ${
                      !collectionData && "invisible"
                    }`}
                  >
                    <LabelButton
                      color="red"
                      className="underline relative w-auto"
                      innerItem="컬렉션 삭제"
                      onClickEvt={() => setCollectionData(null)}
                    />
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="border-t-2 border-border1 p-6 flex gap-2 justify-end">
                <DefButton
                  className="h-11 hover:bg-bg-page3 text-cyan-500"
                  btnColor="black"
                  innerItem={"취소"}
                  disabled={uploading}
                  onClickEvt={() => onClose(0)}
                />
                <DefButton
                  className="text-button1 h-11"
                  btnColor="cyan"
                  innerItem={"작성"}
                  disabled={uploading}
                  onClickEvt={() =>
                    onClose({
                      thumbnail: savedThumbnail?.imageId ?? null,
                      collection: collectionData,
                    })
                  }
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {useCollectionModal && (
        <CollectionModal
          defaultValue={collectionData}
          onClose={(result) => {
            setUseCollectionModal(false);
            if (result) setCollectionData(result);
          }}
        />
      )}
    </>
  );
}

interface CollectionModalProps {
  onClose: (result: string | null) => void;
  defaultValue: string | null;
}

const collectionListKey = ["collections", "all"] as const;

/** 글에 연결할 컬렉션을 고르고, 새 컬렉션은 저장이 확인되면 선택한다. */
function CollectionModal({ onClose, defaultValue }: CollectionModalProps) {
  const { openToast } = useUI();
  const queryClient = useQueryClient();
  const scrollBar = useRef<HTMLDivElement>(null);
  const [newCollection, setNewCollection] = useState("");
  const [selectedCollection, setSelectedCollection] = useState<string | null>(
    defaultValue
  );
  const { data: collectionList } = useQuery({
    queryKey: collectionListKey,
    queryFn: () => fetchAllCollections("all"),
  });
  const { mutate, isPending } = useMutation<
    FetchSuccess<CollectionOption>,
    Error,
    string
  >({
    mutationFn: async (slug) => {
      const cached = queryClient.getQueryData<FetchSuccess<CollectionOption[]>>(
        collectionListKey
      );
      if (
        cached?.data.some(
          (item) => item.slug.toLowerCase() === slug.toLowerCase()
        )
      ) {
        throw new Error("중복된 컬렉션 이름입니다.");
      }

      return requestMutation("/api/collections", {
        method: "POST",
        body: JSON.stringify({ slug }),
      });
    },
    onSuccess: ({ data, message }) => {
      openToast(false, message ?? feedback.collectionCreated);
      queryClient.setQueryData<FetchSuccess<CollectionOption[]>>(
        collectionListKey,
        (current) => ({
          ok: true,
          data: [
            ...(current?.data ?? []).filter((item) => item.id !== data.id),
            data,
          ],
        })
      );
      void queryClient.invalidateQueries({ queryKey: collectionListKey });

      setNewCollection("");
      setSelectedCollection(data.id + "," + data.slug);
      requestAnimationFrame(() => {
        const list = scrollBar.current;
        list?.scrollTo({ top: list.scrollHeight, behavior: "smooth" });
      });
    },
    onError: (error) => openToast(true, error.message, 1),
  });

  return (
    <AnimatePresence>
      <motion.div
        key="backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 z-[99] flex items-center justify-center dark:bg-[rgba(0,0,0,0.85)] bg-[rgba(249,249,249,0.85)]"
      >
        {/* modal */}
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="w-[360px] max-h-[50vh] rounded-xl bg-background1 shadow-xl flex flex-col">
            {/* header */}
            <div className="border-b-2 border-border1 p-6">
              <h2 className="text-lg font-bold">컬렉션 설정</h2>
            </div>

            {/* input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (isPending) return;
                const slug = newCollection.trim();
                if (!slug) {
                  openToast(true, "컬렉션 이름을 입력해주세요.", 1);
                  return;
                }
                mutate(slug);
              }}
              className="px-6 pb-4 flex items-center gap-2 mt-4"
            >
              <InputField
                placeholder="새로운 컬렉션을 입력하세요"
                size="sm"
                type="text"
                className="flex-1 min-w-0"
                value={newCollection}
                disabled={isPending}
                onChange={(e) => setNewCollection(e.target.value)}
              />
              <DefButton
                type="submit"
                className="text-button1 h-11 w-[45px]"
                btnColor="cyan"
                isLoading={isPending}
                innerItem={"+"}
              />
            </form>

            <div
              ref={scrollBar}
              className="mx-6 mb-4 overflow-y-auto rounded-md border-2 border-border1 h-[312px]"
            >
              {collectionList?.data.map((item) => {
                const isSelected = selectedCollection?.split(",")[0] === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedCollection(item.id + "," + item.slug)}
                    className={`w-full text-left px-4 py-3
          border-b-2 border-border1 transition 
          ${
            isSelected
              ? "bg-cyan-300 dark:bg-cyan-500 text-text1"
              : "text-text2 "
          }`}
                  >
                    {item.slug}
                  </button>
                );
              })}
            </div>
            <div className="border-t-2 border-border1 p-6 flex gap-2 justify-end">
              <DefButton
                className="h-11 hover:bg-bg-page3 text-cyan-500"
                btnColor="black"
                innerItem={"취소"}
                onClickEvt={() => onClose(null)}
              />
              <DefButton
                disabled={isPending || !selectedCollection}
                className="text-button1 h-11"
                btnColor="cyan"
                innerItem={"선택"}
                onClickEvt={() => onClose(selectedCollection)}
              />
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
