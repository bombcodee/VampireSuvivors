/**
 * 게임 매니저 (Game) - 싱글톤
 * - 게임 전체를 관리하는 "사령탑"
 * - 모든 시스템을 소유하고 매 프레임 업데이트/렌더를 지휘한다
 * - 게임 상태(MENU, CHARSELECT, SHOP, PLAY, LEVELUP, PAUSE, GAMEOVER, VICTORY) 관리
 */
import { CANVAS_WIDTH, CANVAS_HEIGHT, GAME, POOL_SIZES, CHARACTERS } from '../data/config.js';
import { Input } from './Input.js';
import { Camera } from './Camera.js';
import { Player } from '../entities/Player.js';
import { Enemy } from '../entities/Enemy.js';
import { Gem } from '../entities/Gem.js';
import { Projectile } from '../entities/Projectile.js';
import { DamageText } from '../entities/DamageText.js';
import { Chest } from '../entities/Chest.js';
import { ObjectPool } from '../utils/ObjectPool.js';
import { EnemySpawner } from '../systems/EnemySpawner.js';
import { ExpSystem } from '../systems/ExpSystem.js';
import { CollisionSystem } from '../systems/CollisionSystem.js';
import { EvolutionSystem } from '../systems/EvolutionSystem.js';
import { HUD } from '../ui/HUD.js';
import { LevelUpUI } from '../ui/LevelUpUI.js';
import { EvolutionUI } from '../ui/EvolutionUI.js';
import { ChestOpeningUI } from '../ui/ChestOpeningUI.js';
import { GoldFx } from '../ui/GoldFx.js';
import { MenuUI } from '../ui/MenuUI.js';
import { GameOverUI } from '../ui/GameOverUI.js';
import { VictoryUI } from '../ui/VictoryUI.js';
import { CharSelectUI } from '../ui/CharSelectUI.js';
import { PauseUI } from '../ui/PauseUI.js';
import { UpgradeShopUI } from '../ui/UpgradeShopUI.js';
import { UpgradeSystem } from '../systems/UpgradeSystem.js';
import { Storage } from '../utils/Storage.js';
import { DebugMode } from './DebugMode.js';
import { SoundManager } from './SoundManager.js';
import { ParticlePool } from '../effects/ParticlePool.js';
import { ScreenEffects } from '../effects/ScreenEffects.js';
import { StageDecor } from '../effects/StageDecor.js';
import { RitualSite } from '../systems/RitualSite.js';
import { ErrorGuard } from '../utils/ErrorGuard.js';

/**
 * 게임 상태 열거값
 * - 게임은 항상 이 7가지 상태 중 하나
 */
const STATE = {
    MENU: 'MENU',
    CHARSELECT: 'CHARSELECT',
    SHOP: 'SHOP',
    PLAY: 'PLAY',
    LEVELUP: 'LEVELUP',
    CHEST_OPENING: 'CHEST_OPENING',
    EVOLUTION: 'EVOLUTION',
    PAUSE: 'PAUSE',
    GAMEOVER: 'GAMEOVER',
    VICTORY: 'VICTORY',
};

