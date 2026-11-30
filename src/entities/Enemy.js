/**
 * 적(Enemy) 클래스
 * - 플레이어를 향해 이동하고, 접촉 시 데미지를 준다
 * - 사망 시 경험치 보석을 드롭한다
 * - 오브젝트 풀에서 재사용된다
 */
import { normalize } from '../utils/MathUtils.js';
import { GOLD, HIT_GLOW, SPRITE } from '../data/config.js';
import { Sprite } from '../utils/Sprite.js';

export class Enemy {
    // 빨간 실루엣 캔버스 캐시 (드라큘라 오러용, 경로별 1개)
    static _redSilCache = new Map();

    constructor() {
        // ===== 위치/크기 =====
        this.x = 0;
        this.y = 0;
        this.radius = 12;

        // ===== 스탯 =====
        this.hp = 10;
        this.maxHp = 10;
        this.speed = 80;
        this.damage = 5;
        this.expValue = 1;

        // ===== 상태 =====
        this.active = false;        // 오브젝트 풀 활성 상태
        this.color = '#ef5350';
        this.type = 'BAT';          // 적 타입명

        // ===== 피격 이펙트 =====
        this.flashTimer = 0;        // 피격 시 흰색 깜빡
        this.knockbackX = 0;        // 넉백 속도 X
        this.knockbackY = 0;        // 넉백 속도 Y

        // ===== 적중 글로우 이펙트 =====
        this._glowTimer = 0;        // 글로우 남은 시간
        this._glowColor = '#ffffff'; // 글로우 색상 (무기에 따라 변경)
        this._lastHitColor = null;  // 마지막 피격 색상 (사망 파티클용)

        // ===== 스프라이트 렌더용 =====
        this.facingRight = true;    // 바라보는 방향 (좌우 반전용)
        this._animTime = 0;         // 애니메이션 시간 (들썩임용)
    }

    /**
     * 빨간 실루엣 캔버스를 만든다 (원본 알파 모양 → 빨강 채우기). 경로별 캐시.
     * - 드라큘라 "피어오르는 붉은 오러"용
     * @param {string} src - 이미지 경로(캐시 키)
     * @param {HTMLImageElement} img - 원본 이미지
     * @returns {HTMLCanvasElement|null}
     */
    static _redSilhouette(src, img) {
        let c = Enemy._redSilCache.get(src);
        if (c) return c;
        try {
            c = document.createElement('canvas');
            c.width = img.width;
            c.height = img.height;
            const g = c.getContext('2d');
            g.drawImage(img, 0, 0);
            g.globalCompositeOperation = 'source-in';   // 알파 모양만 남기고 빨강
            g.fillStyle = '#e82a30';
            g.fillRect(0, 0, c.width, c.height);
            Enemy._redSilCache.set(src, c);
            return c;
        } catch (e) {
            return null;
        }
    }

    /**
     * 적을 초기화한다 (오브젝트 풀에서 꺼낼 때 호출)
     * @param {number} x - 스폰 X 위치
     * @param {number} y - 스폰 Y 위치
     * @param {Object} stats - 적 스탯 객체 (config.js의 ENEMY.BAT 등)
     * @param {string} type - 적 타입명
     */
    init(x, y, stats, type) {
        this.x = x;
        this.y = y;
        this.hp = stats.HP;
        this.maxHp = stats.HP;
        this.speed = stats.SPEED;
        this.damage = stats.DAMAGE;
        this.radius = stats.RADIUS;
        this.color = stats.COLOR;
        this.expValue = stats.EXP_VALUE;
        this.type = type;
        this.active = true;
        this.flashTimer = 0;
        this.knockbackX = 0;
        this.knockbackY = 0;
        this._glowTimer = 0;
        this._glowColor = '#ffffff';
        this._lastHitColor = null;
    }

