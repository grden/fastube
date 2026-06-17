# web_youtube_ad

YouTube와 유사한 화면에서 광고 조건, 1.05x 배속, 절약 시간 표시가 사용자 경험에 미치는 영향을 비교하기 위한 React/Vite 실험 웹사이트입니다.

## 실행

```bash
npm install
npm run dev
```

## 실험 조건

- `/control`: 15초 고정 광고, 절약 시간 표시 없음.
- `/a1`: 10초 고정 광고, 절약 시간 표시.
- `/a2`: 10초 스킵 가능 광고. 광고를 스킵하면 이후 배속은 1.0x로 전환되고 절약 시간은 0으로 고정.
- `/b1`: 첫 번째 영상을 1.05x로 보고 절약 시간을 표시한 뒤, 두 번째 영상에서 10초 고정 광고 노출.
- `/b2`: 첫 번째 영상을 1.05x로 보고 절약 시간을 표시한 뒤, 두 번째 영상에서 2x 5초 스킵 광고 노출.
- `/:conditionId/sample`: 짧은 샘플 영상으로 같은 조건을 테스트하는 경로.

## 주요 파일

- `src/App.tsx`: 라우팅과 전체 YouTube형 레이아웃.
- `src/pages/ExperimentRunner.tsx`: 조건별 상태 전환 로직. 피드, 영상 시청, 광고 완료, 스킵, 다음 영상 전환을 처리합니다.
- `src/pages/FeedPage.tsx`: YouTube 홈/피드처럼 보이는 시작 화면.
- `src/pages/WatchPage.tsx`: 영상 시청 화면.
- `src/components/AdOverlay.tsx`: 광고 오버레이와 스킵 동작.
- `src/components/SavedTimeBadge.tsx`: 절약 시간 표시 배지.
- `src/components/YoutubeLikeVideoPlayer.tsx`: 영상 재생, 배속 적용, 종료 이벤트 처리.
- `src/utils/conditions.ts`: `control`, `a1`, `a2`, `b1`, `b2` 조건 설정.
- `src/data/videos.ts`: 실험 영상 메타데이터와 asset 경로.
- `public/assets/videos/`: 본 실험용 영상.
- `public/assets/media/`: 샘플/광고용 짧은 영상.
- `metrics.md`: 설문 문항 초안.
- `cursor_prompt.md`: 구현 요구사항과 프롬프트 기록.

## 배포/빌드

```bash
npm run build
npm run preview
```

`vercel.json`이 있어 Vercel 배포를 염두에 둔 구조입니다.