export class Game {
    /**
     * @param {HTMLCanvasElement} canvas - 게임 캔버스 요소
     */
    constructor(canvas) {
        // ===== 캔버스 =====
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');

        // 논리 크기 (게임 좌표계는 항상 800×600 유지)
        this.width = CANVAS_WIDTH;
        this.height = CANVAS_HEIGHT;

        // 고해상도(HiDPI) 대응: 디스플레이 배율만큼 백킹 해상도를 올려 선명하게.
        // 브라우저 줌/모니터가 바뀌면 배율도 바뀌므로, resize 때마다 재적용(유동 대응).
        this._dpr = 0;
        this._cssW = 0;    // 현재 표시(CSS) 크기 — 반응형 재적용 판단용
        this._cssH = 0;
        this._applyResolution();
        window.addEventListener('resize', () => this._applyResolution());

        // ===== 게임 상태 =====
        this.state = STATE.MENU;
        this.gameTime = 0;          // 게임 경과 시간 (초)
        this._lastTime = 0;        // 이전 프레임 타임스탬프

        // ===== 코어 시스템 =====
        this.input = new Input(canvas);
        this.camera = new Camera(CANVAS_WIDTH, CANVAS_HEIGHT);

        // ===== 플레이어 =====
        this.player = new Player(0, 0);

        // ===== 오브젝트 풀 =====
        this.enemies = new ObjectPool(() => new Enemy(), POOL_SIZES.ENEMIES);
        this.projectiles = new ObjectPool(() => new Projectile(), POOL_SIZES.PROJECTILES);
        this.gems = new ObjectPool(() => new Gem(), POOL_SIZES.GEMS);
        this.damageTexts = new ObjectPool(() => new DamageText(), POOL_SIZES.DAMAGE_TEXTS);
        this.chests = new ObjectPool(() => new Chest(), POOL_SIZES.CHESTS);

        // ===== 게임 시스템 =====
        this.enemySpawner = new EnemySpawner();
        this.expSystem = new ExpSystem();
        this.collisionSystem = new CollisionSystem();
        this.evolutionSystem = new EvolutionSystem();
        this.upgradeSystem = new UpgradeSystem();

        // ===== 골드 =====
        this.totalGold = Storage.load('gold', 0);  // 누적 보유 골드
        this.goldEarned = 0;                        // 현재 런 획득 골드

        // ===== UI =====
        this.hud = new HUD();
        this.levelUpUI = new LevelUpUI();
        this.evolutionUI = new EvolutionUI();
        this.chestOpeningUI = new ChestOpeningUI();
        this._pendingEvolutions = [];   // 상자 연출 중 보관할 진화 목록

        // 골드 획득 연출 (코인 → HUD 빨려들기)
        this.goldFx = new GoldFx();
        this.goldFx.onArrive = () => {
            this.hud.popGold();
            this.sound.play('coin');
        };
        this.menuUI = new MenuUI();
        this.charSelectUI = new CharSelectUI();
        this.gameOverUI = new GameOverUI();
        this.victoryUI = new VictoryUI();
        this.pauseUI = new PauseUI();
        this.upgradeShopUI = new UpgradeShopUI();

        // ===== 레벨업 선택지 =====
        this._currentChoices = [];

        // ===== VFX =====
        this.particles = new ParticlePool();
        this.screenFx = new ScreenEffects();
        this.stageDecor = new StageDecor();   // 맵 소품(장식) 스캐터
        this.ritualSite = new RitualSite();   // 소환 제단(펜타그램) — 항상 1개

        // ===== 사운드 =====
        this.sound = new SoundManager();

        // ===== 디버그 모드 =====
        this.debug = new DebugMode();

        // 게임 루프를 미리 바인딩 (매 프레임 새 함수 생성 방지)
        this._gameLoop = this._gameLoop.bind(this);

        // 메뉴 BGM 즉시 예약 (AudioContext가 suspended면 큐에 쌓임)
        this.sound.playBGM('menu');

        // AudioContext resume (브라우저 정책: 첫 인터랙션 시 자동 resume)
        this._setupAudioResume();

        // 창이 완전히 가려지면(다른 창 최대화 등) 사운드도 같이 일시정지
        this._setupVisibilityPause();

        // 음소거 버튼 (우측 하단, 항상 표시)
        this._muteBtn = { cx: CANVAS_WIDTH - 22, cy: CANVAS_HEIGHT - 22, r: 14 };
        this._setupMuteButton();
    }

