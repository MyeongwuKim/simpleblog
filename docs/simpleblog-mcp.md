# SimpleBlog MCP (ChatGPT 블로그 관리)

기존 Next.js App Router + Prisma/MongoDB, 카카오 관리자 로그인 위에 opt-in MCP endpoint를 추가합니다.
기존 사이트의 UI나 쓰기 API 경로를 바꾸지 않습니다. 도구 이름·스키마만 로그인 없이 검색할 수 있고, 실제 도구 실행, OAuth 토큰 발급, 임시글 목록/본문은 인증 없이 접근할 수 없으며 데모 환경에서는 MCP가 비활성화됩니다.

## 제공 도구

| 도구 | 기능 |
| --- | --- |
| list_posts | 공개 글 / 임시글 목록, 제목 검색·페이지 분할 |
| get_post | ID 기준 본문(Markdown), 태그, 공개 상태, 최신 수정 시각 |
| create_draft | 새 임시글 저장 (공개하지 않음), 제목·본문·slug·태그 |
| update_post | 기존 제목·본문·요약 수정. 공개 글 수정은 별도 확인 필요 |
| publish_draft | 임시글 공개 발행. 명시적인 발행 확인 필요 |
| list_portfolio_projects | 프로젝트 목록 조회 (공개/비공개) |
| get_portfolio_project | 소개, 기술 스택, 기능/트러블슈팅, poster, frames 및 최신 수정 시각 조회 |
| create_portfolio_project | 신규 비공개 프로젝트 등록 (공개 전환은 관리자 편집 화면에서) |
| update_portfolio_project | 소개·기술 스택·기능/트러블슈팅 부분 수정 (공개 프로젝트는 명시적 확인 필요) |
| upload_portfolio_image | 첨부 파일 한 장을 대표 또는 상세 이미지로 등록·교체 |
| edit_portfolio_images | 상세 이미지 순서 변경·제거·대표 지정 |

신규 포트폴리오는 항상 비공개로 생성되며 같은 이름의 기존 프로젝트를 확인합니다. 서비스 주소·기간은 기존 관리자 편집기에서 추가하고 공개 여부를 설정합니다. GitHub 연결은 선택 사항이며 본인 저장소만 가능합니다.

포트폴리오 수정에는 get_portfolio_project의 project.id 및 updatedAt을 사용합니다. 제공한 stack/highlights 배열은 해당 목록 전체를 대체하고, 생략한 필드는 유지됩니다. update_portfolio_project는 이미지·서비스 링크·기간·완료/공개 상태·GitHub 연결을 변경하지 않습니다. 기존 관리자 OAuth의 blog:read/blog:write를 그대로 사용하며 추가 환경변수는 없습니다. 연결 후 도구 목록을 새로고침하세요.

### 포트폴리오 이미지 관리

