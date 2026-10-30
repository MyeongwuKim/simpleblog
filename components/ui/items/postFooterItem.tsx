import Link from "next/link";
import { FiArrowLeft, FiArrowRight } from "react-icons/fi";

type FooterItemType = {
  dir: number;
  title: string | null;
  slug: string;
};

/** 이전·다음 글의 방향과 제목을 표시한다. 모바일에서도 제목을 두 줄까지 읽을 수 있도록 여유를 둔다. */
export default function FooterItem({ dir, title, slug }: FooterItemType) {
  return (
    <Link href={`/post/${slug}`} className={`post-nav-link ${dir ? "next" : ""}`}>
      <span>{dir ? <>다음 글 <FiArrowRight aria-hidden="true" /></> : <><FiArrowLeft aria-hidden="true" /> 이전 글</>}</span>
      <h3>{title}</h3>
    </Link>
  );
}
