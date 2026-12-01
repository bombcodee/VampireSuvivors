/**
 * HUD (Heads-Up Display)
 * - 게임 플레이 중 화면에 항상 표시되는 정보
 * - 체력바, 경험치바, 레벨, 타이머, 킬 수, 보유 무기 등
 */
import { UI, SPAWNER, LIFESTEAL_VFX } from '../data/config.js';

export class HUD {
    constructor() {
        this._padding = 12;  // 화면 가장자리 여백
        this._goldPopAt = -1;  // 골드 톡 튐 시작 시각(performance.now), -1=없음
        this._goldCenter = null;  // 골드 텍스트 중앙 좌표(코인 도착점, 매 프레임 측정)
    }

    /** 골드 획득(코인 도착) 시 호출 — HUD 골드 숫자가 톡 튀게 */
    popGold() {
        this._goldPopAt = performance.now();
    }

    /**
     * 코인이 날아올 목표 좌표(골드 텍스트 중앙, 화면좌표)
     * - _drawGold에서 실제 그린 텍스트 폭으로 측정해 저장(한 프레임 전 값, 충분)
     * @param {number} canvasWidth
     * @returns {{x:number, y:number}}
     */
    getGoldAnchor(canvasWidth) {
        if (this._goldCenter) return this._goldCenter;
        return { x: canvasWidth - this._padding - 40, y: UI.EXP_BAR_HEIGHT + 42 - 5 };
    }

    /**
     * HUD를 화면에 그린다
     * @param {CanvasRenderingContext2D} ctx
     * @param {Object} game - Game 인스턴스
     */
    render(ctx, game) {
        const player = game.player;
        const canvasW = game.width;

        // 경험치 바 (화면 최상단, 전체 너비)
        this._drawExpBar(ctx, player, canvasW);

        // 체력 바 (좌상단)
        this._drawHpBar(ctx, player);

        // 레벨 표시 (체력 바 옆)
        this._drawLevel(ctx, player);

        // 타이머 (상단 중앙)
        this._drawTimer(ctx, game.gameTime, canvasW);

        // 킬 카운트 (우상단)
        this._drawKillCount(ctx, player, canvasW);

        // 골드 (우상단, 킬 아래)
        this._drawGold(ctx, game.goldEarned, canvasW);

        // 보유 무기 목록 (좌하단)
        this._drawWeaponList(ctx, player, game.height);

        // 드라큘라 경고/HP바 (GAME_DURATION 근처에서만 표시)
        this._drawDraculaWarning(ctx, game, canvasW);
    }

    /**
     * 경험치 바를 그린다 (화면 최상단)
     */
    _drawExpBar(ctx, player, canvasWidth) {
        const barHeight = UI.EXP_BAR_HEIGHT;
        const expRatio = player.expToNext > 0 ? player.exp / player.expToNext : 0;

        // 배경
        ctx.fillStyle = UI.EXP_BAR_BG;
        ctx.fillRect(0, 0, canvasWidth, barHeight);

        // 경험치 게이지
        ctx.fillStyle = UI.EXP_BAR_COLOR;
        ctx.fillRect(0, 0, canvasWidth * expRatio, barHeight);
    }