    /**
     * 캔버스 해상도를 현재 디스플레이 배율(devicePixelRatio)에 맞춘다.
     * - 논리 크기(800×600)는 유지하고 백킹 해상도만 배율만큼 키움 → 선명
     * - 브라우저 줌/모니터 변경으로 배율이 바뀔 때마다 호출돼 유동적으로 재적용
     */
    _applyResolution() {
        const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 3));  // 성능 위해 3배까지만

        // 창에 맞춰 비율(4:3) 유지하며 최대 크기로 — 어떤 화면/배율이든 꽉 차게(레터박스)
        const scale = Math.min(window.innerWidth / CANVAS_WIDTH, window.innerHeight / CANVAS_HEIGHT);
        const cssW = Math.max(1, Math.round(CANVAS_WIDTH * scale));
        const cssH = Math.max(1, Math.round(CANVAS_HEIGHT * scale));

        // 변화 없으면 스킵 (불필요한 캔버스 초기화 방지)
        if (dpr === this._dpr && cssW === this._cssW && cssH === this._cssH) return;
        this._dpr = dpr;
        this._cssW = cssW;
        this._cssH = cssH;

        // 백킹 해상도 = 표시크기 × DPR (선명). 표시크기 = 창에 맞춘 CSS 크기
        this.canvas.width = Math.round(cssW * dpr);
        this.canvas.height = Math.round(cssH * dpr);
        this.canvas.style.width = cssW + 'px';
        this.canvas.style.height = cssH + 'px';
        // 논리 800×600 좌표를 백킹 전체로 매핑 (canvas.width 설정 시 transform이 초기화되므로 재적용)
        this.ctx.setTransform(this.canvas.width / CANVAS_WIDTH, 0, 0, this.canvas.height / CANVAS_HEIGHT, 0, 0);
    }

    /**
     * 음소거 버튼 클릭 감지 리스너 등록
     * 버튼 영역 안을 클릭하면 toggleMute() 호출
     */
    _setupMuteButton() {
        this.canvas.addEventListener('click', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            // 캔버스 CSS 크기와 실제 픽셀 크기 차이 보정
            const scaleX = this.width / rect.width;
            const scaleY = this.height / rect.height;
            const mx = (e.clientX - rect.left) * scaleX;
            const my = (e.clientY - rect.top) * scaleY;

            const { cx, cy, r } = this._muteBtn;
            const dist = Math.hypot(mx - cx, my - cy);
            if (dist <= r) {
                this.sound.toggleMute();
            }
        });
    }

    /**
     * 음소거 버튼을 우측 하단에 렌더링한다
     * - 🔊 모양 (스피커 + 음파): 소리 켜짐
     * - 🔇 모양 (스피커 + X): 음소거
     */
    _renderMuteButton() {
        const { cx, cy, r } = this._muteBtn;
        const ctx = this.ctx;
        const isMuted = this.sound._muted;

        ctx.save();

        // 배경 원
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // 아이콘 색상 (음소거 시 연한 빨간색)
        const col = isMuted ? '#ff8a80' : 'rgba(255, 255, 255, 0.55)';
        ctx.fillStyle = col;
        ctx.strokeStyle = col;

        // 스피커 본체 (왼쪽 사각형 + 오른쪽 확성기 뿔)
        const s = r * 0.55;  // 아이콘 스케일
        ctx.beginPath();
        ctx.moveTo(cx - s,        cy - s * 0.45);  // 사각형 좌상
        ctx.lineTo(cx - s * 0.3,  cy - s * 0.45);  // 사각형 우상
        ctx.lineTo(cx + s * 0.25, cy - s * 0.95);  // 뿔 위 끝
        ctx.lineTo(cx + s * 0.25, cy + s * 0.95);  // 뿔 아래 끝
        ctx.lineTo(cx - s * 0.3,  cy + s * 0.45);  // 사각형 우하
        ctx.lineTo(cx - s,        cy + s * 0.45);  // 사각형 좌하
        ctx.closePath();
        ctx.fill();

        if (isMuted) {
            // X 표시
            const ox = cx + s * 0.55;
            const d  = s * 0.38;
            ctx.lineWidth = r * 0.17;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(ox - d, cy - d);
            ctx.lineTo(ox + d, cy + d);
            ctx.moveTo(ox + d, cy - d);
            ctx.lineTo(ox - d, cy + d);
            ctx.stroke();
        } else {
            // 음파 (호 2개)
            const waveOriginX = cx + s * 0.1;
            ctx.lineWidth = r * 0.13;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(waveOriginX, cy, s * 0.48, -Math.PI / 4, Math.PI / 4);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(waveOriginX, cy, s * 0.8, -Math.PI / 3.5, Math.PI / 3.5);
            ctx.stroke();
        }

        ctx.restore();
    }

    /**
     * AudioContext resume을 위한 이벤트 리스너 등록
     * 브라우저 정책: 유저가 클릭/키 입력 전에는 소리 재생 불가
     */
    _setupAudioResume() {
        // 첫 인터랙션(클릭/키/마우스 이동 중 하나) 시 AudioContext resume
        // → 이미 예약된 메뉴 BGM이 자동 시작
        const resume = async () => {
            await this.sound.resume();
            this.canvas.removeEventListener('click', resume);
            document.removeEventListener('keydown', resume);
            document.removeEventListener('mousemove', resume);
        };
        this.canvas.addEventListener('click', resume);
        document.addEventListener('keydown', resume);
        document.addEventListener('mousemove', resume);
    }

    /**
     * 창 가려짐(occlusion) 대응 — 사운드 일시정지
     * - 다른 창을 최대화하면 브라우저가 페이지를 '숨김(hidden)'으로 판정한다
     * - 그때 requestAnimationFrame이 멈춰서 화면/게임로직은 자동으로 정지되지만,
     *   사운드(AudioContext)는 독립적으로 계속 재생되는 게 문제였다
     * - 그래서 숨김 상태가 되면 사운드도 suspend, 복귀하면 resume 해서 맞춰준다
     * - 게임 상태(STATE)는 건드리지 않는다 → 복귀 시 멈췄던 장면에서 그대로 이어서 진행
     *   (dt는 _gameLoop에서 0.1초로 제한되어 있어 복귀 순간 순간이동이 없음)
     */
    _setupVisibilityPause() {
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                // 숨김 → 사운드 정지 (화면은 rAF가 알아서 멈춤)
                this.sound.suspend();
            } else {
                // 복귀 → 사운드 재개
                this.sound.resume();
            }
        });
    }

    /**
     * 게임 루프를 시작한다
     */
    start() {
        this._lastTime = performance.now();
        requestAnimationFrame(this._gameLoop);
    }

    /**
     * 게임 루프 (매 프레임 자동 호출)
     * - 시간 계산 → 업데이트 → 렌더 → 다음 프레임 예약
     * @param {number} currentTime - 현재 시간 (밀리초)
     */
    _gameLoop(currentTime) {
        try {
            // 델타타임 계산 (초 단위)
            const dt = Math.min((currentTime - this._lastTime) / 1000, 0.1);
            this._lastTime = currentTime;

            // 디버그 모드 업데이트 (배속 전 원본 dt 사용)
            this.debug.update(this.input, this, dt);

            // 배속 적용된 dt로 게임 업데이트
            const scaledDt = this.debug.getScaledDt(dt);

            // 업데이트 → 렌더 → 입력 초기화
            this._update(scaledDt);
            this._render();
            this.input.update(); // 프레임 끝에 입력 상태 리셋
        } catch (error) {
            // 치명적 에러 발생 시 로그만 남기고 루프는 계속 진행
            ErrorGuard.logError('GameLoop', error);
        }

        // 다음 프레임 예약 (try 밖 — 루프는 절대 죽지 않음)
        requestAnimationFrame(this._gameLoop);
    }

    /**
     * 게임 상태별 업데이트
     * @param {number} dt - 델타타임 (초)
     */
    _update(dt) {
        const shift = this.input.isKeyDown('ShiftLeft') || this.input.isKeyDown('ShiftRight');

        // 전역: Shift+M 음소거 (메인 메뉴 포함 어디서나, 디버그 모드에서도)
        if (shift && this.input.isKeyPressed('KeyM')) {
            this.sound.toggleMute();
        }
        // 전역: Shift+X 처음 화면(메인 메뉴)으로
        if (shift && this.input.isKeyPressed('KeyX') && this.state !== STATE.MENU) {
            this._quitToMenu();
        }

        switch (this.state) {
            case STATE.MENU:
                this._updateMenu(dt);
                break;
            case STATE.CHARSELECT:
                this._updateCharSelect();
                break;
            case STATE.SHOP:
                this._updateShop(dt);
                break;
            case STATE.PLAY:
                this._updatePlay(dt);
                break;
            case STATE.LEVELUP:
                this._updateLevelUp(dt);
                break;
            case STATE.CHEST_OPENING:
                this._updateChestOpening(dt);
                break;
            case STATE.EVOLUTION:
                this._updateEvolution();
                break;
            case STATE.PAUSE:
                this._updatePause(dt);
                break;
            case STATE.GAMEOVER:
                this._updateGameOver(dt);
                break;
            case STATE.VICTORY:
                this._updateVictory(dt);
                break;
        }
    }

    /**
     * 화면 렌더링
     */
    _render() {
        // 캔버스 전체 지우기
        this.ctx.clearRect(0, 0, this.width, this.height);

        switch (this.state) {
            case STATE.MENU:
                this.menuUI.render(this.ctx, this.width, this.height, this.totalGold);
                break;

            case STATE.CHARSELECT:
                this.charSelectUI.render(this.ctx, this.width, this.height);
                break;

            case STATE.SHOP:
                this.upgradeShopUI.render(this.ctx, this.width, this.height);
                break;

            case STATE.PLAY:
            case STATE.PAUSE:
                this._renderGame();
                this.hud.render(this.ctx, this);
                this.goldFx.render(this.ctx);   // 골드 코인(HUD로 빨려듦)
                this.screenFx.render(this.ctx, this.width, this.height);
                this.debug.render(this.ctx, this);
                if (this.state === STATE.PAUSE) {
                    this._renderPauseOverlay();
                }
                break;

            case STATE.LEVELUP:
                this._renderGame();
                this.hud.render(this.ctx, this);
                this.screenFx.render(this.ctx, this.width, this.height);
                this.levelUpUI.render(this.ctx, this.width, this.height);
                break;

            case STATE.CHEST_OPENING:
                this._renderGame();
                this.hud.render(this.ctx, this);
                this.screenFx.render(this.ctx, this.width, this.height);
                this.chestOpeningUI.render(this.ctx, this.width, this.height);
                break;

            case STATE.EVOLUTION:
                this._renderGame();
                this.hud.render(this.ctx, this);
                this.screenFx.render(this.ctx, this.width, this.height);
                this.evolutionUI.render(this.ctx, this.width, this.height);
                break;

            case STATE.GAMEOVER:
                this._renderGame();
                this.gameOverUI.render(this.ctx, this.width, this.height, {
                    gameTime: this.gameTime,
                    level: this.player.level,
                    killCount: this.player.killCount,
                    totalExp: this.player.totalExp,
                    goldEarned: this.goldEarned,
                });
                break;

            case STATE.VICTORY:
                this._renderGame();
                this.victoryUI.render(this.ctx, this.width, this.height, {
                    gameTime: this.gameTime,
                    level: this.player.level,
                    killCount: this.player.killCount,
                    totalExp: this.player.totalExp,
                    goldEarned: this.goldEarned,
                });
                break;
        }

        // 음소거 버튼은 모든 상태에서 항상 렌더 (맨 마지막 → 항상 최상단 표시)
        this._renderMuteButton();
    }

    // ===== 상태별 업데이트 메서드 =====

    _updateMenu(dt) {
        this.menuUI.update(dt);

        if (this.input.isKeyPressed('Enter') || this.input.isKeyPressed('Space')) {
            this.sound.play('ui_click');
            this.charSelectUI.selectedIndex = 0; // 선택 초기화
            this.state = STATE.CHARSELECT;
        }

        // S키 → 상점
        if (this.input.isKeyPressed('KeyS')) {
            this.sound.play('ui_click');
            this.upgradeShopUI.selectedIndex = 0;
            this.upgradeShopUI.refresh(this.upgradeSystem.getAll(), this.totalGold);
            this.state = STATE.SHOP;
        }
    }

    _updateShop(dt) {
        const result = this.upgradeShopUI.update(this.input, dt);

        if (result.action === 'close') {
            this.state = STATE.MENU;
        } else if (result.action === 'purchase') {
            const { success, remainingGold } = this.upgradeSystem.purchase(result.upgradeId, this.totalGold);
            if (success) {
                this.totalGold = remainingGold;
                Storage.save('gold', this.totalGold);
                // UI 새로고침
                this.upgradeShopUI.refresh(this.upgradeSystem.getAll(), this.totalGold);
            }
        }
    }

    _updateCharSelect() {
        const prevIndex = this.charSelectUI.selectedIndex;
        const characterId = this.charSelectUI.update(this.input);

        // 선택 포커스가 바뀌면 클릭 소리 재생
        if (this.charSelectUI.selectedIndex !== prevIndex) {
            this.sound.play('ui_click');
        }

        if (characterId) {
            this._startGame(characterId);
        }
    }

    _updatePlay(dt) {
        // 일시정지 체크
        if (this.input.isKeyPressed('Escape')) {
            this.state = STATE.PAUSE;
            return;
        }

        // Hit Freeze: 프리즈 중이면 타이머만 감소하고 업데이트 스킵
        this.screenFx.update(dt);
        this.goldFx.update(dt);   // 골드 코인 비행(프리즈 중에도 진행)
        if (this.screenFx.isFrozen) return;

        // 게임 시간 증가
        this.gameTime += dt;

        // 자동 승리 제거 — 드라큘라를 처치해야 승리
        // (EnemySpawner가 GAME_DURATION 시점에 드라큘라를 스폰한다)

        // 카메라 업데이트
        this.camera.update(dt);
        this.camera.follow(this.player);

        // 플레이어 업데이트 (이동)
        this.player.update(dt, this.input);

        // 무기 업데이트 (자동 공격)
        this.player.updateWeapons(
            dt,
            this.enemies.getActive(),
            this.projectiles,
            this    // Game 참조 (Garlic 등 범위무기 킬 처리용)
        );

        // 적 스폰
        this.enemySpawner.update(dt, this.player, this.enemies, this.gameTime, this);

        // 적 업데이트 (이동) — 1마리 에러 시 해당 적만 비활성화
        ErrorGuard.safeLoopUpdate(this.enemies.getActive(), (enemy) => {
            enemy.update(dt, this.player.x, this.player.y);
        });

        // 투사체 업데이트 (이동)
        ErrorGuard.safeLoopUpdate(this.projectiles.getActive(), (proj) => {
            proj.update(dt);
        });

        // 보석 업데이트 (자석 효과)
        ErrorGuard.safeLoopUpdate(this.gems.getActive(), (gem) => {
            gem.update(dt, this.player.x, this.player.y, this.player.currentPickupRange);
        });

        // 데미지 텍스트 업데이트
        ErrorGuard.safeLoopUpdate(this.damageTexts.getActive(), (text) => {
            text.update(dt);
        });

        // 상자 업데이트
        ErrorGuard.safeLoopUpdate(this.chests.getActive(), (chest) => {
            chest.update(dt);
        });

        // 소환 제단(펜타그램) 업데이트 — 채널링/발동/증발/재생성
        this.ritualSite.update(dt, this);

        // 충돌 판정 (내부에서 비활성 투사체/보석 정리도 수행)
        this.collisionSystem.update(this);

        // 파티클 업데이트
        this.particles.update(dt);

        // 비활성 오브젝트 정리 (수명 만료 보석 포함)
        this.gems.releaseWhere(g => !g.active);
        this.damageTexts.releaseWhere(t => !t.active);
        this.enemies.releaseWhere(e => !e.active);
        this.chests.releaseWhere(c => !c.active);
    }

    _updateLevelUp() {
        const selectedIndex = this.levelUpUI.update(
            this.input,
            this.width,
            this.height
        );

        if (selectedIndex >= 0 && selectedIndex < this._currentChoices.length) {
            this.sound.play('ui_click');

            // 선택 적용
            this.expSystem.applyChoice(this.player, this._currentChoices[selectedIndex]);

            // 다음 레벨 필요 경험치 설정
            this.player.expToNext = this.expSystem.getExpToNext(this.player.level);

            // 게임 재개
            this.state = STATE.PLAY;
        }
    }

    _updateEvolution() {
        const selectedIndex = this.evolutionUI.update(
            this.input,
            this.width,
            this.height
        );

        if (selectedIndex >= 0) {
            if (this.evolutionUI.isFallback) {
                this.sound.play('ui_click');
                // 폴백 보상 적용
                this.evolutionSystem.applyFallbackReward(this.player);
            } else {
                this.sound.play('evolve');
                this.particles.emit(this.player.x, this.player.y, 'EVOLUTION_FLASH');
                this.screenFx.flash('#ffd700', 0.2);
                // 진화 실행
                const evo = this.evolutionUI.evolutions[selectedIndex];
                if (evo) {
                    this.evolutionSystem.evolveWeapon(this.player, evo.id);
                }
            }
            this.state = STATE.PLAY;
        }
    }

    _updatePause() {
        if (this.input.isKeyPressed('Escape')) {
            this.state = STATE.PLAY;
        }
        // 처음 화면으로 (Shift+X는 전역에서도 처리되지만, 일시정지 안내 버튼과 연동)
    }

    /**
     * 현재 런을 종료하고 처음 화면(메인 메뉴)으로 돌아간다 (Shift+X / 일시정지 메뉴)
     */
    _quitToMenu() {
        this.sound.play('ui_click');
        this._saveGold();
        this.sound.playBGM('menu');
        this.state = STATE.MENU;
    }

    _updateGameOver(dt) {
        this.gameOverUI.update(dt);

        if (this.input.isKeyPressed('Enter') || this.input.isKeyPressed('Space')) {
            this.sound.play('ui_click');
            this._saveGold();
            this.sound.playBGM('menu');   // 메뉴 복귀 시 메뉴 BGM
            this.state = STATE.MENU;
        }
    }

    _updateVictory(dt) {
        this.victoryUI.update(dt);

        if (this.input.isKeyPressed('Enter') || this.input.isKeyPressed('Space')) {
            this.sound.play('ui_click');
            this._saveGold();
            this.sound.playBGM('menu');   // 메뉴 복귀 시 메뉴 BGM
            this.state = STATE.MENU;
        }
    }

    /**
     * 런에서 획득한 골드를 누적 저장한다
     */
    _saveGold() {
        if (this.goldEarned > 0) {
            this.totalGold += this.goldEarned;
            Storage.save('gold', this.totalGold);
            this.goldEarned = 0;
        }
    }

    // ===== 게임 월드 렌더링 =====

    _renderGame() {
        // 배경 격자
        this._renderBackground();

        // 맵 소품(장식) — 배경 위, 엔티티 아래
        this.stageDecor.render(this.ctx, this.camera, this.width, this.height);

        // 소환 제단(펜타그램) — 바닥 룬 (장식 위, 엔티티 아래) + 화면밖 방향표시
        this.ritualSite.render(this.ctx, this.camera, this.width, this.height);

        // 무기 이펙트 렌더 (갈릭 범위, 채찍 호 등)
        ErrorGuard.safeLoopRender(this.player.weapons, (weapon) => {
            if (weapon.render) {
                weapon.render(this.ctx, this.camera, this.player.x, this.player.y);
            }
        });

        // 상자
        ErrorGuard.safeLoopRender(this.chests.getActive(), (chest) => {
            chest.render(this.ctx, this.camera);
        });

        // 보석
        ErrorGuard.safeLoopRender(this.gems.getActive(), (gem) => {
            gem.render(this.ctx, this.camera);
        });

        // 적
        ErrorGuard.safeLoopRender(this.enemies.getActive(), (enemy) => {
            enemy.render(this.ctx, this.camera);
        });

        // 플레이어
        this.player.render(this.ctx, this.camera);

        // 투사체
        ErrorGuard.safeLoopRender(this.projectiles.getActive(), (proj) => {
            proj.render(this.ctx, this.camera);
        });

        // 데미지 텍스트
        ErrorGuard.safeLoopRender(this.damageTexts.getActive(), (text) => {
            text.render(this.ctx, this.camera);
        });

        // 파티클
        this.particles.render(this.ctx, this.camera);

        // 분위기 오버레이 (비네트 + 안개 + 컬러 그레이드) — 월드 위, HUD 아래
        this._renderAtmosphere();
    }

    /**
     * 분위기 오버레이를 그린다 (화면 고정, 카메라 무관)
     * - 비네트: 가장자리를 어둡게 → 중앙 집중 + 바닥 반복감 완화
     * - 옅은 안개: 느리게 흐르는 미스트
     * - 컬러 그레이드: 전체에 옅은 보라빛 → 고딕 무드
     */
    _renderAtmosphere() {
        const ctx = this.ctx;
        const w = this.width;
        const h = this.height;
        const atm = GAME.ATMOSPHERE;

        // 1) 비네트 (중앙 투명 → 가장자리 어둡게)
        const cx = w / 2;
        const cy = h / 2;
        const inner = Math.min(w, h) * atm.VIGNETTE_INNER;
        const outer = Math.max(w, h) * atm.VIGNETTE_OUTER;
        const vg = ctx.createRadialGradient(cx, cy, inner, cx, cy, outer);
        vg.addColorStop(0, `rgba(${atm.VIGNETTE_RGB}, 0)`);
        vg.addColorStop(1, `rgba(${atm.VIGNETTE_RGB}, ${atm.VIGNETTE_STRENGTH})`);
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, w, h);

        // 2) 안개 (texture=구름 텍스처 기본 / haze=단순 색 그라데이션)
        if (atm.FOG_MODE === 'haze') {
            this._renderFogHaze(atm, w, h);
        } else {
            this._renderFogTexture(atm, w, h);  // 기본: 월드고정 구름 텍스처(A)
        }

        // 3) 컬러 그레이드 (전체 옅은 보라빛 틴트)
        ctx.fillStyle = atm.TINT;
        ctx.fillRect(0, 0, w, h);
    }

    /**
     * 안개 - haze: 큰 원형 그라데이션이 천천히 움직이는 색 보정
     */
    _renderFogHaze(atm, w, h) {
        const ctx = this.ctx;
        const t = this.gameTime * atm.FOG_SPEED;
        const layers = atm.FOG_LAYERS || 2;
        for (let i = 0; i < layers; i++) {
            const fx = (Math.sin(t + i * 2.1) * 0.5 + 0.5) * w;
            const fy = (Math.cos(t * 0.7 + i * 3.3) * 0.5 + 0.5) * h;
            const fr = Math.max(w, h) * 0.55;
            const fg = ctx.createRadialGradient(fx, fy, 0, fx, fy, fr);
            fg.addColorStop(0, `rgba(${atm.FOG_RGB}, ${atm.FOG_ALPHA})`);
            fg.addColorStop(1, `rgba(${atm.FOG_RGB}, 0)`);
            ctx.fillStyle = fg;
            ctx.fillRect(0, 0, w, h);
        }
    }

    /**
     * 안개 - A(texture): 구름 질감 텍스처를 2겹으로 서로 다른 속도로 흘려보냄
     */
    _renderFogTexture(atm, w, h) {
        const ctx = this.ctx;

        // 지연 로딩
        if (this._fogTex === undefined) {
            this._fogTex = new Image();
            this._fogTexReady = false;
            this._fogTex.onload = () => { this._fogTexReady = true; };
            this._fogTex.onerror = () => { this._fogTex = null; };
            this._fogTex.src = atm.FOG_TEX_SRC;
        }
        if (!this._fogTex || !this._fogTexReady) {
            this._renderFogHaze(atm, w, h);  // 로딩 전엔 haze 폴백
            return;
        }

        const img = this._fogTex;
        const size = atm.FOG_TEX_SIZE;
        const t = this.gameTime;
        const camX = this.camera.x;
        const camY = this.camera.y;

        ctx.save();
        // 2겹: 카메라(월드)에 붙어서 따라옴 + 자체 드리프트 + 알파 맥동(피어오름)
        const dirs = [
            { sx: 1, sy: 0.35, s: 1, ph: 0 },
            { sx: -0.7, sy: 0.5, s: 0.55, ph: Math.PI },
        ];
        for (const d of dirs) {
            const spd = atm.FOG_TEX_SCROLL * d.s;
            // 월드 고정(camX/Y) + 시간 드리프트 → 안개가 바닥에 붙어있되 천천히 흐름
            const worldX = camX + t * spd * d.sx;
            const worldY = camY + t * spd * d.sy;
            const ox = -(((worldX % size) + size) % size);
            const oy = -(((worldY % size) + size) % size);
            // 피어오르는 느낌: 레이어별 알파 맥동 (서로 반대 위상)
            ctx.globalAlpha = atm.FOG_TEX_ALPHA * (0.72 + 0.28 * Math.sin(t * 0.3 + d.ph));
            for (let x = ox; x < w; x += size) {
                for (let y = oy; y < h; y += size) {
                    ctx.drawImage(img, x, y, size, size);
                }
            }
        }
        ctx.restore();
    }

    /**
     * 배경을 그린다 (돌바닥 타일을 무한 반복)
     * - 바닥 이미지가 로딩되면 타일링, 아직이면/실패면 기존 격자로 폴백
     */
    _renderBackground() {
        const ctx = this.ctx;

        // 바닥 타일 이미지 지연 로딩 (최초 1회만 생성)
        if (this._floorTile === undefined) {
            this._floorTile = new Image();
            this._floorTileReady = false;
            this._floorTile.onload = () => { this._floorTileReady = true; };
            this._floorTile.onerror = () => { this._floorTile = null; };  // 실패 → 폴백
            this._floorTile.src = GAME.FLOOR_TILE_SRC;
        }

        // 이미지가 준비됐으면 타일링
        if (this._floorTile && this._floorTileReady) {
            const tile = GAME.FLOOR_TILE_SIZE;
            const w = this.width;
            const h = this.height;

            // 카메라 위치에 따라 타일 오프셋 (음수 안전 모듈러)
            const offsetX = -(((this.camera.x % tile) + tile) % tile);
            const offsetY = -(((this.camera.y % tile) + tile) % tile);

            for (let x = offsetX; x < w; x += tile) {
                for (let y = offsetY; y < h; y += tile) {
                    ctx.drawImage(this._floorTile, x, y, tile, tile);
                }
            }
            return;
        }

        // ===== 폴백: 기존 격자 배경 =====
        this._renderBackgroundGrid();
    }

    /**
     * 폴백용 격자 배경 (바닥 타일 로딩 전/실패 시)
     */
    _renderBackgroundGrid() {
        const gridSize = GAME.BACKGROUND_GRID_SIZE;
        const ctx = this.ctx;

        ctx.fillStyle = GAME.BACKGROUND_COLOR;
        ctx.fillRect(0, 0, this.width, this.height);

        ctx.strokeStyle = GAME.BACKGROUND_LINE_COLOR;
        ctx.lineWidth = 1;

        const offsetX = -(this.camera.x % gridSize);
        const offsetY = -(this.camera.y % gridSize);

        for (let x = offsetX; x < this.width; x += gridSize) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, this.height);
            ctx.stroke();
        }
        for (let y = offsetY; y < this.height; y += gridSize) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(this.width, y);
            ctx.stroke();
        }
    }

    /**
     * 일시정지 오버레이 (PauseUI에 위임)
     */
    _renderPauseOverlay() {
        this.pauseUI.render(this.ctx, this.width, this.height, this.player, this.upgradeSystem);
    }

    // ===== 게임 이벤트 =====

    /**
     * 새 게임을 시작한다
     */
    _startGame(characterId) {
        // 플레이어 초기화
        this.player.reset(0, 0);

        // 캐릭터 보너스 적용
        this.player.applyCharacter(characterId);

        // 영구 업그레이드 보너스 적용 (캐릭터 보너스 이후)
        this.upgradeSystem.applyToPlayer(this.player);

        // 런 골드 초기화
        this.goldEarned = 0;

        // 캐릭터의 시작 무기 지급
        const startWeaponId = CHARACTERS[characterId].START_WEAPON;
        const WeaponClass = this.expSystem._weaponClasses[startWeaponId];
        const startWeapon = new WeaponClass();
        this.player.addWeapon(startWeapon);

        // 초기 경험치 설정
        this.player.expToNext = this.expSystem.getExpToNext(1);

        // 오브젝트 풀 초기화
        this.enemies.releaseAll();
        this.projectiles.releaseAll();
        this.gems.releaseAll();
        this.damageTexts.releaseAll();
        this.chests.releaseAll();

        // 소환 제단 재배치 (새 플레이어 위치 기준으로 다시 생성)
        this.ritualSite.reset();

        // 시스템 초기화
        this.enemySpawner.reset();
        this.gameTime = 0;

        // 게임 시작! 게임 BGM으로 전환
        this.sound.playBGM('game');
        this.state = STATE.PLAY;
    }

    /**
     * 레벨업 시 호출된다 (CollisionSystem에서 호출)
     */
    onLevelUp() {
        this.sound.play('levelup');
        this.particles.emit(this.player.x, this.player.y, 'LEVELUP_RING');
        this.screenFx.flash('#ffffff', 0.15);

        // 선택지 생성
        this._currentChoices = this.expSystem.generateChoices(this.player);

        // 선택지가 없으면 (모든 것이 최대 레벨) 레벨업 스킵
        if (this._currentChoices.length === 0) {
            this.player.expToNext = this.expSystem.getExpToNext(this.player.level);
            return;
        }

        // 레벨업 UI에 선택지 설정
        this.levelUpUI.setChoices(this._currentChoices);

        // 레벨업 상태로 전환 (게임 일시정지)
        this.state = STATE.LEVELUP;
    }

    /**
     * 적 처치 위치에서 HUD 골드로 코인을 날린다 (Enemy.onDeath에서 호출)
     * - 골드 자체는 즉시 적립됨(손실 없음), 코인은 '쌓이는 맛' 시각 연출
     * @param {number} worldX - 적 월드 X
     * @param {number} worldY - 적 월드 Y
     */
    spawnGoldCoin(worldX, worldY) {
        const s = this.camera.worldToScreen(worldX, worldY);
        const a = this.hud.getGoldAnchor(this.width);
        this.goldFx.spawn(s.x, s.y, a.x, a.y);
    }

    /**
     * 상자 수집 시 호출된다 (CollisionSystem에서 호출)
     * - 보상 목록을 보관해두고 → 상자 오픈 연출(CHEST_OPENING) 시작
     * - 연출이 끝나면 _updateChestOpening에서 EVOLUTION(보상 선택)으로 전환
     */
    onChestPickup() {
        this._pendingEvolutions = this.evolutionSystem.getEligibleEvolutions(this.player);
        // 뚜껑 열리는 순간에 상자 사운드 재생(콜백)
        this.chestOpeningUI.start(() => this.sound.play('chest'));
        this.state = STATE.CHEST_OPENING;
    }

    /**
     * 상자 오픈 연출 업데이트 — 끝나면 보상 선택(EVOLUTION)으로 넘긴다
     * @param {number} dt - 델타타임(초)
     */
    _updateChestOpening(dt) {
        this.chestOpeningUI.update(dt, this.input);
        if (this.chestOpeningUI.isDone()) {
            this.chestOpeningUI.active = false;
            this.evolutionUI.setEvolutions(this._pendingEvolutions);
            this.state = STATE.EVOLUTION;
        }
    }

    /**
     * 드라큘라(최종 보스) 처치 시 호출된다 (Enemy.onDeath에서 호출)
     * - 화면 효과 + 승리 처리
     */
    onDraculaKilled() {
        this.sound.play('evolve');
        this.particles.emit(this.player.x, this.player.y, 'EVOLUTION_FLASH');
        this.screenFx.flash('#ffffff', 0.3);
        // 승리 스팅거 재생 → 자동으로 victory_loop 전환
        this.sound.playBGM('victory_stinger', false);
        this.state = STATE.VICTORY;
    }

    /**
     * 플레이어 사망 시 호출된다 (CollisionSystem에서 호출)
     */
    onPlayerDeath() {
        // 게임오버 스팅거 재생 → 자동으로 gameover_loop 전환
        this.sound.playBGM('gameover_stinger', false);
        this.state = STATE.GAMEOVER;
    }
}
