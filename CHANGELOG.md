# CHANGELOG (변경 이력)

> 프로젝트의 모든 변경사항을 날짜순으로 기록합니다.
> 실무에서는 "이 버전에서 뭐가 바뀌었지?"를 추적하는 핵심 문서입니다.
>
> 형식: [Semantic Versioning](https://semver.org/) - MAJOR.MINOR.PATCH
> - MAJOR: 큰 변경 (호환 안 되는 변경)
> - MINOR: 기능 추가
> - PATCH: 버그 수정

---

## [0.1.0] - 2026-02-27 (Phase 1: 프로토타입)

### Added (추가)
- 프로젝트 초기 구조 설정
  - CLAUDE.md, ARCHITECTURE.md, CONVENTIONS.md, README.md
  - docs/ 문서 6종 (비전, 개발순서, 용어집, 기술스택, QA, 파일가이드)
- 게임 엔진 코어
  - Game.js: 게임 상태 관리 (MENU/PLAY/LEVELUP/PAUSE/GAMEOVER)
  - Input.js: 키보드/마우스 입력 처리
  - Camera.js: 플레이어 추적 카메라 + 화면 흔들림
- 게임 객체 (Entities)
  - Player.js: WASD 이동, 체력, 무적, 레벨 시스템
  - Enemy.js: 플레이어 추적 AI, 피격/넉백, 4종 타입 (BAT/ZOMBIE/SKELETON/BOSS)
  - Gem.js: 경험치 보석, 자석 효과, 흔들림 애니메이션
  - Projectile.js: 투사체 이동, 수명, 관통
  - DamageText.js: 부유 데미지 숫자
- 무기 시스템
  - MagicWand.js: 자동 조준 투사체 (5레벨)
  - Garlic.js: 범위 피해 + 넉백 (5레벨)
- 게임 시스템
  - EnemySpawner.js: 시간별 웨이브 스폰, 보스 스폰
  - ExpSystem.js: 레벨업 선택지 생성, 무기/패시브 적용
  - CollisionSystem.js: 투사체↔적, 적↔플레이어, 보석↔플레이어
- UI
  - HUD.js: 체력바, 경험치바, 타이머, 킬수, 무기목록
  - LevelUpUI.js: 3개 선택 카드, 마우스 호버/클릭
  - MenuUI.js: 타이틀 화면
  - GameOverUI.js: 결과 화면 (통계 표시)
- 유틸리티
  - MathUtils.js: 거리, 정규화, 랜덤, 셔플
  - ObjectPool.js: 오브젝트 풀링 (적, 투사체, 보석, 데미지텍스트)
  - config.js: 모든 게임 수치 중앙 관리
- 패시브 아이템 4종: 이동속도, 최대HP, 보석범위, 방어력

### Fixed (버그 수정)
- [BUG-001] Garlic 무기로 적 처치 시 보석 미드롭 + 킬카운트 미증가
- [BUG-002] 넉백 중 적이 동시에 전진하여 넉백 효과 무효화
- [BUG-003] 넉백 감쇠가 프레임레이트에 의존적 (30fps vs 60fps 차이)
- [BUG-004] 게임 루프에서 매 프레임 불필요한 bind() 호출 (메모리 낭비)
- [BUG-005] 미사용 import 정리 (Player/clamp, Enemy/distance, HUD/CANVAS_WIDTH, LevelUpUI/EXP)

---

## [0.2.0] - 2026-03-07 (Phase 2: 게임 완성)

### Added (추가)
- 무기 6종 추가: HolyWater, KingBible, FireWand, Knife, LightningRing, Whip
- 무기 진화 시스템: 8종 진화 무기 (HolyWand, SoulEater, BloodyTear, ThousandEdge, LaBorra, UnholyVespers, Hellfire, ThunderLoop)
- 캐릭터 선택: Antonio(공격력+10%), Imelda(경험치+10%), Pasqualina(투사체속도+10%)
- 골드 시스템 + 영구 업그레이드 상점 (6종: 이동속도, 최대HP, 방어력, 공격력, 경험치, 골드)
- 디버그 모드: F1 토글 (A=자동레벨업, M=자석, K=전체처치, B=골드+1000, E=진화)
- ErrorGuard + Storage 기반 강화
- UI: PauseUI, CharSelectUI, UpgradeShopUI, EvolutionUI, VictoryUI
- 보물상자: 보스 처치 시 드롭, 진화 또는 폴백 보상

### Changed (변경)
- 적 사망 처리: Enemy.onDeath(game)으로 통합 (11곳 → 1곳)
- 매직 넘버: config.js로 이동 (SPREAD_ANGLE, HIT_COOLDOWN, COLLISION_RADIUS)
- 설계 규칙: 줄 수 기반 → 역할 기반으로 변경

### Fixed (수정)
- 범위 무기 골드 미지급 버그
- 범위 무기 보스 상자 미드롭 버그
- 배율 미적용 버그 (6종 무기)

---

## [Unreleased] - Phase 2 잔여 항목

### Added (추가)
- SoundManager: Web Audio API 기반 프로시저럴 효과음 8종 (hit, kill, levelup, evolve, pickup, chest, bosswarn, ui_click)
- VFX 시스템: ParticlePool (적 처치 파편, 보석 반짝임, 레벨업 링, 진화 플래시) + ScreenEffects (Screen Flash, Hit Freeze 메서드)
- 최종 보스 드라큘라 (STG-001): 30분에 등장, 처치 시 승리 (자동 승리 제거)
  - 드라큘라 전용 렌더링 (맥동, 보라 글로우, 두꺼운 테두리, 이름 표시)
  - HUD: 29:30 경고 텍스트 깜빡임 + 드라큘라 HP바 상단 표시
  - 드라큘라 스폰 후 일반 적 스폰 중단
- 디버그: Shift+T 타임스킵(+60초), N키 드라큘라 즉시 소환
- 디버그: V키 진화 무기 중복 생성 버그 수정, "(없음)" → "→ ★진화명" 표시 개선

### Changed (변경)
- 승리 조건: 30분 자동 승리 → 드라큘라 처치 시 승리
- 적 피격 시 빨간색 화면 플래시 추가
- 보석 획득 시 초록색 파티클 이펙트 추가
- 레벨업/진화 시 파티클 + 플래시 이펙트 추가

- VFX-003: 무기별 히트 이펙트 시스템
  - 히트 글로우 아웃라인: 적 피격 시 무기 색상별 발광 테두리 (0.15초 페이드)
  - 히트 파티클: 8종 무기별 고유 파티클 (shape 4종: circle/ring/line/star)
  - ParticlePool.emitHit(): 공격 반대 방향 콘(90도) 형태 방출
  - Lightning 계열 색상 분리: 노란색 → 하늘색 (#87ceeb)
  - Hit Freeze: 비활성화 (0) — 코드 기반에서는 렉으로 느껴짐
- VFX-004: 무기별 데미지 텍스트 색상 통일
  - 원칙: 데미지 텍스트 색 = 히트 파티클 색 = 히트 글로우 색
  - 16종 무기 전체 색상 정리 (12종 변경, 4종 유지)
  - CollisionSystem: proj.hitColor로 투사체 무기 텍스트 색상 전달
  - 진화 무기: DAMAGE_TEXT_COLOR 필드 추가 (렌더링 색과 분리)
  - KingBible/SoulEater 보라색 겹침 해소 (SoulEater → 초록)
- VFX-005: 흡혈 시각 피드백 (SoulEater, BloodyTear)
  - A: 힐 텍스트 (+N) 플레이어 머리 위 (초록 #69f0ae)
  - B: HP바 테두리 초록 플래시 (0.25초)
  - C: HP바 회복 구간 화이트민트 하이라이트 (#b9f6ca, 0.4초)
  - E: 플레이어 글로우 (무적 깜빡임과 독립, 0.5초, shadowBlur×3)
  - D(흡혈 파티클): Phase 3 보류 (보석 흡수 이펙트와 혼동 우려)
  - Player.heal() 메서드 신설 — VFX 타이머 자동 세팅
  - DamageText: 문자열 지원 추가 ("+N" 힐 텍스트용)
- STG-002: 난이도 곡선 세분화 + 디버그 개선 + 보스 버그 수정
- 드라큘라 디스폰 버그 수정 + 경고음/보스 BGM 추가
- DEP-002: GitHub Pages 배포 (bombcodee.github.io/VampireSuvivors)

### Planned (예정)
- ~~사운드: SoundManager (Web Audio API), 효과음 8종~~ ✅ SFX-001, SFX-003 완료
- ~~BGM 1곡 (로열티 프리)~~ ✅ SFX-002 완료 (7곡 전면 구현)
- 효과음 퀄리티 개선 (SFX-004)
- ~~VFX: ParticlePool, ScreenEffects (Hit Freeze, Screen Flash)~~ ✅ VFX-001, VFX-002 완료
- ~~VFX: 무기별 히트 이펙트 (글로우 + 파티클)~~ ✅ VFX-003 완료
- ~~VFX: 무기 데미지 텍스트 색상 정리~~ ✅ VFX-004 완료
- ~~VFX: 흡혈 시각 표시~~ ✅ VFX-005 완료
- ~~스테이지: 30분 타이머 + 최종 보스, 난이도 곡선 세분화~~ ✅ STG-001, STG-002 완료
- UI: PauseUI 영구 업그레이드 보너스 표시

### SFX-002: BGM 전면 구현 (2026-03-19)
- BGM 파일 7종 OpenGameArt.org(CC0/CC-BY)에서 다운로드 → `assets/audio/`
  - `bgm_menu.ogg` — 메인 메뉴 루프
  - `bgm_game.ogg` — 게임 플레이 루프
  - `bgm_boss.ogg` — 드라큘라 전투 루프
  - `bgm_gameover_stinger.ogg` — 게임오버 스팅거 (1회)
  - `bgm_gameover_loop.ogg` — 게임오버 이후 루프
  - `bgm_victory_stinger.ogg` — 승리 스팅거 (1회)
  - `bgm_victory_loop.ogg` — 승리 이후 루프
- SoundManager.js: 오실레이터 기반 보스 BGM 완전 제거 → 범용 BGM 시스템으로 교체
  - `playBGM(name, loop)`: 트랙 전환 (현재 트랙 즉시 정지 + 새 트랙 시작)
  - `stopBGM(fade, fadeDuration)`: fade-out 정지 (28초 슬로우 페이드 지원)
  - `_loadBGM(name, url)`: 비동기 버퍼 로드 + pending 자동 재생
  - 스팅거 → 루프 자동 전환: `source.onended` 기반
- Game.js: 최초 유저 입력 → `playBGM('menu')`, 게임 시작 → `playBGM('game')`
  - 승리 → `playBGM('victory_stinger', false)` → 자동으로 `victory_loop`
  - 게임오버 → `playBGM('gameover_stinger', false)` → 자동으로 `gameover_loop`
  - 메뉴 복귀 → `playBGM('menu')`
- EnemySpawner.js: 29:30 경고 → `stopBGM(true, 28)`, 드라큘라 스폰 → `playBGM('boss')`

### Bug Fix (2026-03-19)
- [BUG-006] BGM 동시 재생 버그: `stopBGM(fade, 28)` 후 빠른 전환 시 구 BGM + 신 BGM 겹침
  - 원인: `_bgmCurrentSource = null` 직후 `srcToStop`이 audio graph에 남아 있음
  - 수정: `_bgmFadingSource` 추적 변수 추가 → `playBGM()` 호출 시 즉시 정지
- [BUG-007] 디버그 L키 레벨 미반영: 레벨업 UI는 뜨나 HUD 레벨 숫자 미변경
  - 원인: `game.onLevelUp()` 만 호출, `player.level++` 없음
  - 수정: DebugMode.js L키 핸들러에 `player.level++` + `expToNext` 갱신 추가

### QoL 개선 (2026-03-21)
- BGM 자동 시작 개선
  - `SoundManager.resume()` → Promise 반환, `_setupAudioResume()` async/await 적용
  - `playBGM('menu')`를 constructor에서 즉시 예약 → AudioContext resume 시 자동 시작
  - resume 트리거: `click` + `keydown` + `mousemove` — 마우스 이동만으로도 BGM 시작
- 캐릭터 선택 포커싱 효과음: 좌우 이동/숫자키로 캐릭터 바꿀 때 `ui_click` 재생
- 음소거 버튼 추가 (우측 하단, 모든 화면에서 항상 표시)
  - 🔊 스피커 + 음파 아이콘 (켜짐) / 🔇 스피커 + X 아이콘 (음소거), 클릭으로 토글
  - `_muteBtn` + `_setupMuteButton()` + `_renderMuteButton()` — Game.js에 추가
- POL-008 개발 예정 등록: 설정/옵션 창 (BGM/SFX 슬라이더 등, Phase 3 예정)

---

## [Unreleased] - 비주얼/UX 대개조 (2026-11-30 ~ 2026-12-02)

> "색깔 원 → 실제 그림" 오리지널 IP화 1차. 인게임 픽셀아트 스프라이트 + 고급 연출 + 반응형/접근성.
> 에셋 파이프라인: 사용자가 GPT로 마젠타 배경 스프라이트 생성 → Claude가 PIL로 투명처리 → 게임 연결.

### Added (추가) — 인게임 스프라이트/분위기 (11-30 ~ 12-01)
- 캐릭터(엘리사·레이븐) + 적 인게임 스프라이트(박쥐·좀비·해골·데스나이트·드라큘라), 돌바닥 타일
- VFX-006 분위기 오버레이: 비네트 + 월드고정 안개 구름 텍스처(피어오름) + 컬러 그레이드
- 적 오러: 입자 기반 "진짜 연기"(보스 적색/드라큘라 보라, 발밑 유동), 드라큘라 **림라이트**(실루엣 백라이트)
- STG-004 맵 소품(횃불·석상·비석 결정론 스캐터) + STG-005 소환 제단(펜타그램 채널링 + 색깔별 랜덤 보상)
- HiDPI 유동 해상도(DPR 대응), 보스/드라큘라 이동속도 상향 + 넉백저항(KNOCKBACK_MUL)

### Added (추가) — 이번 세션 비주얼/UX (12-01 ~ 12-02)
- **경험치 보석 → 영혼 불꽃**: 흰 불꽃 시트(1×8) → 5등급 색 틴팅(캐시) + 프레임 재생(fps11) 랜덤 일렁임
  - 중심 가산 코어(부피감) + 뒤 오러 글로우 + 흰 핫코어. 픽업 반짝임 = 등급색 통일
  - 후보 3세트 중 set2 확정. 디버그 **J**로 런타임 세트 순환 + 테스트보석 스폰
  - 신규: `entities/Gem.js`(틴팅 시트 렌더), `utils/Sprite.js`. 에셋: `assets/effects/soul_sheet.png`
- **보물상자 오픈 컷신**: 새 상태 `CHEST_OPENING` + 독립모듈 `ui/ChestOpeningUI.js`
  - 암전 → 상자 드롭 등장 → 정면 3프레임 스프라이트(닫힘/반/활짝) → **소프트 볼류메트릭 금빛**(blur+그라데이션+God-ray) + 떠오르는 보석빛/반짝이 → 기존 EVOLUTION 보상
  - 뚜껑 열림 순간 'chest' 사운드, 0.25s 뒤 클릭/스페이스/엔터 스킵. 에셋: `assets/effects/chest_sheet.png`
- **골드 획득 연출**: 신규 `ui/GoldFx.js` — 처치 위치 → HUD 골드 숫자 중앙으로 코인 포물선 비행 + 가속 흡입
  - 왕관 금화 스프라이트 + 6프레임 회전, 도착 시 HUD 골드 **톡 튐** + 'coin' 틱 사운드(SoundManager 신규)
  - 골드는 즉시 적립(손실X), 코인은 시각연출(동시 22개 캡). 코인 글로우 제거(사용자 요청)
- **반응형 캔버스**: 창/모니터/브라우저 줌(50~200%)에 맞춰 자동 꽉 채우기(4:3 레터박스) + HiDPI 선명도 유지
- **전체 키보드 조작**: 레벨업/진화 선택 키보드화(←→/A·D 이동, Enter·Space 선택, 1~9 직접) — 마우스 없이 전 과정 플레이 가능
  - 가로 카드 캐러셀 `ui/CardSelector.js`: 카드 한 줄 배치, 넘치면 선택 카드 중앙 슬라이드(◀ n/N ▶)
- **전역 단축키**: Shift+M 음소거(메인메뉴·개발자모드 포함 전역) / Shift+X 처음 화면으로 + 일시정지 메뉴 "처음 화면" 옵션

### Fixed (수정)
- [BUG-008] 골드 코인 다중 획득 시 좌상단으로 쏠림 — 원인: GoldFx가 코인별 `setTransform(1,…)`로 DPR 변환 파괴
  - 수정: 코인별 `ctx.save()/restore()`로 교체(DPR 변환 보존). DPR>1(브라우저 150%)에서만 발현되던 버그
- 골드 코인 도착 위치 좌편향 → 골드 "숫자" 중앙으로 정렬. 비행 경로 직진화 + 부드러운 가감속(텔레포트 느낌 완화)

### Docs (문서)
- STG-008 보물상자 등급화, UI-010 와이드 레터박스 검토, UI-011 UI 디테일/숨은버그 PLANNED 등록
