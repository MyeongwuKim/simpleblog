export type PortfolioProject = {
  id: string;
  name: string;
  kind: "web" | "mobile";
  description: string;
  stack: string[];
  href: string;
  /** 목록 표지와 순서대로 전환되는 화면 캡처. video는 이전 저장본과의 호환을 위해 유지한다. */
  media: { poster: string; video?: string; frames: { label: string; src: string; galleryPoster?: string }[] };
  highlights: { title: string; description: string }[];
};

/** 데모 환경에서 포트폴리오 전시를 체험할 수 있도록 제공하는 예시 프로젝트. 운영에서는 DB에 저장된 프로젝트만 사용한다. */
export const portfolioProjects: PortfolioProject[] = [
  {
    id: "simpleblog",
    name: "북마크블로그",
    kind: "web",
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

/** 단일 프로젝트는 대표 표지와 기능별 화면, 여러 프로젝트는 각각의 대표 표지를 전시한다. */
export function getPortfolioGalleryEntries(projects: PortfolioProject[]): PortfolioGalleryEntry[] {
  const coverEntry = (project: PortfolioProject): PortfolioGalleryEntry => ({
    project, frameIndex: -1, image: galleryCover(project), text: project.name, alt: `${project.name} 대표 화면`,
  });
  if (projects.length === 1 && projects[0].media.frames.length > 1) {
    const project = projects[0];
    const frames = project.media.frames.map((frame, frameIndex) => ({
      project, frameIndex, image: frame.galleryPoster ?? frame.src, text: frame.label,
      alt: `${project.name} ${frame.label} 예시 화면`,
    }));
    return project.media.frames.some((frame) => frame.src === project.media.poster) ? frames : [coverEntry(project), ...frames];
  }
  return projects.map(coverEntry);
}

/** 대표 표지부터 순서대로 전환하며 동일한 주소는 한 번만 보여준다. */
export function getProjectPreviewImages(project: PortfolioProject, gallery = false): string[] {
  return [...new Set([gallery ? galleryCover(project) : project.media.poster,
    ...project.media.frames.map((frame) => gallery ? frame.galleryPoster ?? frame.src : frame.src)])];
}
