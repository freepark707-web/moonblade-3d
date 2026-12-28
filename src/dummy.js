// ============================================================================
// 🎯 src/dummy.js — 수련용 허수아비 1개 (피격 시 흔들림 + 플래시 + 스파크 반응)
// ============================================================================

import * as THREE from "three";
import { GAME_CONFIG } from "../config/game_config.js";

export function createTrainingDummy(scene) {
  const cfg = GAME_CONFIG.dummy;

  const root = new THREE.Group();
  root.position.set(cfg.position.x, cfg.position.y, cfg.position.z);

  // 바닥 고정 목재 받침대 (피격 시 고정)
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.9 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.16, 12), baseMat);
  base.position.y = 0.08;
  base.castShadow = true;
  base.receiveShadow = true;
  root.add(base);

  // 흔들리는 상단 피벗
  const pivot = new THREE.Group();
  pivot.position.y = 0.14;
  root.add(pivot);

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c4330, roughness: 0.88 });
  const strawMat = new THREE.MeshStandardMaterial({
    color: 0xc2a36b,
    emissive: 0x000000,
    roughness: 0.92,
  });
  const bandMat = new THREE.MeshStandardMaterial({
    color: 0x2c3c54,
    emissive: 0x0d1b2c,
    roughness: 0.7,
    metalness: 0.2,
  });

  // 중심 기둥
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.85, 8), woodMat);
  post.position.y = 0.92;
  post.castShadow = true;
  pivot.add(post);

  // 짚 몸통
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.95, 12), strawMat);
  torso.position.y = 1.15;
  torso.castShadow = true;
  torso.receiveShadow = true;
  pivot.add(torso);

  // 허리 천 띠 (월광 테마 남청색)
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.31, 0.16, 12), bandMat);
  belt.position.y = 1.05;
  pivot.add(belt);

  // 가로 팔대
  const crossArm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.38, 8), woodMat);
  crossArm.rotation.z = Math.PI / 2;
  crossArm.position.y = 1.38;
  crossArm.castShadow = true;
  pivot.add(crossArm);

  // 짚 머리
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), strawMat);
  head.position.y = 1.84;
  head.castShadow = true;
  pivot.add(head);

  // 피격 스파크 풀 (14개)
  const sparks = [];
  const sparkGeo = new THREE.OctahedronGeometry(0.055, 0);
  for (let i = 0; i < 14; i += 1) {
    const smat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0xaee6ff : 0xf4d898,
      transparent: true,
      opacity: 0,
    });
    const mesh = new THREE.Mesh(sparkGeo, smat);
    mesh.visible = false;
    scene.add(mesh);
    sparks.push({ mesh, vel: new THREE.Vector3(), life: 0, maxLife: 0.42 });
  }

  scene.add(root);

  let hitCount = 0;
  let wobbleTime = 99;
  let wobbleAxisX = 1;
  let wobbleAxisZ = 0;
  let flashTimer = 0;

  function triggerHit(attackerPos) {
    hitCount += 1;

    // 타격 방향 벡터 계산 (기사가 때린 방향으로 허수아비가 뒤로 젖혀지며 진동)
    const dx = root.position.x - attackerPos.x;
    const dz = root.position.z - attackerPos.z;
    const len = Math.hypot(dx, dz) || 1;
    const nx = dx / len;
    const nz = dz / len;
    // X회전은 Z방향 기울임, Z회전은 -X방향 기울임
    wobbleAxisX = nz;
    wobbleAxisZ = -nx;
    wobbleTime = 0;
    flashTimer = cfg.flashDuration;

    // 스파크 방출
    const originY = root.position.y + 1.25;
    sparks.forEach((s) => {
      s.mesh.position.set(
        root.position.x + (Math.random() - 0.5) * 0.25,
        originY + (Math.random() - 0.5) * 0.35,
        root.position.z + (Math.random() - 0.5) * 0.25
      );
      s.vel.set(
        nx * (1.8 + Math.random() * 2.2) + (Math.random() - 0.5) * 2.6,
        1.4 + Math.random() * 2.4,
        nz * (1.8 + Math.random() * 2.2) + (Math.random() - 0.5) * 2.6
      );
      s.maxLife = 0.32 + Math.random() * 0.2;
      s.life = s.maxLife;
      s.mesh.visible = true;
      s.mesh.material.opacity = 1;
    });

    return hitCount;
  }

  function update(dt) {
    // 감쇠 진동 흔들림
    if (wobbleTime < 2.2) {
      wobbleTime += dt;
      const decay = Math.exp(-cfg.wobbleDamping * wobbleTime);
      const angle = Math.sin(wobbleTime * cfg.wobbleFreq) * cfg.wobbleAmplitude * decay;
      pivot.rotation.x = wobbleAxisX * angle;
      pivot.rotation.z = wobbleAxisZ * angle;
    } else {
      pivot.rotation.x = 0;
      pivot.rotation.z = 0;
    }

    // 피격 하얀 월광 플래시
    if (flashTimer > 0) {
      flashTimer = Math.max(0, flashTimer - dt);
      const ratio = flashTimer / cfg.flashDuration;
      strawMat.emissive.setHex(0x88d4ff);
      strawMat.emissiveIntensity = ratio * 1.15;
    } else if (strawMat.emissiveIntensity > 0) {
      strawMat.emissiveIntensity = 0;
    }

    // 스파크 업데이트
    sparks.forEach((s) => {
      if (s.life <= 0) return;
      s.life -= dt;
      if (s.life <= 0) {
        s.mesh.visible = false;
        return;
      }
      s.vel.y -= 8.5 * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      s.mesh.rotation.x += dt * 7;
      s.mesh.rotation.y += dt * 9;
      const t = s.life / s.maxLife;
      s.mesh.material.opacity = t;
      s.mesh.scale.setScalar(0.5 + t * 0.8);
    });
  }

  return {
    root,
    position: root.position,
    radius: cfg.bodyRadius,
    getHitCount: () => hitCount,
    triggerHit,
    update,
  };
}
