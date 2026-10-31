# ColonRun (콜론런)

대장암 예방·생존자를 위한 중강도 운동 코치 PWA.

연구의 출발점: **운동이 도움이 된다는 것은 알지만, 어떤 운동을 얼마나 어떻게 해야 하는지는 모른다.**

v16은 오늘 가능한 시간·컨디션을 종류·시간·강도·수행 순서로 연결하고, 타이머와 실제 운동 기록까지 이어진다. 주간 AI 제안은 목표를 덮어쓰지 않고 요일과 시간을 함께 저장한다. LARS는 근거 안내를 제공하며 개인별 재활 처방은 아직 구현하지 않았다.

로컬 확인: `npm ci` → `python build.py` → `npm run dev` → http://127.0.0.1:8766

- 기본 로직/API: `npm test`
- 브라우저 회귀검사: `npm run test:browser` (Microsoft Edge 필요, 임시 결과 `D:\temp\colonrun-v16`)
- 로컬 개발 서버에는 Workers AI 바인딩이 없으므로 실제 AI 요청은 기본 계획으로 대체된다. 테스트의 모의 AI 응답은 실제 모델 품질 검증이 아니다.
- 구현·보안·검증 상태와 남은 작업: [todo.md](todo.md).
- 2026-10-31 v20 운영 배포 완료. 코스를 이름과 함께 최대 10개 기기에 저장하고, 경로 서버 재요청 없이 불러오며 이름 변경·삭제할 수 있다. 경로 요청을 직렬화하고 연결 실패와 경로 없음을 구분한다. 현재 위치/지도 클릭으로 출발점과 별도 귀환점을 선택하고 즉시 표시한다. 홈은 오늘의 운동·시작·주간 실적 중심으로 간소화하고 방법과 주간 계획은 펼쳐서 본다. 실제 AI 주간 계획 적용 → 새로고침 보존 → 타이머 → 기록 저장을 운영 URL에서 확인했다.

- 웹앱: https://colonrun.pages.dev
- 빌드: `python3 build.py`
- 배포: `node scripts/deploy_pages.mjs colonrun` (환경변수 CLOUDFLARE_PAGES_TOKEN 필요, 기존 colonrun/main만 허용)

운영 배포는 위 Pages 스크립트를 사용한다. `deploy-modex.js`와 `wrangler.jsonc`는 이전 Workers 배포 자료이며 현재 운영 배포에 사용하지 않는다.
