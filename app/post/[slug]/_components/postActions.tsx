import Link from "next/link";
import { FiBarChart2, FiEdit2, FiTrash2 } from "react-icons/fi";
import LabelButton from "@/components/ui/buttons/labelButton";

/** 작성자에게 글 통계·편집 경로와 삭제 버튼을 표시한다. 삭제 확인과 요청은 부모에게 맡긴다. */
export default function PostActions({ postId, onDelete }: { postId: string; onDelete: () => void }) {
  return <nav className="post-actions" aria-label="게시글 관리">
    <Link href={`/post-stats/${postId}`}><FiBarChart2 aria-hidden="true" />통계</Link>
    <Link href={`/write?id=${postId}`}><FiEdit2 aria-hidden="true" />수정</Link>
    <LabelButton className="post-action-delete" onClickEvt={onDelete} innerItem={<><FiTrash2 aria-hidden="true" />삭제</>} />
  </nav>;
}
