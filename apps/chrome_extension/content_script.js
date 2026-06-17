(async () => {
  /*
   * ==========================================================
   * API EndPoint
   * ==========================================================
   */
  const API = {
    COLLECT: "https://uxc.eunnho.store:5001/collect",
    SAVE: "https://uxc.eunnho.store:5001/save",
    GET: "https://uxc.eunnho.store:5001/getdata",
  };

  /*
   * ==========================================================
   * Constant Variable
   * ==========================================================
   */
  const CONST = {
    EXPAND_WINDOW: 100,       // 초: 새로 확장할 길이
    EXPAND_THRESHOLD: 40,     // 초: 구간 끝까지 남은 시간이 이 값 이하이면 확장
    CHECK_INTERVAL_MS: 1000,  // 현재 시각 체크/요청 주기
    APPLY_INTERVAL_MS: 200,   // 배속 적용 주기
    SAVE_INTERVAL_MS: 5000,   // 아낀 시간을 주기적으로 계산하는 기준
  };

  /*
   * ==========================================================
   * Speed Variable State
   * ==========================================================
   */
  let coverage = [];           // 클라이언트에서 서버로 보낸 요청 범위, [[start, end]]
  let segments = [];           // 서버에서 클라이언트로 보낸 배속 요청 반환값, [[start, end, speed]]
  let fetchingWindows = new Set();
  let lastRate = null;
  let lastUserRate = null;

  /*
   * ==========================================================
   * Time Variable State
   * ==========================================================
   */
  let totalSave = 0;
  let savedByUser = 0;
  let savedByService = 0;
  let lastStamp = performance.now();
  let userRealTime = 0;

  /*
   * ==========================================================
   * Video Variable State
   * ==========================================================
   */
  let isPlay = true;
  let firstDataApplied = false;

  /*
   * ==========================================================
   * App State
   * ==========================================================
   */
  let overlayVisible = false;
  let _id = null;
  let curVideo = null;
  let curUrl = null;
  let toggle = false;
  let overlayBox = null;

  /*
   * ==========================================================
   * Speed Mode State ('smart' | 'fixed')
   * ==========================================================
   */
  let speedMode = "smart";   // 기본값: 스마트 배속
  let fixedSpeed = 1.0;      // 고정 배속 선택 시 적용할 배속
  let boostMax = 1.0;        // 사용자 최대 배속 (1.0 = 미적용, 서버 범위 [1.0,1.2]를 [1.0,boostMax]로 리맵)

  const SERVER_SPEED_MIN = 1.0;
  const SERVER_SPEED_MAX = 1.2;

  // 서버 speedRaw를 [SERVER_MIN, SERVER_MAX] → [1.0, boostMax]로 선형 리맵
  function remapSpeed(speedRaw) {
    if (boostMax <= 1.0) return speedRaw;
    return 1.0 + (speedRaw - SERVER_SPEED_MIN) / (SERVER_SPEED_MAX - SERVER_SPEED_MIN) * (boostMax - 1.0);
  }

  /*
   * ==========================================================
   * Request State
   * ==========================================================
   */
  let cookiesTxt = null;
  let userAgent = navigator.userAgent;
  let requestedUrl = "";
  let clientId = null;
  let streamUrl = "";

  /*
   * ==========================================================
   * Functions for Cookies
   * ==========================================================
   */
  function cookiesTxtToHeader(cookiesTxt) {
    return cookiesTxt
      .split("\n")
      .filter(
        (line) =>
          line &&
          !line.startsWith("#") &&
          !line.startsWith("#HttpOnly_") &&
          !line.startsWith("HttpOnly_")
      )
      .map((line) => {
        const parts = line.split("\t");
        const name = parts[5];
        const value = parts[6];
        return `${name}=${value}`;
      })
      .join("; ");
  }

  /*
   * ==========================================================
   * Functions for Video Event Handler
   * ==========================================================
   */

  // 배속 변화 핸들러
  function rateChangeHandler(video) {
    const handler = (event) => {
      if (cleanYouTubeUrl(location.href) !== cleanYouTubeUrl(curUrl)) {
        return;
      }
      const now = performance.now();
      const [
        diffUser,
        diffService,
        diffTotal,
        userTime,
        currentUserRate,
        newRate,
        currentTime,
        curURL,
      ] = calculateTime(now, video);

      if (userTime > 0) {
        console.log("[rateChangeHandler] Saved diff:", diffTotal.toFixed(3));
        const data = {
          userSave: diffUser.toFixed(3),
          serviceSave: diffService.toFixed(3),
          totalSave: diffTotal.toFixed(3),
          userTime: userTime.toFixed(3),
          currentTime: Math.floor(currentTime),
          url: curURL,
        };
        chrome.runtime.sendMessage({ type: "SAVE_PLAYBACK", payload: data });
      }

      startPeriodicSave(video);
      lastRate = newRate;
      lastUserRate = currentUserRate;
    };
    return handler;
  }

  // 일시정지 핸들러
  function pauseHandler(video) {
    return (event) => {
      console.log("[pauseHandler] Video paused");
      pauseGeneralFunction(video);
    };
  }

  function pauseGeneralFunction(video) {
    const now = performance.now();
    const [
      diffUser,
      diffService,
      diffTotal,
      userTime,
      currentUserRate,
      newRate,
      currentTime,
      curURL,
    ] = calculateTime(now, video);

    isPlay = false;
    stopPeriodicSave();

    if (userTime > 0) {
      console.log("[pauseGeneralFunction] Saved diff:", diffTotal.toFixed(3));
      const data = {
        userSave: diffUser.toFixed(3),
        serviceSave: diffService.toFixed(3),
        totalSave: diffTotal.toFixed(3),
        userTime: userTime.toFixed(3),
        currentTime: Math.floor(currentTime),
        url: curURL,
      };
      chrome.runtime.sendMessage({ type: "SAVE_PLAYBACK", payload: data });
    } else {
      console.log("[pauseGeneralFunction] No diffTotal to save");
    }

    lastStamp = now;
  }

  // 재생 핸들러
  function playHandler(video) {
    return (event) => {
      lastStamp = performance.now();
      isPlay = true;
      console.log("[playHandler] Video playing");
      startPeriodicSave(video);
    };
  }

  // 비디오 이벤트 등록
  function attachVideoListeners(video) {
    if (window.__rateChangeHandler) {
      video.removeEventListener("ratechange", window.__rateChangeHandler);
    }
    if (window.__pauseHandler) {
      video.removeEventListener("pause", window.__pauseHandler);
    }
    if (window.__playHandler) {
      video.removeEventListener("play", window.__playHandler);
    }

    window.__rateChangeHandler = rateChangeHandler(video);
    window.__pauseHandler = pauseHandler(video);
    window.__playHandler = playHandler(video);

    video.addEventListener("ratechange", window.__rateChangeHandler);
    video.addEventListener("pause", window.__pauseHandler);
    video.addEventListener("play", window.__playHandler);

    video.playbackRate = getCurrentSetSpeed() * 1.01;
    video.playbackRate = getCurrentSetSpeed();

    console.log("[attachVideoListeners] Handlers attached successfully");
  }

  /*
   * ==========================================================
   * Function for Calculating Time
   * ==========================================================
   */
  function calculateTime(now, video) {
    let dt = 0;
    if (isPlay) {
      dt = (now - lastStamp) / 1000;
    }

    lastStamp = now;

    const baseRate = 1;
    const currentUserRate = getCurrentSetSpeed();
    const newRate = video.playbackRate;

    if (dt > 0) {
      const playedTime = dt * newRate;
      const baseTime = playedTime / baseRate;
      const userTime = playedTime / currentUserRate;
      const serviceTime = playedTime / newRate;

      const diffUser = baseTime - userTime;
      const diffService = userTime - serviceTime;
      const diffTotal = diffUser + diffService;

      savedByUser += diffUser;
      savedByService += diffService;
      totalSave += diffTotal;
      userRealTime += dt + diffService;

      return [
        diffUser,
        diffService,
        diffTotal,
        dt + diffService,
        currentUserRate,
        newRate,
        video.currentTime,
        cleanYouTubeUrl(location.href),
      ];
    }

    return [-1, -1, -1, 0, currentUserRate, newRate, 0, ""];
  }

  function startPeriodicSave(video) {
    stopPeriodicSave();
    console.log(`[startPeriodicSave] Timer started, ${video.playbackRate}`);

    const tick = () => {
      if (!isPlay) {
        return;
      }

      const now = performance.now();
      const [
        diffUser,
        diffService,
        diffTotal,
        userTime,
        currentUserRate,
        newRate,
        currentTime,
        curURL,
      ] = calculateTime(now, video);

      if (userTime > 0) {
        console.log("[startPeriodicSave] Saved diff:", diffTotal.toFixed(3));
        const data = {
          userSave: diffUser.toFixed(3),
          serviceSave: diffService.toFixed(3),
          totalSave: diffTotal.toFixed(3),
          userTime: userTime.toFixed(3),
          currentTime: Math.floor(currentTime),
          url: curURL,
        };
        chrome.runtime.sendMessage({ type: "SAVE_PLAYBACK", payload: data });
      }

      window.__saveIntervalId = setTimeout(tick, CONST.SAVE_INTERVAL_MS);
    };

    window.__saveIntervalId = setTimeout(tick, CONST.SAVE_INTERVAL_MS);
  }

  function stopPeriodicSave() {
    if (window.__saveIntervalId) {
      console.log("[stopPeriodicSave] Timer stopped");
      clearTimeout(window.__saveIntervalId);
      window.__saveIntervalId = null;
    }
  }

  /*
   * ==========================================================
   * Applying Server Response Result
   * ==========================================================
   */
  function mergeCoverage(intervals) {
    if (!intervals || intervals.length === 0) return [];
    const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
    const merged = [sorted[0].slice()];
    for (let i = 1; i < sorted.length; i++) {
      const [ls, le] = merged[merged.length - 1];
      const [cs, ce] = sorted[i];
      if (cs <= le) merged[merged.length - 1][1] = Math.max(le, ce);
      else merged.push([cs, ce]);
    }
    return merged;
  }

  function upsertSegments(base, incoming) {
    if (!Array.isArray(incoming) || incoming.length === 0) return base;
    const map = new Map(base.map((seg) => [`${seg[0]}-${seg[1]}`, seg]));
    for (const seg of incoming) {
      if (Array.isArray(seg) && seg.length >= 4) {
        const [s, e, spd, reason] = seg;
        if (e > s) map.set(`${s}-${e}`, [s, e, spd, reason]);
      }
    }
    return Array.from(map.values()).sort((a, b) => a[0] - b[0]);
  }

  function isInCoverage(t) {
    for (const [s, e] of coverage) {
      if (t >= s && t < e) return [true, s, e];
    }
    return [false, null, null];
  }

  function coveredIntervalsFromSegments(segments) {
    if (!Array.isArray(segments) || segments.length === 0) return [];
    const se = segments.map(([s, e]) => [s, e]).sort((a, b) => a[0] - b[0]);
    const merged = [se[0].slice()];
    for (let i = 1; i < se.length; i++) {
      const [ls, le] = merged[merged.length - 1];
      const [cs, ce] = se[i];
      if (cs <= le) merged[merged.length - 1][1] = Math.max(le, ce);
      else merged.push([cs, ce]);
    }
    return merged;
  }

  function subtractCoveredFromInterval([ws, we], covered) {
    const out = [];
    if (we <= ws) return out;
    if (!Array.isArray(covered) || covered.length === 0) return [[ws, we]];
    let cursor = ws;

    for (const [cs, ce] of covered) {
      if (ce <= cursor) continue;
      if (cs >= we) break;
      if (cs > cursor) out.push([cursor, Math.min(cs, we)]);
      cursor = Math.max(cursor, Math.min(ce, we));
      if (cursor >= we) break;
    }
    if (cursor < we) out.push([cursor, we]);
    return out;
  }

  function clipIncomingToUncovered(existingSegments, incomingSegments) {
    const covered = coveredIntervalsFromSegments(existingSegments);
    const pieces = [];
    for (const seg of incomingSegments || []) {
      if (!Array.isArray(seg) || seg.length < 3) continue;
      const [s, e, spd, reason] = seg;
      if (!(e > s)) continue;
      const gaps = subtractCoveredFromInterval([s, e], covered);
      for (const [gs, ge] of gaps) {
        if (ge > gs) pieces.push([gs, ge, spd, reason]);
      }
    }
    return pieces;
  }

  function removeCoverage([s, e]) {
    const before = coverage;
    coverage = before.filter(([cs, ce]) => !(cs === s && ce === e));
    if (before.length !== coverage.length) {
      console.log("🗑️ 요청 실패로 요청 범위에서 제거:", [s, e]);
    }
  }

  // 반복문을 돌며 배속을 적용
  function startApplyLoop(video) {
    let currentSegment = null;
    const apply = () => {
      // 고정 배속 모드: 유튜브 설정 배속 무시하고 지정 배속 고정
      if (speedMode === "fixed") {
        if (video.playbackRate !== fixedSpeed) {
          video.playbackRate = fixedSpeed;
        }
        return;
      }

      const userRate = getCurrentSetSpeed();
      if (toggle) {
        video.playbackRate = userRate;
        return;
      }
      const t = video.currentTime;
      const seg = segments.find(([s, e]) => t >= s && t < e);
      if (seg && seg !== currentSegment) {
        currentSegment = seg;
        const speedRaw = seg[2];
        const reason = seg[3];
        const rawNormalized = speedRaw === 100 ? 1.1 : speedRaw;
        const speed = remapSpeed(rawNormalized) * userRate;
        video.playbackRate = speed;

        overlayLog(
          `⏱️ ${formatTime(seg[0])} ~ ${formatTime(
            seg[1]
          )} → 배속 ${speed}\n(계산 배속: ${speedRaw}, 기준속도: ${userRate}, 결정요인: ${reason})`,
          overlayBox
        );
      }

      if (!seg && currentSegment) {
        currentSegment = null;
        if (video.playbackRate !== userRate) {
          video.playbackRate = userRate;
        }
      }
    };
    window.__speedAdjustIntervalId = setInterval(
      apply,
      CONST.APPLY_INTERVAL_MS
    );
  }

  async function decisionToRequest(video) {
    // 고정 배속 모드에서는 서버에 세그먼트 요청 안 함
    if (speedMode === "fixed") return;

    const videoDuration = Math.floor(video.duration || 0);
    const t = getCurrentTimeSafe(video);

    let desiredWindow;

    if (location.href.includes("/shorts")) {
      if (coverage.length !== 0) return;
      desiredWindow = [0, videoDuration];
    } else {
      const [inside, s, e] = isInCoverage(t);
      if (inside) {
        if (e - t > CONST.EXPAND_THRESHOLD) return;
        const newEnd = Math.min(
          e + CONST.EXPAND_WINDOW,
          videoDuration || e + CONST.EXPAND_WINDOW
        );
        desiredWindow = [e, newEnd];
      } else {
        const newEnd = Math.min(
          t + CONST.EXPAND_WINDOW,
          videoDuration || t + CONST.EXPAND_WINDOW
        );
        desiredWindow = [t, newEnd];
      }
    }

    desiredWindow = [
      Math.floor(desiredWindow[0]),
      Math.floor(desiredWindow[1]),
    ];

    if (desiredWindow[0] >= desiredWindow[1]) return;

    coverage.push(desiredWindow);
    coverage = mergeCoverage(coverage);

    if (location.href.includes("/shorts")) {
      requestSegments(desiredWindow, video);
    } else {
      setTimeout(() => {
        const adPlayer = document.querySelector("#movie_player.ad-showing");
        if (!adPlayer) {
          requestSegments(desiredWindow, video);
        } else {
          console.log("[decisionToRequest] 광고 중이라 요청 스킵");
        }
      }, 500);
    }
  }

  // 서버로 요청
  async function requestSegments(desiredWindow, video) {
    if (!desiredWindow || desiredWindow.length < 2) return;
    const key = `${desiredWindow[0]}-${desiredWindow[1]}`;

    if (fetchingWindows.has(key)) {
      return;
    }
    fetchingWindows.add(key);

    try {
      const res = await fetch(API.COLLECT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: requestedUrl,
          client_id: clientId,
          cookies_txt: cookiesTxt,
          user_agent: userAgent,
          start: desiredWindow[0],
          end: desiredWindow[1],
          streamURL: streamUrl,
        }),
      });

      if (!res.ok) {
        if (res.status === 499) {
          removeCoverage(desiredWindow);
          console.log("[requestSegments] Error Code 499");
        }
        return;
      }

      const data = await res.json();
      const cleaned_url = data.cleaned_url;
      const curURL = cleanYouTubeUrl(location.href);

      if (cleaned_url !== curURL) {
        console.log(
          `[requestSegments] 배속 요청된 URL: ${cleaned_url}, 현재 URL: ${curURL}`
        );
        console.log(
          "[requestSegments] 이전 영상의 배속 설정입니다. 적용되지 않습니다."
        );
        return;
      }

      if (Array.isArray(data.result) && data.result.length > 0) {
        const newPieces = clipIncomingToUncovered(segments, data.result);
        if (newPieces.length) {
          segments = upsertSegments(segments, newPieces);
        }

        if (!firstDataApplied && segments.length > 0) {
          if (!video) return;
          startApplyLoop(video);

          console.log("[requestSegments] Coverage:", coverage);
          console.log("[requestSegments] Segments:", segments);
          firstDataApplied = true;
        }

        // 세그먼트 업데이트 후 평균 배속 계산 및 저장
        computeAndSaveAvgSpeed(cleaned_url, video);

        fetch(API.SAVE, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            url: cleaned_url,
            coverage: coverage,
            segments: segments,
          }),
        }).catch((err) => {
          console.warn("저장 요청 실패:", err);
        });
      } else {
        console.error("[requestSegments] 500 Error,", desiredWindow);
      }
    } catch (error) {
      if (error.name === "AbortError") {
        // 페이지 이동/탭 전환으로 인한 요청 중단 → 정상 케이스, coverage 유지
        console.log("[requestSegments] 요청 중단 (페이지 이동):", desiredWindow);
      } else {
        removeCoverage(desiredWindow);
        console.error(`[requestSegments] fetch error (${error.name}): ${error.message}`, desiredWindow);
      }
    } finally {
      fetchingWindows.delete(key);
    }
  }

  // 서버에 저장된 배속 정보 가져오기
  async function getDataFromServer() {
    console.log("[getDataFromServer] 시작");
    const res = await fetch(API.GET, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: cleanYouTubeUrl(curUrl) }),
    });

    let serverData = { coverage: [], segments: [] };
    if (res.ok) {
      serverData = await res.json();
    }

    coverage = serverData.coverage || [];
    segments = serverData.segments || [];
  }

  /*
   * ==========================================================
   * Average Speed Calculation
   * ==========================================================
   */

  /**
   * 현재 segments 배열로 가중 평균 배속을 계산하고 chrome.storage에 저장
   *
   * 계산식:
   *   - 세그먼트가 커버하는 구간: 각 세그먼트의 실제적용 배속(speedRaw * userRate)
   *   - 커버되지 않은 구간: 1.0x
   *   - 평균 = 전체 가중합 / 영상 총 시간
   *
   * 저장 키: videoAvgSpeed (URL 기준)
   *   { url, avgSpeed, coveredDuration, totalDuration, segmentCount, updatedAt }
   */
  function computeAndSaveAvgSpeed(url, video) {
    if (!segments || segments.length === 0) return;

    const totalDuration = video?.duration || 0;
    if (totalDuration <= 0) return;

    // 세그먼트별 가중합 계산 (userRate 제외, speedRaw 기준으로 저장 — popup에서 remap 표시용)
    let weightedSum = 0;
    let coveredDuration = 0;
    let maxSpeed = -Infinity;
    let minSpeed = Infinity;

    for (const [s, e, speedRaw] of segments) {
      const dur = Math.max(0, e - s);
      const rawNormalized = speedRaw === 100 ? 1.1 : speedRaw;
      weightedSum += dur * rawNormalized;
      coveredDuration += dur;
      if (rawNormalized > maxSpeed) maxSpeed = rawNormalized;
      if (rawNormalized < minSpeed) minSpeed = rawNormalized;
    }

    const avgSpeed = weightedSum / coveredDuration;

    const entry = {
      url,
      avgSpeed: Math.round(avgSpeed * 10000) / 10000,
      maxSpeed: Math.round(maxSpeed * 10000) / 10000,
      minSpeed: Math.round(minSpeed * 10000) / 10000,
      coveredDuration: Math.round(coveredDuration),
      totalDuration: Math.round(totalDuration),
      segmentCount: segments.length,
      updatedAt: Date.now(),
    };

    // 기존 영상별 데이터 가져와서 해당 URL 업데이트
    chrome.storage.local.get("videoAvgSpeed", (res) => {
      const map = res.videoAvgSpeed || {};
      map[url] = entry;
      chrome.storage.local.set({ videoAvgSpeed: map });
      console.log(
        `[평균배속] ${url} → ${avgSpeed.toFixed(4)}x (\ucee4버: ${Math.round(coveredDuration)}s / ${Math.round(totalDuration)}s)`
      );
    });
  }

  /*
   * ==========================================================
   * Utility Functions
   * ==========================================================
   */
  function isYouTubeWebUrl(url) {
    try {
      const u = new URL(url);
      return u.hostname === "www.youtube.com";
    } catch {
      return false;
    }
  }

  function cleanYouTubeUrl(href) {
    try {
      const u = new URL(href);
      const host = u.hostname.replace(/^www\./, "");

      if (host === "youtu.be") {
        const id = u.pathname.slice(1);
        return id
          ? `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`
          : href;
      }

      if (host.endsWith("youtube.com") && u.pathname === "/watch") {
        const v = u.searchParams.get("v");
        return v
          ? `https://www.youtube.com/watch?v=${encodeURIComponent(v)}`
          : href;
      }

      if (host.endsWith("youtube.com")) {
        const shortsMatch = u.pathname.match(/^\/shorts\/([^/]+)/);
        if (shortsMatch) {
          const id = shortsMatch[1];
          return `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
        }
      }

      return href;
    } catch {
      return href;
    }
  }

  async function waitForElement(selector, property = null) {
    return new Promise((resolve) => {
      const check = () => {
        const el = document.querySelector(selector);
        if (el) {
          if (!property || el[property]) {
            console.log(`[waitForElement] Found element ${selector}`);
            resolve(el);
            return;
          }
        }
        setTimeout(check, 200);
      };
      check();
    });
  }

  function getCurrentSetSpeed() {
    if (location.href.includes("/shorts")) {
      return 1;
    }
    try {
      const settingsMenu = document.querySelector(".ytp-settings-menu");
      if (settingsMenu) {
        const menuItems = settingsMenu.querySelectorAll(".ytp-menuitem");
        if (menuItems.length === 0) {
          return 1;
        }
        for (const menuItem of menuItems) {
          const labelElement = menuItem.querySelector(".ytp-menuitem-label");
          if (!labelElement) continue;

          const labelText = (labelElement.textContent || "").trim();
          if (labelText === "Playback speed" || labelText === "재생 속도") {
            const contentElement = menuItem.querySelector(
              ".ytp-menuitem-content"
            );
            if (contentElement) {
              const rawText = (contentElement.textContent || "").trim();
              const numericValue = parseFloat(rawText);
              if (Number.isFinite(numericValue)) return numericValue;

              const normalized = rawText.toLowerCase();
              if (normalized === "normal" || normalized === "보통") return 1;
            }
          }
        }
      }

      return 1;
    } catch (_) {
      return 1;
    }
  }

  function createOverlayLogBox() {
    let box = document.getElementById("__overlay_log_box");
    if (box) return box;

    box = document.createElement("div");
    box.id = "__overlay_log_box";
    Object.assign(box.style, {
      position: "fixed",
      top: "5px",
      left: "5px",
      padding: "8px 12px",
      background: "rgba(0,0,0,0.7)",
      color: "#0f0",
      fontSize: "13px",
      fontFamily: "monospace",
      borderRadius: "6px",
      whiteSpace: "pre-wrap",
      zIndex: 2147483647,
      display: "none",
    });
    document.body.appendChild(box);
    return box;
  }

  function overlayLog(msg, overlayBox) {
    overlayBox.textContent = msg;
  }

  function formatTime(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = (seconds % 60).toFixed(0);

    if (h > 0) {
      return `${h}시간 ${m}분 ${s}초`;
    } else if (m > 0) {
      return `${m}분 ${s}초`;
    } else {
      return `${s}초`;
    }
  }

  function getCurrentTimeSafe(video) {
    return video ? video.currentTime || 0 : 0;
  }

  // Q키: 스마트 배속 ON/OFF 토글
  function serviceOnOffToggle() {
    document.addEventListener("keydown", (e) => {
      if ((e.key || "").toLowerCase() !== "q") return;

      toggle = !toggle;

      let video;
      if (location.href.includes("/shorts")) {
        video = document.querySelector(
          "#shorts-player > div.html5-video-container > video"
        );
      } else {
        video = document.querySelector("video");
      }

      const userRate = getCurrentSetSpeed();

      if (video) {
        if (toggle) video.playbackRate = userRate;
      }

      showTopToast(`스마트 배속 ${toggle ? "OFF" : "ON"}`, {
        type: toggle ? "error" : "success",
        duration: 1600,
      });
    });
  }

  // E키: 오버레이 ON/OFF 토글
  function overlayOnOffToggle() {
    document.addEventListener("keydown", (e) => {
      if ((e.key || "").toLowerCase() === "e") {
        overlayVisible = !overlayVisible;
        overlayBox.style.display = overlayVisible ? "block" : "none";
      }
    });
  }

  function showTopToast(message, { type = "success", duration = 1600 } = {}) {
    try {
      const old = document.getElementById("__speed_top_toast");
      if (old) old.remove();
      let bg;
      if (type === "success") {
        bg = "#16a34a";
      } else if (type === "error") {
        bg = "#db2777";
      } else if (type === "show") {
        bg = "#2563eb";
      }
      const el = document.createElement("div");
      el.id = "__speed_top_toast";
      el.textContent = message;
      Object.assign(el.style, {
        position: "fixed",
        top: "8%",
        left: "50%",
        transform: "translate(-50%, -6px)",
        padding: "10px 16px",
        borderRadius: "12px",
        fontSize: "15px",
        fontWeight: "700",
        whiteSpace: "pre-line",
        color: "#fff",
        background: bg,
        boxShadow: "0 10px 24px rgba(0,0,0,0.28)",
        zIndex: "2147483647",
        opacity: "0",
        transition: "opacity .2s ease, transform .2s ease",
        pointerEvents: "auto",
        cursor: "pointer",
      });
      el.addEventListener("click", () => el.remove());
      document.body.appendChild(el);
      requestAnimationFrame(() => {
        el.style.opacity = "1";
        el.style.transform = "translate(-50%, 0)";
      });
      setTimeout(() => {
        el.style.opacity = "0";
        el.style.transform = "translate(-50%, -6px)";
        setTimeout(() => el.remove(), 220);
      }, duration);
    } catch (_) {}
  }

  /*
   * ==========================================================
   * Popup Message Listener (SET_SPEED_MODE)
   * ==========================================================
   */
  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === "SET_BOOST_MAX") {
      boostMax = message.boostMax;
      showTopToast(
        boostMax > 1.0 ? `최대 배속 ${boostMax}x 적용` : "부스트 해제",
        { type: boostMax > 1.0 ? "show" : "success", duration: 1600 }
      );
      return;
    }

    if (message.type !== "SET_SPEED_MODE") return;

    speedMode = message.mode;
    if (message.fixedSpeed !== undefined) {
      fixedSpeed = message.fixedSpeed;
    }

    // 현재 비디오에 즉시 반영
    let video;
    if (location.href.includes("/shorts")) {
      video = document.querySelector(
        "#shorts-player > div.html5-video-container > video"
      );
    } else {
      video = document.querySelector("video");
    }

    if (video) {
      if (speedMode === "fixed") {
        video.playbackRate = fixedSpeed;
        showTopToast(`고정 배속 ${fixedSpeed}x 적용`, { type: "show", duration: 1600 });
      } else {
        // 스마트 배속 복귀: 일단 유저 설정 속도로 되돌림
        video.playbackRate = getCurrentSetSpeed();
        showTopToast("스마트 배속 적용", { type: "success", duration: 1600 });
      }
    }
  });

  /*
   * ==========================================================
   * Initial Settings
   * ==========================================================
   */

  // 이전 interval 정리
  if (window.__speedAdjustIntervalId) {
    clearInterval(window.__speedAdjustIntervalId);
    window.__speedAdjustIntervalId = null;
  }

  if (window.__currentTimeIntervalId) {
    clearInterval(window.__currentTimeIntervalId);
    window.__currentTimeIntervalId = null;
  }

  if (window.__saveIntervalId) {
    clearInterval(window.__saveIntervalId);
    window.__saveIntervalId = null;
  }

  // 현재 URL 저장
  chrome.runtime.sendMessage({
    type: "SAVE_URL",
    payload: {
      url: cleanYouTubeUrl(location.href),
    },
  });

  curUrl = cleanYouTubeUrl(location.href);

  // speedMode / fixedSpeed / speedBoost 불러오기
  const modeResult = await chrome.storage.local.get(["speedMode", "fixedSpeed", "boostMax"]);
  if (modeResult.speedMode) speedMode = modeResult.speedMode;
  if (modeResult.fixedSpeed) fixedSpeed = modeResult.fixedSpeed;
  if (modeResult.boostMax) boostMax = modeResult.boostMax;
  console.log(`[init] speedMode=${speedMode}, fixedSpeed=${fixedSpeed}, boostMax=${boostMax}`);

  // clientId 확인
  ({ clientId } = await chrome.storage.local.get("clientId"));
  if (!clientId) {
    console.error("클라이언트 ID가 설정되지 않음");
    return;
  }

  // 비디오 페이지에서만 동작
  if (
    !(location.href.includes("watch?v=") || location.href.includes("shorts/"))
  ) {
    console.log("⏹️ watch/shorts 페이지 아님 → 서버 통신 안 함");
    return;
  }

  if (window.__smartSpeedContentScriptLoaded) {
    console.log("Content script already loaded, skipping duplicate execution");
    return;
  }
  window.__smartSpeedContentScriptLoaded = true;

  overlayBox = createOverlayLogBox();
  serviceOnOffToggle();
  overlayOnOffToggle();

  const cookieResponse = await new Promise((resolve) =>
    chrome.runtime.sendMessage({ type: "GET_COOKIES_TXT" }, resolve)
  );
  if (!cookieResponse?.ok) {
    console.error("쿠키 생성 실패:", cookieResponse?.error);
    return;
  }

  cookiesTxt = cookieResponse.cookiesTxt;
  userAgent = navigator.userAgent;
  requestedUrl = cleanYouTubeUrl(location.href);
  _id = clientId;

  /*
   * ==========================================================
   * Main
   * ==========================================================
   */

  async function InitialFetch() {
    console.log("InitialFetching");
    isPlay = true;
    overlayLog("배속 적용 전", overlayBox);
    try {
      let video;
      if (location.href.includes("/shorts")) {
        video = await waitForElement(
          "#shorts-player > div.html5-video-container > video"
        );
      } else {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        // 광고 대기
        while (document.querySelector("#movie_player.ad-showing")) {
          console.log("[InitialFetch] 광고 중... 본편 대기 중");
          await new Promise((resolve) => setTimeout(resolve, 500));
        }
        await new Promise((resolve) => setTimeout(resolve, 1000));
        video = await waitForElement("video");
      }

      lastRate = getCurrentSetSpeed();
      attachVideoListeners(video);

      if (speedMode === "fixed") {
        // 고정 배속 모드: 서버 요청 없이 바로 고정 배속 적용 루프 시작
        startApplyLoop(video);
        firstDataApplied = true;
      } else {
        // 스마트 배속 모드: 서버에서 기존 세그먼트 불러오기
        await getDataFromServer();
        
        if (segments && segments.length > 0) {
          computeAndSaveAvgSpeed(cleanYouTubeUrl(location.href), video);
        }

        if (coverage.length !== 0 || segments.length !== 0) {
          if (video) {
            startApplyLoop(video);
            firstDataApplied = true;
          }
        }
      }
    } catch (error) {
      console.warn("InitialFetch error:", error);
    }
  }

  await InitialFetch();

  try {
    let video;

    if (location.href.includes("/shorts")) {
      video = await waitForElement(
        "#shorts-player > div.html5-video-container > video"
      );
    } else {
      video = await waitForElement("video");
    }

    // 로컬 서버(42424)에서 progressive stream URL 가져오기
    // background를 경유해서 요청 (content script의 localhost CORS 제한 우회)
    try {
      const cookieHeader = cookiesTxtToHeader(cookiesTxt);
      const match = cleanYouTubeUrl(location.href).match(/v=([^&]+)/);
      const videoId = match ? match[1] : null;

      const res = await chrome.runtime.sendMessage({
        type: "FETCH_LOCAL_SERVER",
        payload: {
          cookie: cookieHeader,
          userAgent: userAgent,
          videoId: videoId,
        },
      });

      if (res?.success && res.data?.streamUrl) {
        streamUrl = res.data.streamUrl;
        console.log("[streamUrl] 로컬 서버에서 수신:", streamUrl);
      } else {
        console.warn("[streamUrl] 로컬 서버 응답 없음, 빈 값으로 진행");
        streamUrl = "";
      }
    } catch (e) {
      console.warn("[streamUrl] 로컬 서버 요청 실패, 빈 값으로 진행:", e);
      streamUrl = "";
    }

    window.__currentTimeIntervalId = setInterval(
      decisionToRequest,
      CONST.CHECK_INTERVAL_MS,
      video
    );
  } catch (error) {
    console.error("interval error:", error);
  }
})();
