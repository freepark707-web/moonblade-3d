# 🌙 월광의 검객 3D MVP (`moonblade_3d`)

**"3D가 솔로·무료·웹(GitHub Pages)으로 가능한가?"**를 증명하는 월광 테마 첫 3D 프로토타입입니다.
잿빛 성채의 수련의 방에서 무료 CC0 3D 기사(`Knight.glb`)가 이동하고 검 공격 1개로 허수아비를 타격합니다.

## 실행 방법 (로컬 / GitHub Pages)
ES Module + `.glb` 파일 로딩을 위해 로컬 HTTP 서버로 실행합니다(빌드 불필요):

```powershell
cd C:\Users\박영식\Claude_Workspace\Orca-Lab\moonblade_3d
python -m http.server 8910
```
브라우저에서 `http://127.0.0.1:8910/` 접속.
*(GitHub Pages 정적 호스팅에 그대로 업로드해도 즉시 실행됩니다.)*

## 조작 방법
- **모바일**: 좌측 하단 가상 조이스틱(이동) + 우측 하단 `⚔️ 베기` 버튼(공격)
- **데스크톱**: `WASD` 또는 방향키(이동) + `Space` / `J` / `Enter`(공격)

## 설정 변경
이동속도, 공격 쿨타임, 공격 사거리, 조명, 카메라 오프셋은 [`config/game_config.js`](./config/game_config.js) 한 곳에서 조절합니다.

## 라이선스
[`LICENSES.md`](./LICENSES.md) 참고 (KayKit Adventurers Pack 1.0 **CC0 1.0 Public Domain**, Three.js **MIT**).
