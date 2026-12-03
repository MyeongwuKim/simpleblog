import { DraftList } from "@/components/layout/InfiniteScroll/draftList";
import AdminWorkspace from "@/components/layout/adminWorkspace";

/** 계정 메뉴 → 임시글에서 작성 중인 글을 확인하고 제목·요약으로 이어쓰기 화면에 진입한다. */
export default async function Temp() {
  return (
    <AdminWorkspace active="drafts"><DraftList /></AdminWorkspace>
  );
}
