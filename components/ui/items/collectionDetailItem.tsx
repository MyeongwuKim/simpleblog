import { formatRelativeTime, getDeliveryDomain } from "@/app/hooks/useUtil";

import Image from "next/image";
import Link from "next/link";
import React from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

interface DetailItemProps {
  isModify: boolean;
  order: number;
  detailData: CollectionItemType;
  id: string;
}
/** 컬렉션의 글과 순서를 표시한다. 편집 모드에서만 드래그 이벤트를 연결하고 글 이동을 잠근다. */
function CollectionDetailItem({
  isModify,
  detailData,
  order,
  id,
}: DetailItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const hasThumb = !!detailData.thumbnail;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...(isModify ? listeners : {})}
      className={isModify ? "cursor-grab" : ""}
    >
      <article className={`post-list-item ${isModify ? "pointer-events-none select-none" : ""}`}>
        <div className="post-list-copy">
          <h2>
            <span className="collection-post-order">{order + 1}.</span>
            <Link href={`/post/${detailData.slug}`}>{detailData.title}</Link>
          </h2>
          {detailData.preview && <p>{detailData.preview}</p>}
          <time dateTime={new Date(detailData.createdAt).toISOString()}>{formatRelativeTime(detailData.createdAt)}</time>
        </div>
        {hasThumb && <Link href={`/post/${detailData.slug}`} className="post-list-thumbnail" aria-label={detailData.title}>
          <Image fill src={getDeliveryDomain(detailData.thumbnail!, "thumbnail")} alt=""
            sizes="(max-width: 600px) 84px, 136px" className="object-cover" />
        </Link>}
      </article>
    </div>
  );
}

export default React.memo(CollectionDetailItem);
