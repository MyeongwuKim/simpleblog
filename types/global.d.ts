// global.d.ts
import { Post } from "@prisma/client";

declare global {
  interface Window {
    umami?: {
      track: (eventName: string, eventData?: Record<string, unknown>) => void;
    };
    grecaptcha: {
      getResponse: (opt_widgetId?: number) => string;
      reset: (opt_widgetId?: number) => void;
      render: (
        container: string | HTMLElement,
        parameters: {
          sitekey: string;
          callback?: (response: string) => void;
          theme?: "light" | "dark";
          size?: "compact" | "normal" | "invisible";
        }
      ) => number;
    };
  }

  interface QueryResponse<T> {
    message?: string;
    code?: string;
    ok: boolean;
    error: string;
    data: T;
  }

  interface InfiniteResponse<T> {
    ok: boolean;
    data: T[];
    nextCursor?: string | null;
    error?: string; // 실패 시만 존재
  }

  interface PostType
    extends Omit<
      Post,
      "createdAt" | "updatedAt" | "id" | "tagIds" | "collectionId"
    > {
    tag: string[];
    collection: { id: string; slug: string } | null;
  }

  type CollectionItemType = {
    id: string;
    title: string;
    preview: string | null;
    slug: string;
    thumbnail: string | null;
    createdAt: string;
  };

  type PostStatsType = {
    total: number;
    yesterday: number;
    today: number;
  };
}