    /**
     * 체력 바를 그린다 (좌상단)
     */
    _drawHpBar(ctx, player) {
        const x = this._padding;
        const y = UI.EXP_BAR_HEIGHT + this._padding;
        const width = UI.HP_BAR_WIDTH;
        const height = UI.HP_BAR_HEIGHT;
        const hpRatio = player.hp / player.maxHp;

        // 배경
        ctx.fillStyle = UI.HP_BAR_BG;
        ctx.fillRect(x, y, width, height);

        // 체력 색상 (체력에 따라 변화)
        if (hpRatio > 0.5) {
            ctx.fillStyle = '#66bb6a'; // 초록
        } else if (hpRatio > 0.25) {
            ctx.fillStyle = '#ffa726'; // 주황
        } else {
            ctx.fillStyle = UI.HP_BAR_COLOR; // 빨강
        }

        ctx.fillRect(x, y, width * Math.max(0, hpRatio), height);

        // C: 회복 구간 하이라이트 (밝은 초록색으로 회복된 만큼 표시)
        if (player.healHighlightTimer > 0 && player.healHighlight > 0) {
            const highlightAlpha = player.healHighlightTimer / LIFESTEAL_VFX.HEAL_HIGHLIGHT_DURATION;
            const healWidth = width * player.healHighlight;
            const healStart = width * Math.max(0, hpRatio) - healWidth;
            ctx.fillStyle = LIFESTEAL_VFX.HEAL_HIGHLIGHT_COLOR;
            ctx.globalAlpha = highlightAlpha * 0.7;
            ctx.fillRect(x + Math.max(0, healStart), y, healWidth, height);
            ctx.globalAlpha = 1.0;
        }

        // B: HP바 플래시 (흡혈 시 테두리 초록 발광)
        if (player.healFlashTimer > 0) {
            const flashAlpha = player.healFlashTimer / LIFESTEAL_VFX.HP_FLASH_DURATION;
            ctx.strokeStyle = LIFESTEAL_VFX.HP_FLASH_COLOR;
            ctx.lineWidth = 2;
            ctx.globalAlpha = flashAlpha;
            ctx.shadowColor = LIFESTEAL_VFX.HP_FLASH_COLOR;
            ctx.shadowBlur = 6 * flashAlpha;
            ctx.strokeRect(x, y, width, height);
            ctx.shadowBlur = 0;
            ctx.globalAlpha = 1.0;
        }

        // 테두리 (기본)
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, width, height);

