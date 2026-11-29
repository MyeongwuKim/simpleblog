import Link from "next/link";
import { FiBarChart2, FiEdit2, FiTrash2 } from "react-icons/fi";

const actionClassName = `
  inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5
  rounded-[5px] border border-border1 bg-bg-page2 px-2.5 py-1.5
  text-[12px] text-text2 hover:bg-background2
  [@media(max-width:600px)]:min-h-10 [&>svg]:size-3.5
`;

/** 작성자에게 글 통계·편집 경로와 삭제 버튼을 표시한다. 삭제 확인과 요청은 부모에게 맡긴다. */
export default function PostActions({ postId, onDelete }: { postId: string; onDelete: () => void }) {
  const linkClassName = `${actionClassName} hover:text-text1`;

  return (
    <nav className="ml-auto flex items-center gap-1.5" aria-label="게시글 관리">
      <Link className={linkClassName} href={`/post-stats/${postId}`}>
        <FiBarChart2 aria-hidden="true" />
        통계
      </Link>
      <Link className={linkClassName} href={`/write?id=${postId}`}>
        <FiEdit2 aria-hidden="true" />
        수정
      </Link>
      <button
        type="button"
        className={`${actionClassName} text-left transition-colors hover:text-[#dc5252]`}
        onClick={onDelete}
      >
        <FiTrash2 aria-hidden="true" />
        삭제
      </button>
    </nav>
  );
}
