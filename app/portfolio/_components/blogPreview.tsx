"use client";

import { useId, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { FaBookBookmark } from "react-icons/fa6";
import { FiArrowLeft, FiBookOpen, FiFolder, FiMonitor, FiEdit3, FiSmartphone, FiMoon, FiSun, FiChevronRight, FiCornerDownRight } from "react-icons/fi";
import MarkdownPreview from "./markdownPreview";
import SpotlightCard from "./vendor/react-bits/SpotlightCard";
import SegmentedControl from "./vendor/arc-ui/segmented-control";

const demoPosts = [
  { id: "rendering", title: "서버 렌더링 이해하기", tag: "Next.js", summary: "서버와 클라이언트의 역할을 나눠 페이지를 구성하는 방법.", text: "서버에서 필요한 데이터를 먼저 조회하고, 상호작용이 필요한 영역만 클라이언트 컴포넌트로 구성할 수 있습니다." },
  { id: "query", title: "목록과 상세의 캐싱 전략", tag: "React Query", summary: "화면 특성에 맞춰 데이터를 조회하고 갱신하는 방법.", text: "목록의 최신성과 상세 화면의 초기 로딩을 함께 고려해 조회 정책을 분리하고, 변경 후에는 관련 캐시를 갱신합니다." },
  { id: "scroll", title: "무한 스크롤 구현하기", tag: "React Query", summary: "필요한 시점에 다음 페이지를 불러오는 목록.", text: "목록 끝에 도달했을 때 다음 페이지를 조회하고, 이미 불러온 결과를 유지해 자연스럽게 읽을 수 있도록 구성합니다." },
];

const demoCollections = [
  { id: "next", name: "Next.js 개발 기록", description: "렌더링과 페이지 구성", posts: [demoPosts[0]] },
  { id: "query", name: "데이터 조회와 캐싱", description: "캐싱·무한 스크롤", posts: demoPosts.slice(1) },
];

const previewFeatures = [
  { id: "posts", label: "게시글 탐색", icon: FiBookOpen, hint: "태그를 선택하거나 게시글을 열어보세요.", subtitle: "태그 필터 · 글 상세" },
  { id: "collections", label: "컬렉션", icon: FiFolder, hint: "컬렉션을 선택해 주제별 글을 확인해 보세요.", subtitle: "주제별 기록 모아보기" },
  { id: "markdown", label: "마크다운", icon: FiEdit3, hint: "텍스트를 입력하면 미리보기 화면에 반영돼요.", subtitle: "입력과 결과를 동시에" },
] as const;

type DemoPost = (typeof demoPosts)[number];
type Feature = (typeof previewFeatures)[number]["id"];

/** 기능 선택과 조작 가능한 기기 프리뷰를 상세 화면 안에 표시한다. 기기·테마 변경은 현재 체험 내용을 유지한다. */
export default function BlogPreview() {
  // 기능 전환 시 해당 데모를 새로 마운트하여 이전 입력과 선택을 초기화한다.
  const [feature, setFeature] = useState<Feature>("posts");
  // 데모에만 적용하는 기기와 테마. 실제 블로그 테마 및 데이터와 독립적이다.
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const active = previewFeatures.find((item) => item.id === feature)!;
  const reducedMotion = useReducedMotion();
  const indicatorId = useId();

  return (
    <div className="portfolio-preview">
      <div className="portfolio-showcase-sidebar">
        <div className="portfolio-feature-selector">
          <h3>기능 체험하기</h3>
          <div className="portfolio-preview-controls" aria-label="체험할 기능">
            {previewFeatures.map(({ id, label, icon: Icon, subtitle }) => (
              <button key={id} type="button" aria-label={label} aria-pressed={feature === id} onClick={() => setFeature(id)}>
                {feature === id && <motion.span className="portfolio-feature-indicator" layoutId={indicatorId} transition={{ duration: reducedMotion ? 0 : 0.34, ease: [0.16, 1, 0.3, 1] }} aria-hidden="true" />}
                <Icon className="portfolio-feature-icon" aria-hidden="true" />
                <span className="portfolio-feature-copy"><strong>{label}</strong><small>{subtitle}</small></span>
                <FiChevronRight className="portfolio-feature-arrow" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      </div>
      <SpotlightCard className="portfolio-stage" spotlightColor="#d2e5b7" spotlightSize={420} intensity={0.07} borderGlow={0.1} proximity={0} ambient={false} flare={false}>
        <div className="portfolio-stage-toolbar">
          <div className="portfolio-live-label"><span aria-hidden="true" /> 직접 조작할 수 있는 데모</div>
          <div className="portfolio-stage-actions" aria-label="미리보기 설정">
            <SegmentedControl
              className="portfolio-device-switch"
              label="미리보기 기기"
              value={device}
              onValueChange={(value) => setDevice(value === "mobile" ? "mobile" : "desktop")}
              options={[
                { value: "desktop", label: "웹", ariaLabel: "데스크톱 프리뷰", accessory: <FiMonitor aria-hidden="true" /> },
                { value: "mobile", label: "모바일", ariaLabel: "모바일 프리뷰", accessory: <FiSmartphone aria-hidden="true" /> },
              ]}
            />
            <button className="portfolio-preview-theme" type="button" aria-label={theme === "light" ? "프리뷰 다크 모드로 전환" : "프리뷰 라이트 모드로 전환"} onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
              {theme === "light" ? <FiMoon aria-hidden="true" /> : <FiSun aria-hidden="true" />}
            </button>
          </div>
        </div>
        <div className="portfolio-device-display">
          <div className="portfolio-browser" data-device={device} data-preview-theme={theme}>
            <div className="portfolio-browser-bar">
              <span className="portfolio-browser-dots" aria-hidden="true"><i /><i /><i /></span>
              <span className="portfolio-browser-address">북마크블로그 · 체험</span>
              <span className="portfolio-demo-label">예시 데이터</span>
            </div>
            <div className="portfolio-browser-viewport">
              <div className="portfolio-demo-brand"><FaBookBookmark aria-hidden="true" /><span>북마크블로그</span><small>개발 기록</small></div>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={feature} initial={{ opacity: reducedMotion ? 1 : 0, x: reducedMotion ? 0 : 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: reducedMotion ? 1 : 0, x: reducedMotion ? 0 : -8 }} transition={{ duration: reducedMotion ? 0 : 0.23, ease: [0.16, 1, 0.3, 1] }}>
                  {feature === "posts" && <PostDemo />}
                  {feature === "collections" && <CollectionDemo />}
                  {feature === "markdown" && <MarkdownPreview />}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
        <div className="portfolio-stage-footer">
          <p className="portfolio-preview-hint" aria-live="polite"><FiCornerDownRight aria-hidden="true" /><span>{active.hint}</span></p>
          <span>저장되지 않는 체험 화면</span>
        </div>
      </SpotlightCard>
    </div>
  );
}

/** 예시 글 목록의 필터와 선택된 글의 읽기 화면을 관리한다. */
function PostDemo() {
  const [tag, setTag] = useState("전체");
  const [post, setPost] = useState<DemoPost | null>(null);
  const filteredPosts = tag === "전체" ? demoPosts : demoPosts.filter((item) => item.tag === tag);
  if (post) return <PostReading post={post} onBack={() => setPost(null)} />;
  return <div>
    <h3 className="portfolio-demo-heading">모든 기록</h3>
    <div className="portfolio-demo-tags" aria-label="예시 글 태그">
      {["전체", "Next.js", "React Query"].map((item) => <button key={item} type="button" aria-pressed={tag === item} onClick={() => setTag(item)}>{item}</button>)}
    </div>
    <DemoPostList posts={filteredPosts} onSelect={setPost} />
  </div>;
}

/** 컬렉션 목록 → 묶음 안의 글 목록 → 읽기 화면을 전환한다. 뒤로 가면 직전 목록으로 복귀한다. */
function CollectionDemo() {
  const [collection, setCollection] = useState<(typeof demoCollections)[number] | null>(null);
  const [post, setPost] = useState<DemoPost | null>(null);
  if (post) return <PostReading post={post} onBack={() => setPost(null)} />;
  if (collection) return <div>
    <button type="button" className="portfolio-demo-back" onClick={() => setCollection(null)}><FiArrowLeft aria-hidden="true" /> 컬렉션 목록</button>
    <h3 className="portfolio-demo-heading">{collection.name}</h3>
    <DemoPostList posts={collection.posts} onSelect={setPost} />
  </div>;
  return <div>
    <h3 className="portfolio-demo-heading">컬렉션</h3>
    <div className="portfolio-demo-collections">
      {demoCollections.map((item) => <button key={item.id} type="button" onClick={() => setCollection(item)}>
        <span className="portfolio-collection-cover"><FiFolder aria-hidden="true" /></span>
        <strong>{item.name}</strong><span>{item.description} · 글 {item.posts.length}개</span>
      </button>)}
    </div>
  </div>;
}

/** 예시 글을 목록으로 표시하고 선택하면 해당 글을 부모에 전달한다. */
function DemoPostList({ posts, onSelect }: { posts: DemoPost[]; onSelect: (post: DemoPost) => void }) {
  return <div className="portfolio-demo-posts">
    {posts.map((post) => <button key={post.id} type="button" onClick={() => onSelect(post)}>
      <span><strong>{post.title}</strong><small>{post.summary}</small></span><PostThumbnail post={post} />
    </button>)}
  </div>;
}

/** 각 예시 글의 주제를 코드·데이터·목록 도형으로 표현하는 썸네일을 표시한다. */
function PostThumbnail({ post }: { post: DemoPost }) {
  return <span className={`portfolio-post-thumbnail thumbnail-${post.id}`} aria-hidden="true">
    {post.id === "rendering" ? <svg viewBox="0 0 60 40" fill="none"><path d="m20 12-9 8 9 8m20-16 9 8-9 8m-7-20-6 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg> : post.id === "query" ? <svg viewBox="0 0 60 40" fill="none"><rect x="9" y="10" width="16" height="20" rx="3" stroke="currentColor" strokeWidth="1.8"/><rect x="35" y="10" width="16" height="20" rx="3" stroke="currentColor" strokeWidth="1.8"/><path d="M25 17h10m-10 6h10" stroke="currentColor" strokeWidth="1.8" /></svg> : <svg viewBox="0 0 60 40" fill="none"><path d="M14 9h31M14 20h31M14 31h31" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/><path d="m49 24 4 5 4-5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>}
  </span>;
}

/** 선택된 예시 글의 본문을 표시한다. 뒤로 가기는 호출 화면이 관리한다. */
function PostReading({ post, onBack }: { post: DemoPost; onBack: () => void }) {
  return <div className="portfolio-demo-reading">
    <button type="button" className="portfolio-demo-back" onClick={onBack}><FiArrowLeft aria-hidden="true" /> 글 목록</button>
    <h3>{post.title}</h3><p className="portfolio-demo-reading-tag">{post.tag}</p><p>{post.text}</p>
  </div>;
}
