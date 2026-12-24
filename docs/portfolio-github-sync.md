# SimpleBlog 포트폴리오 GitHub 자동 갱신
- 운영 블로그의 /portfolio/manage 에서 기존 프로젝트를 편집하고 GitHub 저장소(예: MyeongwuKim/simpleblog), 기본 브랜치(main)를 저장합니다. 비워 두면 자동 표시가 해제됩니다.
- 각 저장소 기본 브랜치에 .github/workflows/blog-portfolio-sync.yml 워크플로를 추가합니다. push 또는 workflow_dispatch 시 GitHub-hosted runner가 최근 5개 커밋과 확인 가능한 활동 정보를 보내며, 별도의 OAuth client secret 또는 PAT가 필요하지 않습니다.
- 워크플로는 GitHub OIDC의 단기 서명 토큰을 발급받고, 서버가 고정 issuer/audience/owner ID, workflow path, branch, 이벤트, 만료 시각, SHA를 확인합니다.
- 관리자 연결에 해당하는 저장소와 브랜치의 활동만 공개 포트폴리오에 표시합니다. SimpleBlog 자체는 최초 연결 전에 데이터 저장이 가능하지만 프로젝트에 연결하지 않으면 공개되지 않습니다.
- 공개 저장소의 커밋 제목 및 확인 가능한 이슈/Vercel 상태를 최근 개발 기록으로 표시합니다. 비공개/내부 저장소는 갱신 날짜만 표시하며 저장소 이름/커밋 제목/해시를 공개하지 않습니다.
- 기존 수동 작성한 소개, 스택, 기능·문제 해결 사례, 이미지, 공개 여부, 완료 상태는 자동으로 변경하지 않습니다.
- Prisma postinstall/generate는 기존 배포에서 수행합니다. 새 MongoDB 컬렉션은 최초 성공한 기록 저장에서 사용됩니다. DB reset은 하지 않습니다.
- GitHub Actions 실행 내역에서 성공 응답을 확인합니다. 연결 전에 실행되어 skip된 다른 저장소는 기본 브랜치에 push하거나 수동 실행합니다.
- 배포가 아직 완료되지 않았거나 외부 환경 상태를 확인할 수 없으면 상태가 미확인일 수 있습니다. 공개 페이지 Next.js 캐시를 성공 저장 시 무효화합니다.