    /**
     * 매 프레임 적의 상태를 업데이트한다
     * @param {number} dt - 델타타임 (초)
     * @param {number} playerX - 플레이어 X 위치
     * @param {number} playerY - 플레이어 Y 위치
     */
    update(dt, playerX, playerY) {
        if (!this.active) return;

        // 넉백 처리
        const isKnockedBack = (this.knockbackX !== 0 || this.knockbackY !== 0);
        if (isKnockedBack) {
            this.x += this.knockbackX * dt;
            this.y += this.knockbackY * dt;
            // 프레임레이트 독립적인 넉백 감쇠
            const decay = Math.pow(0.005, dt); // dt초 후 남는 비율
            this.knockbackX *= decay;
            this.knockbackY *= decay;
            if (Math.abs(this.knockbackX) < 1) this.knockbackX = 0;
            if (Math.abs(this.knockbackY) < 1) this.knockbackY = 0;
        }

        // 넉백 중이 아닐 때만 플레이어를 향해 이동
        if (!isKnockedBack) {
            const dir = normalize(playerX - this.x, playerY - this.y);
            this.x += dir.x * this.speed * dt;
            this.y += dir.y * this.speed * dt;
        }

        // 바라보는 방향 (플레이어 쪽) + 애니 시간
        this.facingRight = playerX >= this.x;
        this._animTime += dt;

        // 피격 플래시 타이머 감소
        if (this.flashTimer > 0) {
            this.flashTimer -= dt;
        }

        // 글로우 타이머 감소
        if (this._glowTimer > 0) {
            this._glowTimer -= dt;
        }
    }

    /**
     * 적을 화면에 그린다
     * @param {CanvasRenderingContext2D} ctx - 캔버스 컨텍스트
     * @param {Camera} camera - 카메라
     */
    render(ctx, camera) {
        if (!this.active) return;

        // 카메라 밖이면 렌더링 스킵 (성능 최적화)
        if (!camera.isVisible(this.x, this.y)) return;

        const screen = camera.worldToScreen(this.x, this.y);

        ctx.save();

        // 드라큘라 전용 렌더링 (맥동 + 글로우 + 두꺼운 테두리)
        if (this.type === 'DRACULA') {
            this._renderDracula(ctx, screen);
            ctx.restore();
            return;
        }

        // 적중 글로우 아웃라인 (무기 색상)
        if (this._glowTimer > 0) {
            const glowAlpha = this._glowTimer / HIT_GLOW.DURATION;
            ctx.beginPath();
            ctx.arc(screen.x, screen.y, this.radius + HIT_GLOW.RADIUS_ADD, 0, Math.PI * 2);
            ctx.strokeStyle = this._glowColor;
            ctx.lineWidth = 3;
            ctx.globalAlpha = glowAlpha;
            ctx.stroke();
            ctx.globalAlpha = 1;
        }

        // ===== 스프라이트 or 원(폴백) =====
        const sp = SPRITE.ENEMY[this.type];
        const sprite = sp ? Sprite.get(sp.src) : null;
        const footY = screen.y + this.radius * SPRITE.ENEMY_FOOT_MUL;
        const spriteH = sp ? this.radius * sp.heightMul : 0;
        const bob = Math.sin(this._animTime * SPRITE.BOB_SPEED) * SPRITE.BOB_AMPLITUDE;

        const drawn = sprite && sprite.draw(ctx, screen.x, footY, {
            height: spriteH,
            flip: !this.facingRight,
            bob,
            flash: this.flashTimer > 0 ? 0.85 : 0,
        });

        // 폴백: 원 (+ 보스 테두리)
        if (!drawn) {
            ctx.fillStyle = this.flashTimer > 0 ? '#ffffff' : this.color;
            ctx.beginPath();
            ctx.arc(screen.x, screen.y, this.radius, 0, Math.PI * 2);
            ctx.fill();
            if (this.type === 'BOSS') {
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 2;
                ctx.stroke();
            }
        }

        // 체력바 (보스이거나 HP가 풀이 아닐 때) — 스프라이트면 머리 위로
        if (this.type === 'BOSS' || this.hp < this.maxHp) {
            const barWidth = this.radius * 2;
            const barHeight = 3;
            const barX = screen.x - barWidth / 2;
            const barY = drawn ? (footY - spriteH - 6) : (screen.y - this.radius - 8);
            const hpRatio = this.hp / this.maxHp;

            // 배경 (회색)
            ctx.fillStyle = '#424242';
            ctx.fillRect(barX, barY, barWidth, barHeight);

            // 체력 (빨강)
            ctx.fillStyle = '#ef5350';
            ctx.fillRect(barX, barY, barWidth * hpRatio, barHeight);
        }

        ctx.restore();
    }

