// ============================================================================
// ⚙️ config/game_config.js — 월광의 검객 3D MVP 중앙 설정
// ★ 이동속도·공격쿨·사거리·카메라·조명 등 조절값을 한 곳에서 관리 (하드코딩 금지)
// ============================================================================

export const GAME_CONFIG = {
  room: {
    width: 11.0,
    depth: 11.0,
    wallHeight: 4.8,
    playerMargin: 0.95,
  },

  player: {
    modelUrl: "./assets/models/Knight.glb",
    scale: 1.38,
    startPos: { x: 0, y: 0, z: 2.3 },
    moveSpeed: 4.4,          // 초당 이동 거리 (m/s)
    turnSpeed: 12.0,         // 회전 보간 속도
    bodyRadius: 0.48,
    attackCooldown: 0.58,    // 공격 쿨타임 (초)
    attackDuration: 0.48,    // 검 휘두르기 모션 시간 (초)
    attackHitTime: 0.17,     // 판정 발동 시점 (초)
    attackRange: 2.35,       // 검 공격 도달 거리 (m)
    attackArcDeg: 140,       // 전방 베기 부채꼴 각도
    attackTimeScale: 1.35,   // 공격 모션 배속 (경쾌한 손맛)
    runTimeScale: 1.15,
    fadeDuration: 0.14,
    // KayKit Adventurers Knight.glb (CC0) 내장 애니메이션 클립명
    anims: {
      idle: "Idle",
      run: "Running_A",
      attack: "1H_Melee_Attack_Slice_Horizontal",
    },
    // 검객(한손검)만 남기고 나머지 방패/양손검 슬롯 숨김
    hideNodes: [
      "1H_Sword_Offhand",
      "Badge_Shield",
      "Rectangle_Shield",
      "Round_Shield",
      "Spike_Shield",
      "2H_Sword",
    ],
    swordNodeName: "1H_Sword",
  },

  dummy: {
    position: { x: 0, y: 0, z: -1.65 },
    bodyRadius: 0.52,
    wobbleAmplitude: 0.42,
    wobbleDamping: 6.2,
    wobbleFreq: 18.0,
    flashDuration: 0.16,
  },

  camera: {
    fov: 50,
    // 뒤에서 어깨너머 3인칭 시점 (낮은 높이 + 수평에 가까운 피치 + 살짝 뒤로 뺀 거리)
    portraitHeight: 3.55,
    portraitDistance: 8.6,
    landscapeHeight: 3.1,
    landscapeDistance: 7.4,
    shoulderOffsetX: 0.95,
    lookAtHeight: 1.75,      // 피치 기준 시선 높이 (카메라 높이와 가까울수록 수평 시점)
    initialYaw: 0,           // 0 = 등 뒤(+Z), Math.PI = 정면(-Z)
    orbitSpeed: 0.007,       // 드래그 좌우 회전 감도 (rad/px)
    wallPadding: 0.55,       // 회전 시 벽 뒤로 뚫리지 않도록 실내 클램프 여백
    followLerp: 7.5,
  },

  mood: {
    bgHex: 0x0b0f18,
    fogHex: 0x0f1522,
    fogNear: 9.0,
    fogFar: 25.0,
    moonLightColor: 0x9ecaff,
    moonLightIntensity: 2.35,
    hemiSkyColor: 0x6c88b8,
    hemiGroundColor: 0x1e1d26,
    hemiIntensity: 0.85,
    torchColor: 0xff9b45,
    torchIntensity: 2.2,
    slashColor: 0xa6e4ff,
  },

  controls: {
    joystickDeadzone: 0.14,
    joystickMaxRadius: 42,
  },

  perf: {
    maxPixelRatio: 2,
    maxDelta: 0.05,
    shadowMapSize: 1024,
  },
};
