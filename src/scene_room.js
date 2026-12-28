// ============================================================================
// 🏰 src/scene_room.js — 잿빛 성채 방 1개 (2D 월광 무드 계승 · 프리미티브 + 절차적 석재 텍스처)
// ============================================================================

import * as THREE from "three";
import { GAME_CONFIG } from "../config/game_config.js";

function createStoneTileTexture(baseColor, groutColor, tiles = 6) {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);

  const step = size / tiles;
  for (let y = 0; y < tiles; y += 1) {
    for (let x = 0; x < tiles; x += 1) {
      const shade = ((x * 37 + y * 53) % 17) - 8;
      ctx.fillStyle = `rgba(${180 + shade * 2}, ${194 + shade * 2}, ${216 + shade * 2}, 0.055)`;
      ctx.fillRect(x * step + 2, y * step + 2, step - 4, step - 4);
    }
  }

  ctx.strokeStyle = groutColor;
  ctx.lineWidth = 3;
  for (let i = 0; i <= tiles; i += 1) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildAshCitadelRoom(scene) {
  const { width, depth, wallHeight } = GAME_CONFIG.room;
  const mood = GAME_CONFIG.mood;
  const halfW = width * 0.5;
  const halfD = depth * 0.5;

  const group = new THREE.Group();
  group.name = "AshCitadelRoom";

  // 1) 바닥: 잿빛 성채 석재 타일 + 중앙 월광 문양 링
  const floorTex = createStoneTileTexture("#1b2230", "#0e131c", 4);
  floorTex.repeat.set(4, 4);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.88,
    metalness: 0.08,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // 바닥 중앙 월광 석조 원형 문양
  const emblemMat = new THREE.MeshStandardMaterial({
    color: 0x2c3b52,
    emissive: 0x1c3554,
    emissiveIntensity: 0.55,
    roughness: 0.65,
    metalness: 0.25,
  });
  const emblemRing = new THREE.Mesh(new THREE.RingGeometry(2.05, 2.24, 48), emblemMat);
  emblemRing.rotation.x = -Math.PI / 2;
  emblemRing.position.y = 0.008;
  emblemRing.receiveShadow = true;
  group.add(emblemRing);

  const innerRing = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.0, 36), emblemMat);
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.set(0, 0.009, GAME_CONFIG.dummy.position.z);
  group.add(innerRing);

  // 2) 사방 성채 벽체 (앞쪽 벽은 카메라 시야를 위해 낮은 석재 난간으로 처리)
  const wallTex = createStoneTileTexture("#202838", "#101620", 4);
  wallTex.repeat.set(3, 2);
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTex,
    roughness: 0.92,
    metalness: 0.05,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x2c3547,
    roughness: 0.82,
    metalness: 0.14,
  });

  // 뒤쪽 벽 (-Z)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(width + 0.6, wallHeight, 0.45), wallMat);
  backWall.position.set(0, wallHeight * 0.5, -halfD - 0.22);
  backWall.receiveShadow = true;
  group.add(backWall);

  // 좌·우 벽
  const sideGeo = new THREE.BoxGeometry(0.45, wallHeight, depth + 0.6);
  const leftWall = new THREE.Mesh(sideGeo, wallMat);
  leftWall.position.set(-halfW - 0.22, wallHeight * 0.5, 0);
  leftWall.receiveShadow = true;
  group.add(leftWall);

  const rightWall = new THREE.Mesh(sideGeo, wallMat);
  rightWall.position.set(halfW + 0.22, wallHeight * 0.5, 0);
  rightWall.receiveShadow = true;
  group.add(rightWall);

  // 앞쪽 낮은 석재 턱 (+Z, 시야 방해 없이 방 경계만 표시)
  const frontCurb = new THREE.Mesh(new THREE.BoxGeometry(width + 0.6, 0.36, 0.4), trimMat);
  frontCurb.position.set(0, 0.18, halfD + 0.2);
  frontCurb.receiveShadow = true;
  group.add(frontCurb);

  // 3) 4모서리 고딕 기둥
  const pillarGeo = new THREE.BoxGeometry(0.75, wallHeight + 0.3, 0.75);
  const capGeo = new THREE.BoxGeometry(0.95, 0.28, 0.95);
  [
    [-halfW + 0.2, -halfD + 0.2],
    [halfW - 0.2, -halfD + 0.2],
    [-halfW + 0.2, halfD - 0.2],
    [halfW - 0.2, halfD - 0.2],
  ].forEach(([px, pz]) => {
    const pillar = new THREE.Mesh(pillarGeo, trimMat);
    pillar.position.set(px, (wallHeight + 0.3) * 0.5, pz);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    group.add(pillar);

    const cap = new THREE.Mesh(capGeo, trimMat);
    cap.position.set(px, 0.14, pz);
    cap.receiveShadow = true;
    group.add(cap);
  });

  // 4) 뒷벽 중앙 월광 아치 창문 + 은빛 만월 + 은은한 달빛 광선 기둥
  const winFrameMat = new THREE.MeshStandardMaterial({
    color: 0x151b26,
    roughness: 0.75,
    metalness: 0.35,
  });
  const winGlowMat = new THREE.MeshBasicMaterial({
    color: 0xb7dcff,
    transparent: true,
    opacity: 0.92,
  });

  const windowMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 3.0), winGlowMat);
  windowMesh.position.set(0, 2.55, -halfD + 0.02);
  group.add(windowMesh);

  // 고딕 창살 (십자 + 테두리)
  const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 3.05, 0.12), winFrameMat);
  vBar.position.set(0, 2.55, -halfD + 0.06);
  group.add(vBar);
  const hBar = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.11, 0.12), winFrameMat);
  hBar.position.set(0, 2.7, -halfD + 0.06);
  group.add(hBar);

  // 달빛 볼류메트릭 느낌 광선 원뿔
  const beamGeo = new THREE.ConeGeometry(2.7, 7.2, 24, 1, true);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x8cc8ff,
    transparent: true,
    opacity: 0.065,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const moonBeam = new THREE.Mesh(beamGeo, beamMat);
  moonBeam.position.set(0, 2.2, -2.55);
  moonBeam.rotation.x = Math.PI * 0.22;
  group.add(moonBeam);

  // 5) 조명 구성: 차가운 은빛 월광(메인 그림자) + 반구광 + 양쪽 횃불 화로 2개(따뜻한 대비)
  const hemi = new THREE.HemisphereLight(mood.hemiSkyColor, mood.hemiGroundColor, mood.hemiIntensity);
  scene.add(hemi);

  const moonDir = new THREE.DirectionalLight(mood.moonLightColor, mood.moonLightIntensity);
  moonDir.position.set(-2.2, 9.2, -5.4);
  moonDir.castShadow = true;
  moonDir.shadow.mapSize.set(GAME_CONFIG.perf.shadowMapSize, GAME_CONFIG.perf.shadowMapSize);
  moonDir.shadow.camera.near = 1;
  moonDir.shadow.camera.far = 24;
  moonDir.shadow.camera.left = -7;
  moonDir.shadow.camera.right = 7;
  moonDir.shadow.camera.top = 7;
  moonDir.shadow.camera.bottom = -7;
  moonDir.shadow.bias = -0.0005;
  scene.add(moonDir);

  // 캐릭터 정면 윤곽이 어둡지 않게 살려주는 은은한 월광 림/필 라이트
  const rimLight = new THREE.DirectionalLight(0x88b8ee, 0.72);
  rimLight.position.set(4.5, 4.8, 5.5);
  scene.add(rimLight);

  // 양쪽 성채 횃불 화로 2개 (따뜻한 호박색 포인트 라이트)
  const torches = [];
  const brazierMat = new THREE.MeshStandardMaterial({
    color: 0x242833,
    roughness: 0.65,
    metalness: 0.6,
  });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffb35c });

  [-2.85, 2.85].forEach((tx, idx) => {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 1.05, 8), brazierMat);
    stand.position.set(tx, 0.525, -halfD + 0.85);
    stand.castShadow = true;
    group.add(stand);

    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.16, 0.24, 8), brazierMat);
    bowl.position.set(tx, 1.12, -halfD + 0.85);
    group.add(bowl);

    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), flameMat);
    flame.position.set(tx, 1.32, -halfD + 0.85);
    group.add(flame);

    const light = new THREE.PointLight(mood.torchColor, mood.torchIntensity, 8.5, 1.7);
    light.position.set(tx, 1.65, -halfD + 1.0);
    scene.add(light);
    torches.push({ light, flame, phase: idx * 2.1 });
  });

  // 6) 은은한 월광 먼지 입자 (60개)
  const dustCount = 60;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i += 1) {
    dustPos[i * 3] = (Math.random() - 0.5) * (width - 1.5);
    dustPos[i * 3 + 1] = 0.3 + Math.random() * 3.8;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * (depth - 1.5);
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xcbe6ff,
    size: 0.055,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  group.add(dustPoints);

  scene.add(group);

  let elapsed = 0;
  function update(dt) {
    elapsed += dt;
    torches.forEach((t) => {
      const flicker = Math.sin(elapsed * 9.5 + t.phase) * 0.18 + Math.sin(elapsed * 17.3 + t.phase) * 0.09;
      t.light.intensity = mood.torchIntensity + flicker;
      const s = 1 + flicker * 0.25;
      t.flame.scale.set(s, s * 1.25, s);
      t.flame.rotation.y += dt * 2.2;
    });

    const posAttr = dustGeo.attributes.position;
    for (let i = 0; i < dustCount; i += 1) {
      let y = posAttr.getY(i) + dt * 0.16;
      if (y > 4.2) y = 0.25;
      posAttr.setY(i, y);
    }
    posAttr.needsUpdate = true;
  }

  return { group, update };
}