        // HP 숫자
        ctx.fillStyle = UI.FONT_COLOR;
        ctx.font = `bold 11px ${UI.FONT_FAMILY}`;
        ctx.textAlign = 'center';
        ctx.fillText(
            `${Math.ceil(player.hp)} / ${player.maxHp}`,
            x + width / 2,
            y + height - 3
        );
    }

    /**
     * 레벨 표시
     */
    _drawLevel(ctx, player) {
        const x = this._padding + UI.HP_BAR_WIDTH + 10;
        const y = UI.EXP_BAR_HEIGHT + this._padding + UI.HP_BAR_HEIGHT - 2;

        ctx.fillStyle = '#69f0ae';
        ctx.font = `bold 14px ${UI.FONT_FAMILY}`;
        ctx.textAlign = 'left';
        ctx.fillText(`Lv.${player.level}`, x, y);
    }

    /**
     * 게임 타이머를 그린다 (상단 중앙)
     */
    _drawTimer(ctx, gameTime, canvasWidth) {
        const minutes = Math.floor(gameTime / 60);
        const seconds = Math.floor(gameTime % 60);
        const timeStr = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

        ctx.fillStyle = UI.FONT_COLOR;
        ctx.font = `bold 18px ${UI.FONT_FAMILY}`;
        ctx.textAlign = 'center';
        ctx.fillText(timeStr, canvasWidth / 2, UI.EXP_BAR_HEIGHT + 24);
    }

    /**
     * 킬 카운트를 그린다 (우상단)
     */
    _drawKillCount(ctx, player, canvasWidth) {
        const x = canvasWidth - this._padding;
        const y = UI.EXP_BAR_HEIGHT + 24;

        ctx.fillStyle = UI.FONT_COLOR;
        ctx.font = `14px ${UI.FONT_FAMILY}`;
        ctx.textAlign = 'right';
        ctx.fillText(`Kills: ${player.killCount}`, x, y);
    }

    /**
     * 골드를 그린다 (우상단, 킬 수 아래)
     */
    _drawGold(ctx, goldEarned, canvasWidth) {
        const rightX = canvasWidth - this._padding;
        const y = UI.EXP_BAR_HEIGHT + 42;
        const text = `Gold: ${goldEarned}`;

        // 폭 측정 → 숫자(금액) 중앙을 코인 도착점으로 (전체 문자열 중앙은 콜론 근처라 왼쪽으로 치우쳐 보임)
        ctx.font = `14px ${UI.FONT_FAMILY}`;
        ctx.textAlign = 'right';
        const numW = ctx.measureText(String(goldEarned)).width;  // 우측정렬이라 숫자는 rightX에 붙음
        this._goldCenter = { x: rightX - numW / 2, y: y - 5 };

        // 코인 도착 시 톡 튐(220ms 동안 커졌다 밝아짐)
        const pop = this._goldPopAt < 0
            ? 0
            : Math.max(0, 1 - (performance.now() - this._goldPopAt) / 220);
        const scale = 1 + 0.35 * pop;

        ctx.save();
        ctx.translate(rightX, y);
        ctx.scale(scale, scale);
        ctx.fillStyle = pop > 0 ? '#fff3b0' : '#ffd54f';
        ctx.font = `14px ${UI.FONT_FAMILY}`;
        ctx.textAlign = 'right';
        ctx.fillText(text, 0, 0);
        ctx.restore();
    }

    /**
     * 보유 무기 목록을 그린다 (좌하단)
     */
    _drawWeaponList(ctx, player, canvasHeight) {
        const x = this._padding;
        let y = canvasHeight - this._padding;

        ctx.font = `12px ${UI.FONT_FAMILY}`;
        ctx.textAlign = 'left';

        // 무기 목록을 아래에서 위로 표시
        for (let i = player.weapons.length - 1; i >= 0; i--) {
            const weapon = player.weapons[i];
            if (weapon.isEvolved) {
                // 진화 무기는 금색 ★ 표시
                ctx.fillStyle = '#ffd700';
                ctx.fillText(`★ ${weapon.name}`, x, y);
            } else {
                ctx.fillStyle = '#90a4ae';
                ctx.fillText(`${weapon.name} Lv.${weapon.level}`, x, y);
            }
            y -= 18;
        }
    }

    /**
     * 드라큘라 경고 텍스트 또는 HP바를 표시한다
     * - 29:30 ~ 30:00: 경고 텍스트 깜빡임
     * - 30:00 이후 (드라큘라 생존 중): "DEFEAT DRACULA" + HP바
     */
    _drawDraculaWarning(ctx, game, canvasW) {
        const gameTime = game.gameTime;
        const spawner = game.enemySpawner;

        // 경고 텍스트 (29:30 ~ 드라큘라 스폰 전)
        if (gameTime >= SPAWNER.DRACULA_WARNING_TIME && !spawner._draculaSpawned) {
            // 깜빡임 효과 (0.5초 주기)
            const blink = Math.sin(performance.now() / 250) > 0;
            if (blink) {
                ctx.save();
                ctx.fillStyle = '#ff1744';
                ctx.font = `bold 20px ${UI.FONT_FAMILY}`;
                ctx.textAlign = 'center';
                ctx.fillText('DRACULA IS COMING...', canvasW / 2, 100);
                ctx.restore();
            }
            return;
        }

        // 드라큘라 스폰 후: 활성 드라큘라 찾기
        if (!spawner._draculaSpawned) return;

        // 활성 적 중에서 드라큘라 찾기
        const enemies = game.enemies.getActive();
        let dracula = null;
        for (const enemy of enemies) {
            if (enemy.active && enemy.type === 'DRACULA') {
                dracula = enemy;
                break;
            }
        }

        if (!dracula) return; // 이미 처치되었으면 표시 안 함

        // "DEFEAT DRACULA" 텍스트
        ctx.save();
        ctx.fillStyle = '#e1bee7';
        ctx.font = `bold 18px ${UI.FONT_FAMILY}`;
        ctx.textAlign = 'center';
        ctx.fillText('DEFEAT DRACULA', canvasW / 2, 95);

        // HP바 (화면 상단 중앙)
        const barWidth = 300;
        const barHeight = 12;
        const barX = (canvasW - barWidth) / 2;
        const barY = 102;
        const hpRatio = dracula.hp / dracula.maxHp;

        // 배경
        ctx.fillStyle = '#424242';
        ctx.fillRect(barX, barY, barWidth, barHeight);

        // HP (보라색)
        ctx.fillStyle = '#9c27b0';
        ctx.fillRect(barX, barY, barWidth * hpRatio, barHeight);

        // 테두리
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.strokeRect(barX, barY, barWidth, barHeight);

        // HP 수치
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold 10px ${UI.FONT_FAMILY}`;
        ctx.fillText(
            `${Math.ceil(dracula.hp)} / ${dracula.maxHp}`,
            canvasW / 2,
            barY + barHeight - 1
        );

        ctx.restore();
    }
}
