// ============================================================================
// ⚔️ src/player.js — 월광 검객 (KayKit CC0 Knight.glb + Idle/Run/Attack + 월광 검기)
// ============================================================================

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { GAME_CONFIG } from "../config/game_config.js";

function shortestAngleDelta(from, to) {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export async function createMoonbladePlayer(scene) {
  const cfg = GAME_CONFIG.player;
  const root = new THREE.Group();
  root.position.set(cfg.startPos.x, cfg.startPos.y, cfg.startPos.z);
  // 시작 시 허수아비(-Z)를 바라보도록 설정
  root.rotation.y = Math.PI;
  scene.add(root);

  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync(cfg.modelUrl);
  const model = gltf.scene;
  model.scale.setScalar(cfg.scale);

  // 그림자 활성화 + 여분 방패/양손검 숨기고 한손검(1H_Sword)만 노출
  const hideSet = new Set(cfg.hideNodes || []);
  model.traverse((obj) => {
    if (hideSet.has(obj.name)) {
      obj.visible = false;
      return;
    }
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      // 한손검에 은은한 월광 은빛 광택 부여
      if (obj.name === cfg.swordNodeName || (obj.parent && obj.parent.name === cfg.swordNodeName)) {
        const cloned = obj.material.clone();
        cloned.emissive = new THREE.Color(0x55a8e8);
        cloned.emissiveIntensity = 0.38;
        cloned.metalness = 0.55;
        cloned.roughness = 0.3;
        obj.material = cloned;
      }
    }
  });
  root.add(model);

  // 월광 초승달 검기 아크 VFX (rotation.x = -PI/2 후 로컬 +Z 전방은 theta = -PI/2)
  const slashGeo = new THREE.RingGeometry(0.85, 2.05, 24, 1, -Math.PI * 0.85, Math.PI * 0.7);
  const slashMat = new THREE.MeshBasicMaterial({
    color: GAME_CONFIG.mood.slashColor,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const slashMesh = new THREE.Mesh(slashGeo, slashMat);
  slashMesh.rotation.x = -Math.PI / 2;
  slashMesh.position.set(0, 1.05, 0.15);
  slashMesh.visible = false;
  root.add(slashMesh);

  // AnimationMixer 설정 (Idle / Running_A / 1H_Melee_Attack_Slice_Horizontal)
  const mixer = new THREE.AnimationMixer(model);
  const clips = gltf.animations || [];
  const findClip = (name) => THREE.AnimationClip.findByName(clips, name);

  const idleClip = findClip(cfg.anims.idle) || clips[0];
  const runClip = findClip(cfg.anims.run) || idleClip;
  const atkClip = findClip(cfg.anims.attack) || idleClip;

  const actions = {
    idle: mixer.clipAction(idleClip),
    run: mixer.clipAction(runClip),
    attack: mixer.clipAction(atkClip),
  };

  actions.run.timeScale = cfg.runTimeScale;
  actions.attack.setLoop(THREE.LoopOnce, 1);
  actions.attack.clampWhenFinished = true;
  actions.attack.timeScale = cfg.attackTimeScale;

  let currentAnim = "idle";
  actions.idle.play();

  function switchAnim(nextName, forceRestart = false) {
    if (!actions[nextName]) return;
    if (currentAnim === nextName && !forceRestart) return;
    const prev = actions[currentAnim];
    const next = actions[nextName];
    next.reset();
    next.enabled = true;
    next.play();
    if (prev && prev !== next) {
      prev.crossFadeTo(next, cfg.fadeDuration, false);
    }
    currentAnim = nextName;
  }

  // 상태 변수 (프레임 독립 delta-time 기반)
  let cooldownTimer = 0;
  let attackTimer = 0;
  let attackHitChecked = false;
  let isAttacking = false;

  const halfW = GAME_CONFIG.room.width * 0.5 - GAME_CONFIG.room.playerMargin;
  const halfD = GAME_CONFIG.room.depth * 0.5 - GAME_CONFIG.room.playerMargin;

  function triggerAttack() {
    if (cooldownTimer > 0 || isAttacking) return false;
    isAttacking = true;
    attackTimer = 0;
    attackHitChecked = false;
    cooldownTimer = cfg.attackCooldown;
    switchAnim("attack", true);

    slashMesh.visible = true;
    slashMat.opacity = 0.78;
    slashMesh.rotation.z = -0.9;
    return true;
  }

  function checkSwordHit(dummy) {
    const dx = dummy.position.x - root.position.x;
    const dz = dummy.position.z - root.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist > cfg.attackRange + dummy.radius) return false;

    // 캐릭터 전방(+Z 로컬 -> sin(rotY), cos(rotY))과 허수아비 방향 내적 판정
    const fwdX = Math.sin(root.rotation.y);
    const fwdZ = Math.cos(root.rotation.y);
    const dirX = dx / (dist || 1);
    const dirZ = dz / (dist || 1);
    const dot = fwdX * dirX + fwdZ * dirZ;
    const minCos = Math.cos(((cfg.attackArcDeg * 0.5) * Math.PI) / 180);
    return dot >= minCos;
  }

  function update(dt, moveVec, dummy, onHitDummy) {
    if (cooldownTimer > 0) {
      cooldownTimer = Math.max(0, cooldownTimer - dt);
    }

    const moving = Math.hypot(moveVec.x, moveVec.z) > 0.02;

    if (isAttacking) {
      attackTimer += dt;
      const progress = Math.min(1, attackTimer / cfg.attackDuration);

      // 월광 검기 스윕 연출 (우측에서 좌측으로 전방 가로 베기)
      slashMesh.rotation.z = -0.55 + progress * 1.1;
      slashMat.opacity = Math.max(0, Math.sin(progress * Math.PI) * 0.82);

      // 판정 시점 1회 체크
      if (!attackHitChecked && attackTimer >= cfg.attackHitTime) {
        attackHitChecked = true;
        if (dummy && checkSwordHit(dummy)) {
          const hits = dummy.triggerHit(root.position);
          if (typeof onHitDummy === "function") onHitDummy(hits);
        }
      }

      if (attackTimer >= cfg.attackDuration) {
        isAttacking = false;
        slashMesh.visible = false;
        switchAnim(moving ? "run" : "idle");
      }
    } else if (moving) {
      // 이동 + 부드러운 회전
      root.position.x += moveVec.x * cfg.moveSpeed * dt;
      root.position.z += moveVec.z * cfg.moveSpeed * dt;

      const targetYaw = Math.atan2(moveVec.x, moveVec.z);
      const deltaYaw = shortestAngleDelta(root.rotation.y, targetYaw);
      root.rotation.y += deltaYaw * Math.min(1, cfg.turnSpeed * dt);

      switchAnim("run");
    } else {
      switchAnim("idle");
    }

    // 방 경계 충돌 제한
    root.position.x = THREE.MathUtils.clamp(root.position.x, -halfW, halfW);
    root.position.z = THREE.MathUtils.clamp(root.position.z, -halfD, halfD);

    // 허수아비 몸체 겹침 방지 (부드러운 원형 밀어내기)
    if (dummy) {
      const dx = root.position.x - dummy.position.x;
      const dz = root.position.z - dummy.position.z;
      const dist = Math.hypot(dx, dz);
      const minDist = cfg.bodyRadius + dummy.radius;
      if (dist < minDist && dist > 0.0001) {
        const push = minDist - dist;
        root.position.x += (dx / dist) * push;
        root.position.z += (dz / dist) * push;
      }
    }

    mixer.update(dt);
  }

  return {
    root,
    position: root.position,
    triggerAttack,
    update,
    getState: () => ({
      x: Number(root.position.x.toFixed(2)),
      z: Number(root.position.z.toFixed(2)),
      anim: currentAnim,
      isAttacking,
      cooldownRatio: cfg.attackCooldown > 0 ? cooldownTimer / cfg.attackCooldown : 0,
      clipNames: {
        idle: idleClip ? idleClip.name : null,
        run: runClip ? runClip.name : null,
        attack: atkClip ? atkClip.name : null,
      },
    }),
  };
}