1. get_portfolio_project로 대상을 확인하고 두 도구에 project_id와 expected_updated_at을 전달합니다. 공개 프로젝트는 변경 내용을 보여주고 사용자가 승인한 경우에만 confirm_public_update를 true로 지정합니다. 연속 작업에는 직전 응답의 project.updatedAt을 사용합니다.
2. upload_portfolio_image의 file은 [ChatGPT 첨부 파일](https://developers.openai.com/plugins/reference#file-apis)입니다. JPG·PNG·WebP 한 장당 최대 4MB입니다. target이 poster면 대표를 교체하고 frame이면 상세 끝에 추가합니다. 상세는 최대 6장이며 position을 주면 해당 위치를 교체합니다. label은 최대 80자입니다.
3. edit_portfolio_images에서 action이 reorder이면 전체 순서를 order로 전달합니다. 예를 들어 [3,1,2]는 세 번째를 맨 앞으로 이동합니다. remove와 promote는 position으로 상세 한 장을 지정합니다. 번호는 1부터 시작합니다. promote는 기존 대표를 해당 상세 위치에 남깁니다. 필수 대표 이미지는 교체만 가능합니다.
4. 비공개 프로젝트도 Cloudflare 파일 URL은 공개 접근이 가능합니다. 임시 다운로드 링크는 저장하지 않습니다. 도구 호출 실패 시 프로젝트를 다시 조회한 뒤 재시도하세요. 관리자 편집기에 충돌 안내가 나오면 새로고침 후 변경 내용을 확인하세요.

기존 CF_ACCOUNT, CF_TOKEN과 CRON_SECRET 설정을 사용합니다. 업로드 시 Image에 기록하며, 프로젝트 저장 실패·교체·삭제 후에는 기존 /api/cleanup에서 **업로드한 지 24시간 이상**이고 참조가 없는 파일만 정리합니다. 이전에 추적되지 않은 파일은 자동 삭제하지 않습니다.

#### 첨부 파일 전달 오류 확인

ChatGPT가 최상위 `file` 인수에 `download_url`과 `file_id`를 함께 전달해야 합니다. 서버는 ChatGPT의 로컬 경로를 열거나 파일 ID를 단독으로 다운로드 주소로 변환할 수 없습니다. 아래 오류는 Cloudflare로 전송하기 전에 발생합니다.

| 오류 코드 | 확인할 내용 |
| --- | --- |
| ATTACHMENT_UNRESOLVED | 경로·ID만 전달되었거나 파일 참조가 불완전합니다. 연결의 도구 목록을 새로고침하고 원본 파일을 다시 첨부하세요. |
| ATTACHMENT_URL_INVALID | HTTPS 주소, 인증 정보나 별도 포트가 포함되었는지 확인하세요. |
| ATTACHMENT_HOST_BLOCKED | 다운로드 호스트 또는 경로가 허용 범위 밖입니다. 확인이 필요하면 호스트명만 공유하세요. |
| ATTACHMENT_BLOB_INVALID | 확인된 Azure 계정이지만 파일 경로나 단일 파일 읽기용 임시 서명 형식이 맞지 않습니다. 서명 값은 공유하지 마세요. |
| ATTACHMENT_FETCH_FAILED | 연결 실패, 리디렉션 또는 다운로드 응답 오류입니다. 403 등 응답 상태가 있으면 함께 확인하세요. |

Vercel Runtime Logs에서 `/mcp` 요청을 선택하고 `[mcp.portfolio.attachment]`를 검색합니다. 권한과 프로젝트 검사를 통과하면 파일 주소 검증 직전에 한 번 기록됩니다. 예를 들어 다음 로그는 두 필드가 문자열로 전달됐지만 HTTP(S) 호스트를 확인할 수 없었다는 뜻입니다.

```json
{"file":{"download_url":"string","file_id":"string"},"hostname":null}
```

알 수 없는 필드는 이름과 값 대신 `unknownFields` 개수만 표시합니다. 서명된 URL, 쿼리 문자열, 파일 ID, 토큰은 진단 자료에 포함하지 마세요.

### 게시글 관리

수정과 발행에는 get_post의 updatedAt이 필요합니다. 최신 버전이 아닌 경우 실패하여 덮어쓰기를 방지합니다. 새로운 글은 항상 임시글이고 삭제 도구는 제공하지 않습니다.
기존 글의 태그/slug/컬렉션/썸네일/이미지 연결은 보존하며, Cloudflare 이미지 또는 영상 URL을 삭제하거나 새로 추가하는 편집은 기존 블로그 편집기에서 해야 합니다.
발행 시 태그의 임시 상태를 해제하고 기존 Next.js 캐시 태그를 무효화합니다.

## 운영 배포 전 준비

1. 변경을 리뷰하고 테스트합니다.
2. Vercel의 환경변수에 아래 값을 **서버 전용**으로 추가합니다. 실제 비밀은 코드나 GitHub에 올리지 않습니다.
   - SIMPLEBLOG_MCP_ENABLED=true (기본 비활성화, 테스트 전에는 false 유지)
   - SIMPLEBLOG_MCP_ORIGIN=https://mw-simpleblog.vercel.app (운영 URL과 정확히 일치, 끝에 슬래시 없음; NEXTAUTH_URL과 같은 origin)
   - SIMPLEBLOG_MCP_CLIENT_ID=simpleblog-chatgpt (공개 client ID)
   - SIMPLEBLOG_MCP_CLIENT_SECRET: `openssl rand -hex 32`로 생성한 비밀 값 (최소 32자)
   - SIMPLEBLOG_MCP_OWNER_EMAIL: 기존 카카오 관리자 로그인에 허용된 이메일
   - SIMPLEBLOG_MCP_REDIRECT_URI: 기본은 https://chatgpt.com/connector_platform_oauth_redirect. ChatGPT 연결 관리 화면에 다른 정확한 콜백 주소가 표시되면 그 주소로 지정합니다.
3. 기존 Prisma postinstall/generate로 추가된 McpCredential 모델의 클라이언트를 생성합니다. MongoDB에서는 별도 SQL 마이그레이션이 없으며 새 컬렉션의 _id가 토큰 해시의 고유 키가 됩니다. 기존 MongoDB 데이터와 연결을 유지합니다. 운영 DB의 강제 schema reset은 금지합니다.
4. Vercel 재배포 후 /mcp 및 Discovery endpoint를 검사합니다.

## ChatGPT 연결

ChatGPT 웹의 Plugins에서 Add custom MCP server를 선택합니다 (계정/워크스페이스에서 기능을 지원해야 함).
- 이름: SimpleBlog
- Server URL: https://mw-simpleblog.vercel.app/mcp
- 인증: OAuth 또는 인증 없음 (혼합 인증), 사용자 정의 OAuth 클라이언트(static client credentials). 모든 실제 도구는 OAuth가 필수이며, 혼합 인증은 도구 이름/스키마 discovery만 허용합니다.
- Client ID / Client secret: 위에서 설정한 동일 값
- Scope: blog:read blog:write (읽기 전용으로 연결하려면 blog:read)

정확한 callback URI, issuer, resource 주소가 일치해야 합니다. 기존 카카오 관리자 계정으로 로그인하고 SimpleBlog MCP 권한 동의 화면에서 연결을 허용합니다. 기존 플러그인에서 도구가 보이지 않으면 혼합 인증으로 변경하고 설정에서 도구 목록을 새로고침합니다. 권한 승인 뒤 설치된 플러그인을 대화에서 @SimpleBlog로 선택합니다.

예: "최근 글 목록 보여줘", "내가 제공한 개요로 기술 글 초안을 작성해서 임시 저장해 줘", "이 임시글의 내용을 보여줘", "확인한 이 임시글을 발행해 줘".

OAuth discovery:
- /.well-known/oauth-protected-resource/mcp
- /.well-known/oauth-authorization-server
- /mcp/authorize
- /mcp/token

인증은 고정 등록 클라이언트, 정확한 콜백 allowlist, PKCE S256, 서명 및 만료 시간이 있는 사용자 동의, 재사용 방지 authorization code, 해시 저장 bearer token, resource/audience 및 scope 검사로 제한됩니다. OAuth access token은 1시간, rotating refresh token은 30일(갱신일 기준)입니다. 발급/검증은 서버에서 처리합니다. 비밀을 교체하거나 SIMPLEBLOG_MCP_ENABLED를 false로 두면 기존 토큰이 무효화됩니다. 새 OAuth 승인 시 만료된 인증 레코드를 정리합니다.

## 검증

- 배포 전 기존 앱의 `npm test -- --runInBand`, `npm run build` 실행.
- 새 단위 테스트만 실행: `npm test -- --runInBand tests/lib/mcpAuthPrimitives.test.ts tests/lib/mcpPostInputs.test.ts`.
- 운영 활성화 후 unauthenticated `curl -i https://mw-simpleblog.vercel.app/mcp`는 401과 WWW-Authenticate OAuth discovery URL을 반환해야 합니다. 비활성화하면 503.
- 인증 없는 POST tools/list는 정적 도구 스키마 11개를 반환하고 모든 도구에 OAuth securitySchemes가 있어야 합니다. POST tools/call은 토큰 없이 실행되지 않고 OAuth challenge 오류를 반환합니다.
- 로그인하지 않은 /api/temp 요청이 401인지 확인하고, 공개 /api/post 및 공개 글 조회가 정상인지 확인합니다.
- ChatGPT에서 읽기 도구부터 확인하고, 별도 테스트 글을 사용해서 임시 저장 → 조회 → 수정 → 조회를 확인합니다. 공개 발행은 사용자가 명시적으로 승인한 테스트 글로만 진행합니다.
- 실패 시 요청을 자동 재전송하지 말고 list_posts/get_post로 실제 반영 여부를 확인합니다.

공식 참고: https://developers.openai.com/plugins/build/auth 및 https://developers.openai.com/plugins/deploy/connect-chatgpt

