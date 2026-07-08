# FastTube Research

연구 문서, 참고 논문 PDF/정리, 실험용 웹사이트 및 확장 프로그램, 로컬 서버 등을 포함합니다.

## 디렉토리 구조

```text
.
├── apps/
│   ├── web_youtube_ad/          # YouTube 광고 실험 웹사이트
│   ├── web_jnd_test/            # JND 배속 감지 실험 웹사이트
│   └── chrome_extension/        # FastTube 크롬 익스텐션
├── docs/
│   ├── research/                # 연구 노트, 방법론, 데이터 수집 구조 등
│   └── literature/              # 참고 논문, 정리
├── server/                      # progressive URL 로컬 서버 바이너리
├── .agents/                     # 연구 보조용 agent skills
├── .claude/                     # Claude Code용 hooks, skills, 설정
└── .codex/                      # Codex용 hooks, 설정
```

## apps/

- [`apps/web_youtube_ad`](apps/web_youtube_ad/README.md): YouTube와 유사한 UI에서 광고 조건에 따른 사용자 반응을 확인하기 위한 실험 웹사이트
- [`apps/web_jnd_test`](apps/web_jnd_test/README.md): 사용자가 영상 간 배속 차이를 어느 정도부터 감지하는지 확인하기 위한 JND 실험 웹사이트
- [`apps/chrome_extension`](apps/chrome_extension/README.md): 실제 YouTube 페이지에서 적응형 배속을 적용하는 크롬 익스텐션

## docs/

- [`docs/research/research_note.md`](docs/research/research_note.md): 날짜별 연구 진행 상황 및 방향, 실험 설계 변경, 파일럿 결과 등을 기록한 메인 연구 노트
- [`docs/research/collected_data.md`](docs/research/collected_data.md): FastTube가 수집하는 데이터 및 엔드포인트 정리
- [`docs/research/methodology.md`](docs/research/methodology.md): 적응형 배속 시스템 구현 근거 및 구체적인 방법을 정리
- [`docs/research/test_videos_list.md`](docs/research/test_videos_list.md): 실험에 사용할 후보 영상 목록
- [`docs/research/theoretical_background.md`](docs/research/theoretical_background.md): 이론적 배경 정리
- [`docs/literature/note/adaptive_speed.md`](docs/literature/note/adaptive_speed.md): 적응형 배속 관련 논문 정리
- `docs/literature/pdf/`: 참고 논문 PDF 모음

## server/

- `server/server_unix`: macOS/Linux에서 실행하는 progressive URL 로컬 서버
  - progressive URL은 video와 audio가 하나로 합쳐진 단일 유튜브 스트림의 URL이다. 사용자가 직접 접근하기 어렵지만, ffmpeg등 라이브러리의 영상 분석 작업 시 필요하므로 해당 서버가 필요.
- `server/server_windows/`: Windows용 progressive URL 로컬 서버

## 그 외 연구 보조를 위한 AI 설정

- `.agents/`: agent가 연구 작업에 사용할 skill 정의해 놓았습니다. `scientific-brainstorming`은 연구 아이디어 브레인스토밍, `scientific-critical-thinking`은 실험 설계와 근거 검토용입니다.
- `.claude/`: Claude Code에서 사용할 skill과 위험 명령 차단 hook 설정입니다.
- `.codex/`: Codex에서 사용할 위험 명령 차단 hook 설정입니다.

## 기타 외부 링크 모음

### 관련 연구
- [배속 논문 정리](https://docs.google.com/document/d/1Pf57MDZDFogxwKPI3-6CQJsE2OSgv_F_WF__O0h3P4A/edit?usp=sharing) (Google Docs)
- [2025-2 김은호 관련연구](https://docs.google.com/presentation/d/1kFkC3k1ZFqglmBRdmq579_LsYhfDjPvg8cFGSASMolE/edit?usp=sharing) (Google Slide)

### 연구 내용
- [Methodology](https://docs.google.com/document/d/1irZT-ebieaOdmuaAA6zKKzkwdvB4xRM7HbZLIQnNrH8/edit?usp=sharing) (Google Docs) - 해당 문서는 [`docs/research/methodology.md`](docs/research/methodology.md)로 이동함

### 프레이밍
- [Xmind](https://app.xmind.com/share/aW1rUSF6?xid=2gkTX0SH) (Xmind)
- [논문 프레임](https://www.figma.com/board/GclBN1OyP2t74kPgm2VMqP/%EB%85%BC%EB%AC%B8-%ED%94%84%EB%A0%88%EC%9E%84?node-id=0-1&t=2YR19sFGqsmHwgtC-1) (Figma)

### 실험을 위해 배포된 웹사이트
현재 Vercel을 사용해 호스팅 되고 있으나 여러 이유로 종료될 수 있습니다. 만약 접속이 안 되거나 업데이트를 하고 싶다면, `apps/`의 프로젝트를 직접 호스팅 할 수 있습니다.
- [YouTube 광고 실험 웹사이트](https://test-tube-khaki.vercel.app/) (`apps/web_youtube_ad/`)
- [JND 배속 감지 실험 웹사이트](https://jnd-test.vercel.app/) (`apps/web_jnd_test/`)