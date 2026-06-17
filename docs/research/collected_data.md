# 앱 데이터 수집 구조 (FastTube)

> 작성일: 2026-03-09

---

## 사용자 식별자

모든 데이터는 앱 최초 실행 시 사용자가 입력한 이름(`saved_username`)을 키로 서버에 전송됩니다.  
`SharedPreferences`에 로컬 저장 후, 각 API 요청에 포함됩니다.

---

## 서버 엔드포인트 & 수집 데이터

모든 서버는 `https://uxc.eunnho.store` 도메인을 사용합니다.

---

### 1. 영상 재생 로그 (`:8001/playback-log`)

- **전송 시점**: `addData()` 누적 10회 → 배치(batch) 전송
- **관련 파일**: `save_data_controller.dart`, `http_service_v3.dart`

| 필드 | 설명 |
|------|------|
| `url` | 영상 URL (타입 포함, e.g. `shorts_xxxxx`) |
| `userSave` | 사용자가 직접 절약한 시간 (초) |
| `serviceSave` | 서비스 자동 절약 시간 (초) |
| `userTime` | 실제 시청 시간 (초) |
| `timestamp` | KST 기준 이벤트 발생 시각 |
| `currentUserRates` | 재생 중 사용자 배속값 목록 |
| `newRates` | 변경된 배속값 목록 |
| `currentTimes` | 영상 재생 위치(초) 목록 |

---

### 2. ESM 설문 응답 (`:8001/answer`)

- **전송 시점**: 블록 화면 해제 시 `EndSurveyPopup` 팝업에서 제출
- **관련 파일**: `http_service_v3.dart` (`ESMApiService`)

| 필드              | 설명                                                         |
| --------------- | ---------------------------------------------------------- |
| `videoId`       | 직전 시청 영상 ID                                                |
| `purpose`       | 시청 목적 (1: 휴식/오락, 2: 정보 탐색, 3: 소통/공감, 4: 다른 활동하며 시청, 5: 기타) |
| `purposeEtc`    | 기타 선택 시 직접 입력 내용                                           |
| `naturalness`   | 배속 자연스러움 점수 (1~7)                                          |
| `reason`        | 자연스러움 점수에 대한 자유 서술 이유 (5자 이상)                              |
| `isSpeedAdjust` | 배속 조절 여부 (bool)                                            |
| `time`          | KST 기준 제출 시각                                               |
| `client`        | `"mobile"` 고정                                              |

---

### 3. 블록 진입 / 종료 로그 (`:8001/block/enter`, `/block/exit`)

- **전송 시점**: 화면 블록 시작 및 종료 시
- **관련 파일**: `http_service_v2.dart` (`BlockApiService`)

| 이벤트 | 필드 | 설명 |
|--------|------|------|
| 진입(`enter`) | `logical_time` | 논리적 누적 시청 시간 (초) |
| | `physical_time` | 물리적 실제 경과 시간 (초) |
| | `set_time` | 사용자가 설정한 제한 시간 (초) |
| | `enter_time` | 블록 진입 시각 (KST) |
| 종료(`exit`) | `still_use` | 블록 해제 후 계속 사용 여부 (bool) |
| | `out_time` | 블록 종료 시각 (KST) |

---

### 4. 앱 시작 / 종료 행동 로그 (`:8001/behavior/*`)

- **관련 파일**: `http_service_v2.dart` (`BehaviorApiService`)

| 엔드포인트 | 전송 데이터 |
|-----------|------------|
| `/behavior/app-start` | `app_start_time`, `status`, `client` |
| `/behavior/app-end` | `app_end_time`, `app_start_time`, `status`, `videos[]`, `client` |
| `/behavior/block-enter` | `block_enter_time`, `app_start_time`, `videos[]`, `client` |

**`videos[]` 항목 구조:**

| 필드 | 설명 |
|------|------|
| `url` | 영상 URL |
| `video_type` | 영상 타입 (e.g. `shorts`) |
| `view_start_time` | 해당 영상 시청 시작 시각 |

---

### 5. 배속 토글 로그 (`:8001/speedToggle-log`)

- **관련 파일**: `http_service_v3.dart` (`SpeedToggleService`)

| 필드 | 설명 |
|------|------|
| `videoId` | 영상 ID |
| `currentVideoTime` | 토글 시점의 재생 위치 (초) |
| `nospeed` | 배속 비활성화 여부 (bool) |
| `time` | KST 기준 시각 |
| `client` | `"mobile"` 고정 |

---

### 6. ~~제한 시간 설정 (`:8001/block-time`)~~

- **전송 시점**: 사용자가 팝업에서 제한 시간 설정 후 "설정하기" 버튼 클릭
- **관련 파일**: `http_service_v2.dart` (`BlockTimeApiService`)

| 필드 | 설명 |
|------|------|
| `block_time` | 설정 시간 (분, 10~15) |
| `date` | KST 기준 설정 시각 |
| `client` | `"mobile"` 고정 |

---

### ~~7. Task / Todo 관련 (`:8000`, `:8004`)~~

- **관련 파일**: `http_service.dart` (`ApiService`, `ApiServiceV2`)

| 기능 | 엔드포인트 | 설명 |
|------|-----------|------|
| Task 목록 조회 | `GET /tasks?user=` | 사용자 Task 목록 |
| Task 생성 | `POST /tasks` | task명, 목표 시간(초) |
| Task 삭제 | `PUT /tasks/{id}/delete` | soft delete |
| Task 클릭 기록 | `PUT /tasks/{id}/click` | 날짜(date), 시간(time) |
| Task 순서 변경 | `PUT /tasks/reorder` | 정렬 인덱스 전송 |
| Daily Todo 조회 | `GET /daily_todos` | 매일 반복 목표 |
| Community Todo | `GET /community_todos` | 다른 사용자 목표 |
| Todo 체크 갱신 | `PUT /daily_check/{id}` | done 상태 변경 |

---

## 로컬 저장 (SharedPreferences)

| 키                            | 타입     | 설명                |
| ---------------------------- | ------ | ----------------- |
| `saved_username`             | String | 사용자 식별자           |
| `user_set_block_time`        | int    | 설정한 제한 시간 (분)     |
| `dont_show_name_popup`       | bool   | 이름 입력 팝업 재표시 방지   |
| `set_block_time_for_initial` | bool   | 최초 제한 시간 설정 완료 여부 |
| `currentUserSave`            | double | 누적 사용자 절약 시간      |
| `currentServiceSave`         | double | 누적 서비스 절약 시간      |
| `currentTotalSave`           | double | 누적 전체 절약 시간       |
| `currentUserTime`            | double | 누적 시청 시간          |

---

## 관련 파일 목록

| 파일 | 역할 |
|------|------|
| `lib/controller/save_data_controller.dart` | 재생 로그 버퍼 관리, 배치 전송 트리거 |
| `lib/services/http_service.dart` | Task/Todo/Block 관련 API (구버전 포함) |
| `lib/services/http_service_v2.dart` | Block, Behavior 로그 API |
| `lib/services/http_service_v3.dart` | ESM 설문, 재생 로그, 배속 토글 API |
| `lib/services/popup.dart` | 각종 팝업 UI (이름 입력, ESM 설문, 제한 시간 설정 등) |
