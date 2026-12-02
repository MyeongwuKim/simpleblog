import { db } from "@/app/lib/db";
import { collectionDetailQuery } from "@/app/lib/queries/collections";
import NotFound from "@/app/not-found";
import CollectionsBody from "@/app/collections/_components/collectionsBody";
import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from "@tanstack/react-query";
import { Metadata } from "next";
import Link from "next/link";
import { FiArrowLeft } from "react-icons/fi";

// app/posts/[postId]/page.tsx
interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug); // ← 여기서 디코딩
  const collection = await db.collection.findUnique({
    where: {
      slug: decodedSlug,
    },
  });
  return {
    title: collection ? `컬렉션 | ${decodedSlug}` : "404",
    openGraph: {
      title: collection ? `컬렉션 | ${decodedSlug}` : "404",
    },
  };
}

export default async function CollectionDetail({ params }: PageProps) {
  const queryClient = new QueryClient();
  const { slug } = await params;

  const colletionData = await db.collection.findUnique({
    where: { slug: decodeURIComponent(slug) },
    select: {
      id: true,
    },
  });
  if (!colletionData) {
    return <NotFound />;
  }
  await queryClient.prefetchQuery(collectionDetailQuery(colletionData.id));

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <div className="archive-collection-detail">
        <Link href="/collections" className="archive-back-link"><FiArrowLeft aria-hidden="true" /> 컬렉션 목록</Link>
        <CollectionsBody collectionId={colletionData.id} />
      </div>
    </HydrationBoundary>
  );
}
