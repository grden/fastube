# web_jnd_test

영상 재생 속도 차이를 사용자가 어느 정도부터 감지하는지 측정하기 위한 React/Vite JND 실험 웹사이트입니다.

## 실행

```bash
npm install
npm run dev
```

## 주요 경로

- `/`: 시작 화면.
- `/videos`: 테스트 영상 목록.
- `/test`: 두 속도 조건을 비교하는 기본 JND 테스트.
- `/go`: 단일 영상 기반 테스트 플로우.
- `/gradual-test`: 속도가 점진적으로 변하는 조건을 확인하는 테스트.
- `/result`, `/goresult`: 결과 화면.

## 주요 파일

- `src/app/router.tsx`: 전체 라우팅.
- `src/app/routes/start.tsx`: 시작 화면.
- `src/app/routes/videos.tsx`: 영상 목록 화면.
- `src/app/routes/test.tsx`: 기본 속도 비교 테스트.
- `src/app/routes/go.tsx`: 단일 영상 테스트.
- `src/app/routes/gradual-test.tsx`: 점진적 배속 변화 테스트.
- `src/app/routes/result.tsx`, `src/app/routes/goresult.tsx`: 결과 화면.
- `src/constants/speed.ts`: 비교할 배속 쌍. 현재 1.00x와 1.03~1.15x 사이의 양방향 비교가 들어 있습니다.
- `src/constants/videos.ts`: 테스트 영상 이름, 파일 경로, 시작 지점, 재생 길이.
- `src/store/atoms.ts`: Jotai 상태 저장.
- `public/videos/`: 테스트에 쓰는 영상 asset.

## 참고

- 큰 영상 파일이 포함되어 있습니다. GitHub 업로드 시 Git LFS 사용 여부를 확인해야 합니다.
- `package.json`에는 npm script가 있고, `yarn.lock`도 함께 있습니다. 실제 운용에서 npm/yarn 중 하나로 정리하는 것이 좋습니다.
