const SPEED_PRESETS = [1.0, 1.05, 1.1, 1.2, 1.25, 1.5, 1.75, 2.0];
const DEFAULT_MODE = "smart";
const DEFAULT_FIXED_SPEED = 1.0;
const BOOST_PRESETS = [1.0, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 2.0];
const SERVER_SPEED_MIN = 1.0;
const SERVER_SPEED_MAX = 1.2;

function remapForDisplay(raw, boostMax) {
  if (boostMax <= 1.0) return raw;
  return 1.0 + (raw - SERVER_SPEED_MIN) / (SERVER_SPEED_MAX - SERVER_SPEED_MIN) * (boostMax - 1.0);
}

function formatTime(seconds) {
  seconds = Math.round(seconds);
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}시간 ${m}분 ${s}초`;
  if (m > 0) return `${m}분 ${s}초`;
  return `${s}초`;
}

document.addEventListener("DOMContentLoaded", () => {
  const btnSmart = document.getElementById("btn-smart");
  const btnFixed = document.getElementById("btn-fixed");
  const speedPanel = document.getElementById("speed-panel");
  const speedGrid = document.getElementById("speed-grid");
  const avgSection = document.getElementById("avg-speed-section");
  const avgValueEl = document.getElementById("avg-speed-value");
  const avgCoverageEl = document.getElementById("avg-speed-coverage");
  const minSpeedEl = document.getElementById("min-speed-value");
  const maxSpeedEl = document.getElementById("max-speed-value");
  const boostGrid = document.getElementById("boost-grid");

  let currentBoostMax = 1.0;

  // ── 부스트 칩 생성 ──
  BOOST_PRESETS.forEach((b) => {
    const chip = document.createElement("button");
    chip.className = "boost-chip";
    chip.dataset.boost = b;
    chip.textContent = b === 1.0 ? "off" : `${b}`;
    chip.addEventListener("click", () => selectBoost(b));
    boostGrid.appendChild(chip);
  });

  // 다른 함수에서도 접근할 수 있도로 클로저 변수로 유지
  let currentMode = DEFAULT_MODE;
  let currentUrl = null;

  // ── 속도 프리셋 칩 생성 ──
  SPEED_PRESETS.forEach((spd) => {
    const chip = document.createElement("button");
    chip.className = "speed-chip";
    chip.dataset.speed = spd;
    chip.textContent = `${spd}x`;
    chip.addEventListener("click", () => selectSpeed(spd));
    speedGrid.appendChild(chip);
  });

  // ── 저장된 설정 불러오기 ──
  chrome.storage.local.get(
    ["speedMode", "fixedSpeed", "boostMax", "url", "videoAvgSpeed",
     "cumulateUserSave", "cumulateServiceSave", "cumulateTotalSave"],
    (result) => {
      const mode = result.speedMode || DEFAULT_MODE;
      const fixedSpeed = result.fixedSpeed || DEFAULT_FIXED_SPEED;
      currentMode = mode;
      currentUrl = result.url || null;
      currentBoostMax = result.boostMax || 1.0;

      applyModeUI(mode);
      applySpeedUI(fixedSpeed);
      applyBoostUI(currentBoostMax);

      // 현재 영상 평균 배속 표시
      loadAvgSpeed(currentUrl, result.videoAvgSpeed, mode);

      // 절약 시간
      document.getElementById("userTime").textContent = formatTime(parseFloat(result.cumulateUserSave) || 0);
      document.getElementById("serviceTime").textContent = formatTime(parseFloat(result.cumulateServiceSave) || 0);
      document.getElementById("totalTime").textContent = formatTime(parseFloat(result.cumulateTotalSave) || 0);
    }
  );

  // ── 모드 버튼 클릭 ──
  btnSmart.addEventListener("click", () => selectMode("smart"));
  btnFixed.addEventListener("click", () => selectMode("fixed"));

  function selectBoost(boostMax) {
    currentBoostMax = boostMax;
    applyBoostUI(boostMax);
    chrome.storage.local.set({ boostMax });
    notifyActiveTab({ type: "SET_BOOST_MAX", boostMax });
    chrome.storage.local.get(["url", "videoAvgSpeed"], (r) => {
      loadAvgSpeed(r.url, r.videoAvgSpeed, currentMode);
    });
  }

  function selectMode(mode) {
    currentMode = mode;
    applyModeUI(mode);
    chrome.storage.local.set({ speedMode: mode });
    notifyActiveTab({ type: "SET_SPEED_MODE", mode });
    chrome.storage.local.get(["url", "videoAvgSpeed"], (r) => {
      loadAvgSpeed(r.url, r.videoAvgSpeed, mode);
    });
  }

  function selectSpeed(spd) {
    applySpeedUI(spd);
    chrome.storage.local.set({ fixedSpeed: spd });
    applyModeUI("fixed");
    chrome.storage.local.set({ speedMode: "fixed" });
    notifyActiveTab({ type: "SET_SPEED_MODE", mode: "fixed", fixedSpeed: spd });
  }

  function applyModeUI(mode) {
    if (mode === "smart") {
      btnSmart.classList.add("active");
      btnFixed.classList.remove("active");
      speedPanel.classList.remove("visible");
      avgSection.style.display = "block";
    } else {
      btnFixed.classList.add("active");
      btnSmart.classList.remove("active");
      speedPanel.classList.add("visible");
      avgSection.style.display = "none"; // 고정 배속 모드에선 숨김
    }
  }

  function applyBoostUI(boostMax) {
    boostGrid.querySelectorAll(".boost-chip").forEach((chip) => {
      chip.classList.toggle("selected", parseFloat(chip.dataset.boost) === boostMax);
    });
  }

  function applySpeedUI(spd) {
    document.querySelectorAll(".speed-chip").forEach((chip) => {
      chip.classList.toggle("selected", parseFloat(chip.dataset.speed) === spd);
    });
  }

  /**
   * 현재 영상의 평균 배속 데이터를 읽어 표시
   * currentUrl: storage에 저장된 현재 영상 clean URL
   * map: videoAvgSpeed 맵 전체
   * mode: 현재 speedMode
   */
  function loadAvgSpeed(currentUrl, map, mode) {
    if (mode !== "smart") return;

    const entry = map && currentUrl ? map[currentUrl] : null;

    if (!entry) {
      avgValueEl.textContent = "—";
      avgCoverageEl.textContent = "세그먼트 수신 대기 중";
      minSpeedEl.textContent = "—";
      maxSpeedEl.textContent = "—";
      return;
    }

    avgValueEl.textContent = remapForDisplay(entry.avgSpeed, currentBoostMax).toFixed(3);
    minSpeedEl.textContent = entry.minSpeed != null ? remapForDisplay(entry.minSpeed, currentBoostMax).toFixed(2) : "—";
    maxSpeedEl.textContent = entry.maxSpeed != null ? remapForDisplay(entry.maxSpeed, currentBoostMax).toFixed(2) : "—";
    const pct = entry.totalDuration > 0
      ? Math.round((entry.coveredDuration / entry.totalDuration) * 100)
      : 0;
    const cached = pct >= 95;
    avgCoverageEl.textContent = cached
      ? `✅ 전체 분석 완료 · ${entry.segmentCount}개 구간`
      : `⏳ 분석 중 ${pct}% · ${entry.segmentCount}개 구간`;
  }

  function notifyActiveTab(payload) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, payload).catch(() => {});
      }
    });
  }

  // ── storage 변경 실시간 반영 ──
  // 파업은 열릴 때만 storage를 읽으므로, 콘텐츠 스크립트가 데이터를 업데이트하면
  // onChanged로 파업 UI로 직접 먹여줘야 함
  chrome.storage.onChanged.addListener((changes) => {
    if (changes.videoAvgSpeed) {
      // 평균 배속 업데이트
      loadAvgSpeed(currentUrl, changes.videoAvgSpeed.newValue, currentMode);
    }
    if (changes.url) {
      // 영상이 바뀌면 URL 갱신 → 새 영상 데이터로 표시
      currentUrl = changes.url.newValue;
      chrome.storage.local.get("videoAvgSpeed", (r) => {
        loadAvgSpeed(currentUrl, r.videoAvgSpeed, currentMode);
      });
    }
    if (changes.cumulateUserSave || changes.cumulateServiceSave || changes.cumulateTotalSave) {
      // 절약 시간도 실시간 반영
      chrome.storage.local.get(["cumulateUserSave", "cumulateServiceSave", "cumulateTotalSave"], (r) => {
        document.getElementById("userTime").textContent = formatTime(parseFloat(r.cumulateUserSave) || 0);
        document.getElementById("serviceTime").textContent = formatTime(parseFloat(r.cumulateServiceSave) || 0);
        document.getElementById("totalTime").textContent = formatTime(parseFloat(r.cumulateTotalSave) || 0);
      });
    }
  });
});
