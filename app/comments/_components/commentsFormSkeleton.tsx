import { Skeleton } from "@/components/ui/skeleton";

/** 로그인 여부를 확인하는 동안 실제 입력창을 숨겨 이름 입력칸이 잠시 나타나는 현상을 막는다. */
export default function CommentsFormSkeleton() {
  return (
    <div
      className="guestbook-form"
      role="status"
      aria-label="작성자 정보 확인 중"
      aria-busy="true"
    >
      <div className="space-y-2">
        <Skeleton className="h-3 w-10" />
        <Skeleton className="h-[130px] w-full" />
      </div>
      <div className="guestbook-actions">
        <Skeleton className="h-[78px] w-[304px] max-w-full" />
        <Skeleton className="guestbook-submit" />
      </div>
    </div>
  );
}
