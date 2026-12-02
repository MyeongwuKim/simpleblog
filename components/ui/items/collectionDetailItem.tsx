import { formatRelativeTime, getDeliveryDomain } from "@/app/hooks/useUtil";
import Image from "next/image";
import Link from "next/link";
import React from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { FiArrowUpRight, FiMenu } from "react-icons/fi";

interface DetailItemProps {
  isModify: boolean;
  order: number;
  detailData: CollectionItemType;
  id: string;
}

/** 컬렉션 글의 읽기 순서와 표지를 표시한다. 보기 모드에서는 카드 전체로 글에 이동하고, 편집 모드에서는 이동 대신 기존 정렬 동작을 사용한다. */
function CollectionDetailItem({ isModify, detailData, order, id }: DetailItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id, disabled: !isModify });
  const style = { transform: CSS.Transform.toString(transform), transition };
  const content = <>
    <span className="archive-record-number">{String(order + 1).padStart(2, "0")}</span>
    <div className="archive-record-copy">
      <h3>{detailData.title}</h3>
      {detailData.preview && <p>{detailData.preview}</p>}
      <time dateTime={new Date(detailData.createdAt).toISOString()}>{formatRelativeTime(detailData.createdAt)}</time>
    </div>
    {detailData.thumbnail && <div className="archive-record-image">
      <Image fill src={getDeliveryDomain(detailData.thumbnail, "thumbnail")} alt="" sizes="(max-width: 600px) 88px, 168px" className="object-cover" />
    </div>}
    {isModify ? <FiMenu className="archive-record-arrow" aria-hidden="true" /> : <FiArrowUpRight className="archive-record-arrow" aria-hidden="true" />}
  </>;
  return <div ref={setNodeRef} style={style} {...(isModify ? { ...attributes, ...listeners } : {})}>
    {isModify ? <div className="archive-collection-record archive-record-editing">{content}</div>
      : <Link href={`/post/${detailData.slug}`} className="archive-collection-record">{content}</Link>}
  </div>;
}

export default React.memo(CollectionDetailItem);
