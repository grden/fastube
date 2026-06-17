# chrome_extension

실제 YouTube 페이지에 주입되어 adaptive speed, fixed speed, 절약 시간 계산을 처리하는 Chrome extension입니다. Manifest V3 기반이며 별도 빌드 과정 없이 폴더를 그대로 로드합니다.

## 실행

1. Chrome에서 `chrome://extensions`를 엽니다.
2. Developer mode를 켭니다.
3. Load unpacked로 이 폴더를 선택합니다.
4. options 페이지에서 `clientId`를 입력합니다.

## 주요 파일

- `manifest.json`: extension 권한, host permission, service worker, popup/options 등록.
- `background.js`: YouTube 탭 감지, content script 주입, 쿠키 수집, 로컬 서버 proxy, focus 이벤트 처리.
- `content_script.js`: YouTube video element 감지, 서버 segment 기반 배속 적용, fixed/smart mode 전환, 절약 시간 계산.
- `popup.html`, `popup.js`: popup UI. smart/fixed mode와 누적 절약 시간을 표시합니다.
- `options.html`, `options.js`: 사용자 `clientId` 입력/저장 화면.
- `api.md`: extension이 사용하는 서버 API 설명.
- `assets/icons/`: extension 아이콘.

## 서버 연동

- `https://uxc.eunnho.store:5001/`: adaptive speed segment 관련 서버.
- `https://uxc.eunnho.store:8001/`: block/time tracking, ESM 응답 관련 서버.
- `http://127.0.0.1:42424/`: progressive URL을 얻기 위한 선택적 로컬 서버.

## 주의

`manifest.json`에 Chrome extension key가 포함되어 있습니다. 공개 저장소에 올리기 전에 유지할지 제거할지 확인해야 합니다.
