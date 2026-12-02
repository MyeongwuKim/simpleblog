"use client";

import { useQuery } from "@tanstack/react-query";
import { collectionPostsQuery } from "@/app/lib/queries/collections";
import { usePostDetailContext } from "@/components/providers/postDetailProvider";
import Link from "next/link";
import { useId } from "react";
import { FiArrowUpRight, FiChevronDown, FiChevronLeft, FiChevronRight, FiLayers } from "react-icons/fi";

/** 현재 글을 컬렉션의 실제 순서에서 찾고, 접을 수 있는 시리즈 목록과 이전·다음 글 이동을 제공한다. */
export default function PostCollectionNav({ collectionId, slug, postId }: { collectionId: string; slug: string; postId: string }) {
  const { data, isLoading, isError } = useQuery(collectionPostsQuery(collectionId));
  const { collectionOpen, setCollectionOpen } = usePostDetailContext();
  const listId = useId();
  if (isLoading || isError || !data?.data) return null;

  const items = data.data.items;
  const activeIndex = items.findIndex((item) => item.id === postId);
  const previous = activeIndex > 0 ? items[activeIndex - 1] : null;
  const next = activeIndex >= 0 && activeIndex < items.length - 1 ? items[activeIndex + 1] : null;

  return <section className="archive-series-panel" aria-label="컬렉션 읽기 순서">
    <div className="archive-series-heading">
      <div className="archive-series-icon"><FiLayers aria-hidden="true" /></div>
      <div className="archive-series-copy">
        <p>컬렉션{activeIndex >= 0 && ` · ${activeIndex + 1} / ${items.length}`}</p>
        <h2><Link href={`/collections/${slug}`}>{data.data.title}<FiArrowUpRight aria-hidden="true" /></Link></h2>
      </div>
    </div>
    {activeIndex >= 0 && <div className="archive-series-progress" aria-hidden="true"><span style={{ width: `${(activeIndex + 1) / items.length * 100}%` }} /></div>}
    <div className="archive-series-controls">
      <button type="button" className="archive-series-expand" aria-expanded={collectionOpen} aria-controls={listId} onClick={() => setCollectionOpen(!collectionOpen)}>
        <FiChevronDown aria-hidden="true" /> {collectionOpen ? "목록 접기" : "전체 글 보기"}
      </button>
      <div className="archive-series-navigation">
        {previous ? <Link href={`/post/${previous.slug}`} aria-label="이전 컬렉션 글"><FiChevronLeft aria-hidden="true" /></Link> : <button type="button" disabled aria-label="이전 컬렉션 글"><FiChevronLeft aria-hidden="true" /></button>}
        {next ? <Link href={`/post/${next.slug}`} aria-label="다음 컬렉션 글"><FiChevronRight aria-hidden="true" /></Link> : <button type="button" disabled aria-label="다음 컬렉션 글"><FiChevronRight aria-hidden="true" /></button>}
      </div>
    </div>
    <ol id={listId} className="archive-series-list" hidden={!collectionOpen}>
      {items.map((item, index) => <li key={item.id}>
        <Link href={`/post/${item.slug}`} aria-current={index === activeIndex ? "page" : undefined}>
          <span className="archive-series-number">{String(index + 1).padStart(2, "0")}</span><span>{item.title}</span>{index === activeIndex && <small>현재 읽는 글</small>}
        </Link>
      </li>)}
    </ol>
  </section>;
}
