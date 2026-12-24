/** 기존 제목·설명만 있는 저장본은 기능 구현으로 표시한다. */
export type PortfolioHighlight = {
  type?: "feature" | "problem";
  title: string;
  description: string;
  solution?: string;
  result?: string;
};

import type { GithubActivity } from "./_lib/githubActivity";

export type PortfolioProject = {
  id: string;
  name: string;
  kind: "web" | "mobile";
  isCompleted: boolean;
  /** 연월만 저장한다. 기간을 입력하지 않았거나 진행 중인 경우 종료 월이 없다. */
  startMonth?: string | null;
  endMonth?: string | null;
  description: string;
  stack: string[];
  href: string;
  /** 목록 표지와 순서대로 전환되는 화면 캡처. video는 이전 저장본과의 호환을 위해 유지한다. */
  media: { poster: string; video?: string; frames: { label: string; src: string; galleryPoster?: string }[] };
  highlights: PortfolioHighlight[];
  githubActivity?: GithubActivity;
};

/** 데모 환경에서 포트폴리오 전시를 체험할 수 있도록 제공하는 예시 프로젝트. 운영에서는 DB에 저장된 프로젝트만 사용한다. */
export const portfolioProjects: PortfolioProject[] = [
  {
    id: "simpleblog",
    name: "북마크블로그",
    kind: "web",
    isCompleted: true,
    description: "개발 과정과 트러블슈팅을 기록하고, 주제별로 모아 다시 읽는 개인 개발 블로그.",
    stack: ["Next.js", "TypeScript", "React Query", "Prisma", "MongoDB"],
    href: "/",
    media: {
      poster: "/portfolio/simpleblog/posts.webp",
      video: "/portfolio/simpleblog/preview.webm",
      frames: [
        { label: "게시글 탐색", src: "/portfolio/simpleblog/posts.webp", galleryPoster: "/portfolio/simpleblog/gallery-posts.webp" },
        { label: "컬렉션", src: "/portfolio/simpleblog/collections.webp", galleryPoster: "/portfolio/simpleblog/gallery-collections.webp" },
        { label: "마크다운 작성", src: "/portfolio/simpleblog/writing.webp", galleryPoster: "/portfolio/simpleblog/gallery-writing.webp" },
      ],
    },
    highlights: [
      { title: "게시글 탐색", description: "태그·기간 필터와 무한 스크롤로 개발 기록을 탐색한다." },
      { title: "컬렉션", description: "관련 게시글을 주제별로 묶고 순서대로 읽을 수 있도록 구성했다." },
      { title: "마크다운 편집", description: "마크다운 작성과 미리보기, 임시글 관리 기능을 제공한다." },
    ],
  },
];

export type PortfolioGalleryEntry = {
  project: PortfolioProject;
  frameIndex: number;
  image: string;
  text: string;
  alt: string;
};

function galleryCover(project: PortfolioProject) {
  return project.media.frames.find((frame) => frame.src === project.media.poster)?.galleryPoster ?? project.media.poster;
}

/** 프로젝트 개수와 관계없이 하나의 프로젝트에는 대표 표지 카드 하나만 만든다. 상세 화면은 카드 내부의 프리뷰로 사용한다. */
export function getPortfolioGalleryEntries(projects: PortfolioProject[]): PortfolioGalleryEntry[] {
  return projects.map((project) => ({
    project, frameIndex: -1, image: galleryCover(project), text: project.name, alt: `${project.name} 대표 화면`,
  }));
}

/** 대표 표지부터 순서대로 전환하며 동일한 주소는 한 번만 보여준다. */
export function getProjectPreviewImages(project: PortfolioProject, gallery = false): string[] {
  return [...new Set([gallery ? galleryCover(project) : project.media.poster,
    ...project.media.frames.map((frame) => gallery ? frame.galleryPoster ?? frame.src : frame.src)])];
}