    /**
     * 적이 피해를 받는다
     * @param {number} amount - 피해량
     * @param {number} [fromX] - 공격 출발 X (넉백 방향 계산용)
     * @param {number} [fromY] - 공격 출발 Y
     * @param {string} [hitColor] - 적중 글로우 색상 (무기별)
     * @returns {boolean} 사망했으면 true
     */
    takeDamage(amount, fromX, fromY, hitColor) {
        if (!this.active) return false;

        this.hp -= amount;
        this.flashTimer = 0.1;

        // 적중 글로우 이펙트 설정
        if (hitColor) {
            this._glowTimer = HIT_GLOW.DURATION;
            this._glowColor = hitColor;
            this._lastHitColor = hitColor;
        }

        // 넉백 (공격 반대 방향으로 밀기)
        if (fromX !== undefined && fromY !== undefined) {
            const dir = normalize(this.x - fromX, this.y - fromY);
            this.knockbackX = dir.x * 200;
            this.knockbackY = dir.y * 200;
        }

        return this.hp <= 0;
    }

    /**
     * 적 사망 시 일괄 처리 (킬 카운트, 골드, 보석, 상자)
     * - 모든 무기/시스템에서 적이 죽으면 이 메서드만 호출한다
     * @param {Object} game - Game 인스턴스
     */
    onDeath(game) {
        if (!this.active) return;

        game.sound.play('kill');

        // 사망 파티클: 무기 색상 우선, 없으면 적 색상
        const burstColor = this._lastHitColor || this.color;
        game.particles.emit(this.x, this.y, 'DEATH_BURST', burstColor);

        // 처치 히트프리즈 (보스/드라큘라는 더 강하게)
        const isBoss = (this.type === 'BOSS' || this.type === 'DRACULA');
        const freezeDur = isBoss ? HIT_GLOW.BOSS_KILL_FREEZE : HIT_GLOW.KILL_FREEZE;
        game.screenFx.freeze(freezeDur);

        // 킬 카운트 증가
        game.player.killCount++;

        // 골드 획득
        game.goldEarned += this._calcGoldValue(game);

        // 경험치 보석 드롭
        const gem = game.gems.get();
        gem.init(this.x, this.y, this.expValue);

        // 드라큘라 처치 → 승리 트리거
        if (this.type === 'DRACULA') {
            this.active = false;
            game.onDraculaKilled();
            return;
        }

        // 보스 사망 시 상자 드롭
        if (this.type === 'BOSS') {
            const chest = game.chests.get();
            chest.init(this.x, this.y);
        }

        // 적 비활성화
        this.active = false;
    }

    /**
     * 적 처치 시 획득 골드를 계산한다
     * @param {Object} game - Game 인스턴스
     * @returns {number} 획득 골드
     */
    _calcGoldValue(game) {
        const baseGold = GOLD[this.type] || 1;

        // 시간 보너스: 5분마다 +20%, 최대 +120%
        const timeBonusStacks = Math.floor(game.gameTime / GOLD.TIME_BONUS_INTERVAL);
        const timeBonus = 1 + Math.min(timeBonusStacks * GOLD.TIME_BONUS_RATE, GOLD.TIME_BONUS_MAX);

        // 골드 배율 (영구 업그레이드)
        return Math.floor(baseGold * timeBonus * game.player.goldMultiplier);
    }

