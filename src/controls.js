// ============================================================================
// 🕹️ src/controls.js — 모바일 터치 조이스틱 + 데스크톱 WASD + 공격 버튼 1개
// ============================================================================

import { GAME_CONFIG } from "../config/game_config.js";

export function createControls({ joyZone, joyKnob, attackBtn, onAttack }) {
  const deadzone = GAME_CONFIG.controls.joystickDeadzone;
  const maxR = GAME_CONFIG.controls.joystickMaxRadius;

  const keys = new Set();
  const joyVec = { x: 0, z: 0 };
  let activePointerId = null;
  let joyCenter = { x: 0, y: 0 };

  function updateKnobVisual(dx, dy) {
    if (!joyKnob) return;
    joyKnob.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  }

  function resetJoy() {
    activePointerId = null;
    joyVec.x = 0;
    joyVec.z = 0;
    if (joyZone) joyZone.classList.remove("is-dragging");
    updateKnobVisual(0, 0);
  }

  function handleJoyMove(clientX, clientY) {
    const rawX = clientX - joyCenter.x;
    const rawY = clientY - joyCenter.y;
    const dist = Math.hypot(rawX, rawY);
    const clamped = Math.min(dist, maxR);
    const angle = Math.atan2(rawY, rawX);
    const dx = Math.cos(angle) * clamped;
    const dy = Math.sin(angle) * clamped;
    updateKnobVisual(dx, dy);

    const norm = clamped / maxR;
    if (norm < deadzone) {
      joyVec.x = 0;
      joyVec.z = 0;
    } else {
      const scaled = (norm - deadzone) / (1 - deadzone);
      joyVec.x = Math.cos(angle) * scaled;
      joyVec.z = Math.sin(angle) * scaled;
    }
  }

  if (joyZone) {
    joyZone.addEventListener("pointerdown", (e) => {
      if (activePointerId !== null) return;
      e.preventDefault();
      activePointerId = e.pointerId;
      try { joyZone.setPointerCapture(e.pointerId); } catch (_e) { /* ignore */ }
      const rect = joyZone.getBoundingClientRect();
      joyCenter = { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 };
      joyZone.classList.add("is-dragging");
      handleJoyMove(e.clientX, e.clientY);
    });

    joyZone.addEventListener("pointermove", (e) => {
      if (e.pointerId !== activePointerId) return;
      e.preventDefault();
      handleJoyMove(e.clientX, e.clientY);
    });

    const onUp = (e) => {
      if (e.pointerId !== activePointerId) return;
      resetJoy();
    };
    joyZone.addEventListener("pointerup", onUp);
    joyZone.addEventListener("pointercancel", onUp);
  }

  // 공격 버튼 (pointerdown으로 모바일 즉시 반응)
  if (attackBtn) {
    attackBtn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      attackBtn.classList.add("is-pressed");
      if (typeof onAttack === "function") onAttack();
    });
    const clearPress = () => attackBtn.classList.remove("is-pressed");
    attackBtn.addEventListener("pointerup", clearPress);
    attackBtn.addEventListener("pointercancel", clearPress);
    attackBtn.addEventListener("pointerleave", clearPress);
  }

  // 데스크톱 WASD / 방향키 + Space / J 공격
  window.addEventListener("keydown", (e) => {
    const code = e.code;
    if (["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(code)) {
      keys.add(code);
    } else if ((code === "Space" || code === "KeyJ" || code === "Enter") && !e.repeat) {
      e.preventDefault();
      if (typeof onAttack === "function") onAttack();
    }
  });

  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });

  window.addEventListener("blur", () => {
    keys.clear();
    resetJoy();
  });

  function getMoveVector() {
    let kx = 0;
    let kz = 0;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) kx -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) kx += 1;
    if (keys.has("KeyW") || keys.has("ArrowUp")) kz -= 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) kz += 1;

    if (kx !== 0 || kz !== 0) {
      const len = Math.hypot(kx, kz) || 1;
      return { x: kx / len, z: kz / len };
    }
    return { x: joyVec.x, z: joyVec.z };
  }

  return { getMoveVector };
}
