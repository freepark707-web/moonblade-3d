// ============================================================================
// 🌙 src/main.js — 월광의 검객 3D MVP 메인 루프 (60fps + delta-time)
// ★ 목표: "잿빛 성채의 방에서 월광 검객이 이동하고 검 공격 1개 하기"
// ============================================================================

import * as THREE from "three";
import { GAME_CONFIG } from "../config/game_config.js";
import { buildAshCitadelRoom } from "./scene_room.js";
import { createTrainingDummy } from "./dummy.js";
import { createMoonbladePlayer } from "./player.js";
import { createControls } from "./controls.js";

// 경량 Web Audio 합성 효과음 (외부 오디오 파일/키 0%, 첫 터치 후 자동 해제)
let audioCtx = null;
function ensureAudio() {
  if (!audioCtx && typeof window !== "undefined") {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playSlashSfx() {
  const ctx = ensureAudio();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.14);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  } catch (_e) { /* ignore */ }
}

function playHitWoodSfx() {
  const ctx = ensureAudio();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(170, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.12);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  } catch (_e) { /* ignore */ }
}

async function boot() {
  const canvas = document.getElementById("game-canvas");
  const loadingOverlay = document.getElementById("loading-overlay");
  const loadingText = document.getElementById("loading-text");
  const hitCountEl = document.getElementById("hit-count");
  const fpsBadgeEl = document.getElementById("fps-badge");
  const hitBannerEl = document.getElementById("hit-banner");
  const atkCdFillEl = document.getElementById("atk-cd-fill");

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, GAME_CONFIG.perf.maxPixelRatio));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(GAME_CONFIG.mood.bgHex);
  scene.fog = new THREE.Fog(
    GAME_CONFIG.mood.fogHex,
    GAME_CONFIG.mood.fogNear,
    GAME_CONFIG.mood.fogFar
  );

  const camera = new THREE.PerspectiveCamera(
    GAME_CONFIG.camera.fov,
    window.innerWidth / window.innerHeight,
    0.1,
    60
  );

  const getCamOffset = () =>
    window.innerHeight >= window.innerWidth
      ? GAME_CONFIG.camera.portraitOffset
      : GAME_CONFIG.camera.landscapeOffset;

  const initOff = getCamOffset();
  camera.position.set(
    GAME_CONFIG.player.startPos.x + initOff.x,
    initOff.y,
    GAME_CONFIG.player.startPos.z + initOff.z
  );
  camera.lookAt(0, GAME_CONFIG.camera.lookAheadY, 0);

  // 1) 잿빛 성채 방 + 조명
  const room = buildAshCitadelRoom(scene);

  // 2) 수련용 허수아비 1개
  const dummy = createTrainingDummy(scene);

  // 3) 월광 검객 (CC0 Knight.glb)
  let player = null;
  try {
    player = await createMoonbladePlayer(scene);
    if (loadingOverlay) loadingOverlay.classList.add("hidden");
  } catch (err) {
    if (loadingText) {
      loadingText.textContent = `3D 캐릭터 로딩 실패: ${err && err.message ? err.message : "네트워크/파일 확인 필요"}`;
    }
    return;
  }

  let hitBannerTimer = null;
  function showHitFeedback(totalHits) {
    if (hitCountEl) hitCountEl.textContent = String(totalHits);
    playHitWoodSfx();
    if (!hitBannerEl) return;
    hitBannerEl.textContent = `⚔️ 월광 베기 적중! (${totalHits})`;
    hitBannerEl.classList.remove("hidden");
    clearTimeout(hitBannerTimer);
    hitBannerTimer = setTimeout(() => hitBannerEl.classList.add("hidden"), 850);
  }

  // 4) 조작 연결 (모바일 터치 조이스틱 + WASD + 공격 버튼 1개)
  const controls = createControls({
    joyZone: document.getElementById("joy-zone"),
    joyKnob: document.getElementById("joy-knob"),
    attackBtn: document.getElementById("btn-attack"),
    onAttack: () => {
      if (player && player.triggerAttack()) {
        playSlashSfx();
      }
    },
  });

  // 리사이즈 대응
  window.addEventListener("resize", () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  });

  // 5) 60fps Delta-Time 메인 루프
  const camTarget = new THREE.Vector3();
  const camDesired = new THREE.Vector3();
  let lastTime = performance.now();
  let fpsFrames = 0;
  let fpsAccum = 0;
  let currentFps = 60;

  // 검증용 읽기 전용 스냅샷 노출
  window.__moonbladeDebug = () => ({
    ready: Boolean(player),
    player: player ? player.getState() : null,
    dummyHits: dummy.getHitCount(),
    fps: currentFps,
  });

  function animate(now) {
    requestAnimationFrame(animate);
    const rawDt = (now - lastTime) / 1000;
    lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.0001), GAME_CONFIG.perf.maxDelta);

    // FPS 측정
    fpsFrames += 1;
    fpsAccum += rawDt;
    if (fpsAccum >= 0.4) {
      currentFps = Math.round(fpsFrames / fpsAccum);
      if (fpsBadgeEl) fpsBadgeEl.textContent = `${currentFps} FPS`;
      fpsFrames = 0;
      fpsAccum = 0;
    }

    const moveVec = controls.getMoveVector();
    player.update(dt, moveVec, dummy, showHitFeedback);
    dummy.update(dt);
    room.update(dt);

    // 쿨타임 버튼 오버레이
    if (atkCdFillEl) {
      const ratio = player.getState().cooldownRatio;
      atkCdFillEl.style.height = `${Math.round(ratio * 100)}%`;
    }

    // 부드러운 3/4 팔로우 카메라
    const off = getCamOffset();
    camDesired.set(
      player.position.x * 0.65 + off.x,
      off.y,
      player.position.z * 0.72 + off.z
    );
    camera.position.lerp(camDesired, Math.min(1, GAME_CONFIG.camera.followLerp * dt));
    camTarget.set(
      player.position.x * 0.55,
      GAME_CONFIG.camera.lookAheadY,
      player.position.z * 0.55 - 0.5
    );
    camera.lookAt(camTarget);

    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
}

boot();