    /**
     * 드라큘라 전용 렌더링
     * - 스프라이트(있으면) + 몸 주변 붉은 오러(맥동, 임팩트)
     * - 스프라이트 없으면 기존 원으로 폴백
     * - 두꺼운 체력바 + 이름표 유지
     * @param {CanvasRenderingContext2D} ctx
     * @param {Object} screen - 화면 좌표 {x, y}
     */
    _renderDracula(ctx, screen) {
        const sp = SPRITE.ENEMY.DRACULA;
        const sprite = sp ? Sprite.get(sp.src) : null;
        const spriteH = sp ? this.radius * sp.heightMul : 0;
        const footY = screen.y + this.radius * SPRITE.ENEMY_FOOT_MUL;

        // 맥동 (0~1)
        const t = performance.now() / 1000;
        const pulse = 0.5 + 0.5 * Math.sin(t * 3.1);

        // ===== 붉은 오러: 체형(실루엣) 형태로 안개처럼 피어오르며 증발 =====
        // 1) 은은한 바닥 글로우 (크게) — 상시 존재감
        const auraCY = footY - spriteH * 0.45;
        const auraR = (spriteH > 0 ? spriteH * 0.72 : this.radius * 3.2) * (0.92 + 0.08 * pulse);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const glow = ctx.createRadialGradient(screen.x, auraCY, auraR * 0.1, screen.x, auraCY, auraR);
        glow.addColorStop(0, `rgba(215, 35, 45, ${0.26 + 0.1 * pulse})`);
        glow.addColorStop(0.55, `rgba(160, 15, 30, ${0.12 + 0.05 * pulse})`);
        glow.addColorStop(1, 'rgba(120, 0, 20, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(screen.x, auraCY, auraR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 2) 빨간 실루엣이 위로 피어오르며 커지고 사라짐 (여러 겹, 위상차 → 끊임없는 연기)
        const redSil = (sprite && sprite.ready) ? Enemy._redSilhouette(sp.src, sprite.img) : null;
        if (redSil) {
            const LAYERS = 5;
            const period = 2.4;            // 한 겹이 피어올라 사라지는 주기(초)
            const imgRatio = redSil.width / redSil.height;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (let i = 0; i < LAYERS; i++) {
                const prog = ((t / period) + i / LAYERS) % 1;   // 0→1 순환
                const fadeIn = Math.min(1, prog * 5);           // 시작부 팝 방지
                const alpha = (1 - prog) * fadeIn * 0.5;
                if (alpha <= 0.01) continue;

                const rise = prog * spriteH * 0.7;              // 위로 상승
                const sway = Math.sin(t * 1.6 + i * 1.9) * spriteH * 0.07 * prog; // 좌우 일렁
                const scale = 1 + prog * 0.45;                  // 커지며 흩어짐
                const h = spriteH * scale;
                const w = h * imgRatio;
                const cx = screen.x + sway;
                const top = (footY - rise) - h;

                ctx.globalAlpha = alpha;
                ctx.shadowColor = 'rgba(230, 40, 45, 0.9)';
                ctx.shadowBlur = 10 + prog * 22;                // 올라갈수록 뭉개져 연기처럼
                if (!this.facingRight) {
                    ctx.save();
                    ctx.translate(cx, 0); ctx.scale(-1, 1); ctx.translate(-cx, 0);
                    ctx.drawImage(redSil, cx - w / 2, top, w, h);
                    ctx.restore();
                } else {
                    ctx.drawImage(redSil, cx - w / 2, top, w, h);
                }
            }
            ctx.restore();
        }

        // ===== 적중 글로우 아웃라인 (무기 색상) =====
        if (this._glowTimer > 0) {
            const glowAlpha = this._glowTimer / HIT_GLOW.DURATION;
            ctx.beginPath();
            ctx.arc(screen.x, auraCY, (spriteH > 0 ? spriteH * 0.4 : this.radius + 14), 0, Math.PI * 2);
            ctx.strokeStyle = this._glowColor;
            ctx.lineWidth = 4;
            ctx.globalAlpha = glowAlpha;
            ctx.stroke();
            ctx.globalAlpha = 1;
        }

        // ===== 스프라이트 (발밑 그림자 포함) =====
        const bob = Math.sin(this._animTime * SPRITE.BOB_SPEED) * SPRITE.BOB_AMPLITUDE;
        const drawn = sprite && sprite.draw(ctx, screen.x, footY, {
            height: spriteH,
            flip: !this.facingRight,
            bob,
            flash: this.flashTimer > 0 ? 0.85 : 0,
            shadow: true,
        });

        // ===== 폴백: 기존 원 =====
        if (!drawn) {
            const drawRadius = this.radius * (1 + (pulse - 0.5) * 0.1);
            ctx.beginPath();
            ctx.arc(screen.x, screen.y, drawRadius + 10, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(74, 0, 128, 0.25)';
            ctx.fill();
            ctx.fillStyle = this.flashTimer > 0 ? '#ffffff' : this.color;
            ctx.beginPath();
            ctx.arc(screen.x, screen.y, drawRadius, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 3;
            ctx.stroke();
        }

        // ===== 체력바 + 이름 =====
        const barWidth = this.radius * 2.8;
        const barHeight = 5;
        const barX = screen.x - barWidth / 2;
        const barY = drawn ? (footY - spriteH - 16) : (screen.y - this.radius - 12);
        const hpRatio = this.hp / this.maxHp;

        ctx.fillStyle = '#424242';
        ctx.fillRect(barX, barY, barWidth, barHeight);
        ctx.fillStyle = '#9c27b0';
        ctx.fillRect(barX, barY, barWidth * hpRatio, barHeight);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.strokeRect(barX, barY, barWidth, barHeight);

        ctx.fillStyle = '#e1bee7';
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('DRACULA', screen.x, barY - 4);
    }
}
