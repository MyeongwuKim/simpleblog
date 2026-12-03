# SimpleBlog (1인개발)

> Next.js + Prisma + MongoDB 기반 개인 블로그 서비스

🔗 **Deployment URL**
👉 https://mw-simpleblog.vercel.app

------------------------------------------------------------------------

## 📌 Overview

-   Velog 스타일의 개인 블로그를 **Next.js App Router + React Query + Prisma(MongoDB)**로 구축
-   단순 CRUD가 아니라 **캐싱 전략/무한 스크롤/이미지 정리 자동화**까지 포함
-   글/컬렉션/댓글/프로필/임시글/태그 관리 기능을 운영 가능한 형태로 구현
-   최근에는 **세션 범위 최적화, 페이지별 코드 스플리팅, 이미지 로딩 최적화**를 집중 반영
-   배포: https://mw-simpleblog.vercel.app

------------------------------------------------------------------------

## 🚀 Key Improvements

### 1) Post 캐싱 전략 분리

-   문제: 목록은 최신성이 중요하지만, 상세는 첫 로딩 체감이 중요
-   해결:
    -   목록: prefetch 제거 + fresh fetch
    -   상세: prefetch + `staleTime: 0` + `revalidateTag`
    -   mutation 시 `setQueryData`/`invalidateQueries`로 UI/서버 캐시 동기화
-   결과: 목록 최신성 유지와 상세 초기 체감속도를 동시에 확보

### 2) 무한 스크롤 및 읽기 페이지 최적화

-   문제: refetch 과다/불필요 렌더링으로 스크롤 UX 저하 가능성
-   해결:
    -   `useInfiniteQuery` + 화면 특성별 `staleTime` 조정
    -   필요한 곳에만 `useMemo`/`useCallback` 적용
    -   post 상세 TOC/markdown 렌더링 책임 분리
-   결과: 스크롤 흐름을 유지하면서 데이터 일관성 확보

### 3) 고아 이미지 자동 정리

-   문제: 글 삭제/수정/취소 시 Cloudflare 이미지가 남는 orphan 이슈
-   해결:
    -   `postId` null 이미지를 기준으로 orphan 식별
    -   Vercel Cron + Cloudflare API + DB 정리 배치 구성
-   결과: 불필요 저장소 누수 방지 및 운영 비용 관리

### 4) 탭 페이지 최초 진입 속도 개선

-   문제: 탭 전환은 빨랐지만, 최초 진입 시 컬렉션 이미지와 방명록 목록이 늦게 표시됨
-   원인:
    -   게시글·컬렉션·방명록·임시글 목록이 하나의 클라이언트 모듈에 묶여 있어 다른 탭의 의존성까지 초기 번들에 포함됨
    -   컬렉션과 방명록은 클라이언트 초기화 이후 목록 API를 요청하고, 컬렉션 이미지는 폴더 컴포넌트가 로드된 후 요청하는 구조였음
-   해결:
    -   탭별 목록 모듈을 분리하고, 구문 강조용 CodeMirror 모듈은 언어가 지정된 코드 블록에서만 로드
    -   컬렉션·방명록의 첫 페이지를 서버에서 조회해 `Suspense`로 스트리밍하고, 이후 페이지는 기존 `useInfiniteQuery`로 조회
    -   컬렉션 첫 두 카드의 미리보기 이미지를 사전 로딩하여 폴더 모듈 로딩과 병렬로 요청
-   결과:

| 페이지 | First Load JS | 감소율 | LCP (개선 전 → 후) |
| --- | ---: | ---: | ---: |
| 게시글 | 331 → 202kB | 39% | 156 → 136ms |
| 컬렉션 | 282 → 133kB | 53% | 564 → 364ms |
| 방명록 | 299 → 222kB | 26% | 228 → 88ms |

컬렉션 목록 표시 시간은 175 → 53ms, 방명록은 207 → 78ms로 줄었다. 기존 탭 사전 로딩과 데이터 캐싱을 유지하여 탭 전환은 29~53ms로 측정되었다.

> 측정 조건 (2026.12.03): First Load JS는 Next.js 프로덕션 빌드 출력 기준이며, 표시 시간은 로컬 Chromium 1440×900에서 브라우저 캐시 없이 직접 진입한 3회 측정의 중앙값이다. 운영 배포 환경의 측정값은 아니며, 실제 네트워크와 데이터 규모에 따라 달라질 수 있다. 포트폴리오는 직접 수정하지 않아 개선율 산정에서 제외했다.

------------------------------------------------------------------------

## 🧾 Recent Optimization Log (2026.03.18 ~ 2026.03.21)

-   **2026.03.18**
    -   이미지 variant(`thumbnail`/`avatar`) 적용, 불필요 `priority` 제거
    -   Write `Editor`/`Preview` dynamic import 분리
-   **2026.03.19**
    -   UI overlay(모달/토스트) 흐름 정리, 전역 toast bridge 제거
    -   Post/Profile/Write 화면 단위 코드 스플리팅 적용
    -   comments reCAPTCHA dynamic import 분리
-   **2026.03.21**
    -   SessionProvider를 전역에서 라우트 범위로 축소(`SessionBoundary`)
    -   header/analytics의 세션 체크 경량화(`/api/auth/session`)
    -   컬렉션 API `mode=post` 경량 응답 추가
    -   폰트 preload/fallback 정리

------------------------------------------------------------------------

## 🛠 Technology Stack

-   **Frontend:** Next.js 14/15, React, TypeScript, React Query v5,
    TailwindCSS, Flowbite-React
-   **Backend:** Prisma, MongoDB
-   **Testing:** Jest, MSW
-   **Deployment:** Vercel

------------------------------------------------------------------------

## ✅ Test & Quality

-   현재 테스트 상태: **9 suites / 33 tests 통과**
-   `npm run lint` 기준 ESLint warning/error 없음
-   1인 개발 특성상 전수 테스트보다 **회귀 위험이 큰 핵심 로직 우선**으로 테스트 작성
-   커버한 핵심 유틸:
    -   `getFormatImagesId` (markdown 이미지 ID 추출)
    -   `formatRelativeTime` / `formateDate` (시간/날짜 표기)
    -   `getDeliveryDomain` (Cloudflare URL 생성)
    -   `setScrollValue` / `getScrollValue` (scroll state 저장/복원)

------------------------------------------------------------------------

## ⚙️ Setup & Usage

``` bash
# demo mode (in-memory db)
npm run demo

# local development
npm run dev

# test
npm test -- --runInBand

# production build
npm run build
```
