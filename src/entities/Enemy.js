/**
 * 적(Enemy) 클래스
 * - 플레이어를 향해 이동하고, 접촉 시 데미지를 준다
 * - 사망 시 경험치 보석을 드롭한다
 * - 오브젝트 풀에서 재사용된다
 */
import { normalize } from '../utils/MathUtils.js';
import { GOLD, HIT_GLOW, SPRITE, AURA } from '../data/config.js';
import { Sprite } from '../utils/Sprite.js';

export class Enemy {
    // 색상 실루엣 캔버스 캐시 (림라이트용, "키" → 캔버스)
    static _silCache = new Map();

    /**
     * 원본 이미지의 알파 모양을 지정 색으로 채운 실루엣 캔버스를 만든다 (캐시).
     * - 림라이트(백라이트 후광)용 — 캐릭터 윤곽을 그대로 빛나게
     * @param {string} key - 캐시 키 (경로+색)
     * @param {HTMLImageElement} img - 원본 이미지
     * @param {string} fill - 채울 색 (예: 'rgb(150,45,235)')
     * @returns {HTMLCanvasElement|null}
     */
    static _silhouette(key, img, fill) {
        let c = Enemy._silCache.get(key);
        if (c) return c;
        try {
            c = document.createElement('canvas');
            c.width = img.width;
            c.height = img.height;
            const g = c.getContext('2d');
            g.drawImage(img, 0, 0);
            g.globalCompositeOperation = 'source-in';  // 알파 모양만 남기고 단색
            g.fillStyle = fill;
            g.fillRect(0, 0, c.width, c.height);
            Enemy._silCache.set(key, c);
            return c;
        } catch (e) {
            return null;
        }
    }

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
        this.knockbackMul = 1;      // 넉백 저항 배율 (보스/드라큘라는 낮게)

        // ===== 오러(연기) 상태 — 보스/드라큘라 전용 =====
        this._auraP = [];           // 피어오르는 연기 입자 배열
        this._auraLast = 0;         // 마지막 오러 갱신 시각(ms)
        this._auraAcc = 0;          // 입자 생성 누적치

        // ===== 적중 글로우 이펙트 =====
        this._glowTimer = 0;        // 글로우 남은 시간
        this._glowColor = '#ffffff'; // 글로우 색상 (무기에 따라 변경)
        this._lastHitColor = null;  // 마지막 피격 색상 (사망 파티클용)

        // ===== 스프라이트 렌더용 =====
        this.facingRight = true;    // 바라보는 방향 (좌우 반전용)
        this._animTime = 0;         // 애니메이션 시간 (들썩임용)
    }

    /**
     * 보스/드라큘라 발밑에서 "진짜 연기처럼" 랜덤하게 피어오르는 오러를 갱신+렌더한다.
     * - 각 입자는 발밑에서 생성 → 위로 상승하며 수평 표류 + 난류(sin) 일렁임 → 커지며 흩어져 소멸
     * - 입자마다 수명/크기/속도/위상이 랜덤 → 결정론적 반복 없이 유동적인 연기
     * - 완전 가산 혼합(lighter)의 방사형 그라디언트 → 안개처럼 투명하게 증발
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} cx - 중심 화면 X
     * @param {number} footY - 발밑 화면 Y (여기서부터 피어오름)
     * @param {number} spriteH - 스프라이트 높이(px) — 모든 비율의 기준
     * @param {Object} acfg - AURA.BOSS / AURA.DRACULA 설정
     */
    _updateAndRenderAura(ctx, cx, footY, spriteH, acfg) {
        if (spriteH <= 0) return;

        // --- dt 계산 (화면 복귀 시 큰 점프 방지: 0.05초로 클램프) ---
        const now = performance.now();
        let dt = this._auraLast ? (now - this._auraLast) / 1000 : 0;
        this._auraLast = now;
        if (dt > 0.05) dt = 0.05;
        if (dt < 0) dt = 0;

        const P = this._auraP;
        const ts = now / 1000;

        // --- 입자 생성 (초당 rate개, 생성 타이밍/속성 랜덤) ---
        this._auraAcc += dt * acfg.rate;
        while (this._auraAcc >= 1) {
            this._auraAcc -= 1;
            if (P.length < 90) {
                P.push({
                    ox: (Math.random() - 0.5) * spriteH * acfg.spread,      // 발밑 좌우 시작점
                    oy: Math.random() * spriteH * 0.12,                     // 발밑 살짝 아래서도 시작(하단 길게)
                    vx: (Math.random() - 0.5) * acfg.drift,                 // 수평 표류 속도(px/s)
                    life: 0,
                    max: acfg.life * (0.7 + Math.random() * 0.6),           // 수명(랜덤)
                    size0: spriteH * acfg.size * (0.55 + Math.random() * 0.9), // 기본 크기(랜덤)
                    phase: Math.random() * Math.PI * 2,                     // 일렁임 위상
                    freq: 1.2 + Math.random() * 1.8,                        // 일렁임 속도
                    sway: spriteH * (0.05 + Math.random() * 0.12),          // 일렁임 폭
                    rise: acfg.rise * (0.8 + Math.random() * 0.5),          // 개별 상승 높이(랜덤)
                    str: (acfg.stretch || 1) * (0.8 + Math.random() * 0.5), // 세로 늘임(아지랑이, 랜덤)
                });
            }
        }

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const col = acfg.color;

        // --- ① 코어: 몸 중심의 밝은 3단 세로타원 (흰빛, 촛불처럼 플리커) ---
        if (acfg.coreAlpha > 0) {
            const flick = 0.8 + 0.2 * Math.sin(ts * 7.3) + 0.06 * Math.sin(ts * 19.0);
            const ca = acfg.coreAlpha * flick;
            const ccy = footY - spriteH * 0.45;     // 몸 중심(머리 위로 안 넘김 → 상단 짧게)
            const cw = spriteH * acfg.coreW;
            const ch = spriteH * acfg.coreH;
            ctx.save();
            ctx.translate(cx, ccy);
            ctx.scale(1, ch / cw);                   // 세로로 늘인 원 → 타원 코어
            const cg = ctx.createRadialGradient(0, 0, 0, 0, 0, cw);
            cg.addColorStop(0, `rgba(${acfg.coreTip}, ${ca * (acfg.coreTipMul ?? 1)})`); // 중심 흰빛(흰색 전용 배율)
            cg.addColorStop(0.35, `rgba(${acfg.coreColor}, ${ca * 0.7})`); // 중간 마젠타
            cg.addColorStop(0.7, `rgba(${col}, ${ca * 0.4})`);          // 외곽 보라
            cg.addColorStop(1, `rgba(${col}, 0)`);
            ctx.fillStyle = cg;
            ctx.beginPath();
            ctx.arc(0, 0, cw, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // --- ② 위습 입자: 세로 타원(아지랑이)으로 피어올라 녹아 사라짐 ---
        for (let i = P.length - 1; i >= 0; i--) {
            const p = P[i];
            p.life += dt;
            const prog = p.life / p.max;        // 0 → 1
            if (prog >= 1) { P.splice(i, 1); continue; }

            const rise = prog * spriteH * p.rise;
            const turb = Math.sin(ts * p.freq + p.phase) * p.sway * prog;
            const x = cx + p.ox + p.vx * p.life + turb;
            const y = footY + p.oy - rise;
            const size = p.size0 * (0.5 + prog * 1.3);
            const a = acfg.alpha * Math.sin(prog * Math.PI);  // 0 → peak → 0
            if (a <= 0.01) continue;
            const stretchY = p.str * (0.85 + prog * 0.8);     // 올라갈수록 더 길쭉(연기 꼬리)

            ctx.save();
            ctx.translate(x, y);
            ctx.scale(1, stretchY);                           // 세로 타원
            const g = ctx.createRadialGradient(0, 0, 0, 0, 0, size);
            g.addColorStop(0, `rgba(${col}, ${a})`);
            g.addColorStop(0.5, `rgba(${col}, ${a * 0.35})`);
            g.addColorStop(1, `rgba(${col}, 0)`);
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(0, 0, size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
        ctx.restore();
    }

    /**
     * 림라이트(백라이트 후광) — 캐릭터 실루엣을 보라로 블러 처리해 뒤에 깔아
     * 몸·망토 윤곽을 그대로 빛나게 한다. (대칭 타원 후광 ❌ → 실루엣을 감싸는 광)
     * - 스프라이트 draw와 동일한 기하(top=(footY+bob)-h, left=cx-w/2, cx기준 반전) 사용
     * @param {CanvasRenderingContext2D} ctx
     * @param {Sprite} sprite - 대상 스프라이트
     * @param {number} cx - 화면 중심 X
     * @param {number} footY - 발밑 Y
     * @param {number} spriteH - 스프라이트 높이
     * @param {number} bob - 들썩임 오프셋
     * @param {boolean} flip - 좌우 반전 여부
     * @param {Object} acfg - AURA 설정(rim* 사용)
     */
    _renderRimLight(ctx, sprite, cx, footY, spriteH, bob, flip, acfg) {
        if (!sprite || !sprite.ready || !sprite.img || !acfg.rimAlpha) return;
        const img = sprite.img;
        const sil = Enemy._silhouette(`rim|${acfg.rimColor}|${img.src}`, img, `rgb(${acfg.rimColor})`);
        if (!sil) return;

        const w = spriteH * (img.width / img.height);
        const h = spriteH;
        const top = (footY + bob) - h;
        const left = cx - w / 2;
        const t = performance.now() / 1000;
        const pulse = 0.82 + 0.18 * Math.sin(t * 2.4);   // 은은한 맥동

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        if (flip) { ctx.translate(cx, 0); ctx.scale(-1, 1); ctx.translate(-cx, 0); }

        // ① 바깥 소프트 글로우: 실루엣 확대 + 큰 블러 → 윤곽 밖으로 번지는 후광
        const gw = w * acfg.rimGrow;
        const gh = h * acfg.rimGrow;
        ctx.filter = `blur(${acfg.rimBlur}px)`;
        ctx.globalAlpha = acfg.rimAlpha * pulse;
        ctx.drawImage(sil, left - gw, top - gh, w + gw * 2, h + gh * 2);

        // ② 안쪽 또렷한 림: 작은 블러 → 윤곽선 자체가 빛남
        ctx.filter = `blur(${acfg.rimInnerBlur}px)`;
        ctx.globalAlpha = acfg.rimInnerAlpha * pulse;
        ctx.drawImage(sil, left, top, w, h);

        ctx.filter = 'none';
        ctx.restore();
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
        this.knockbackMul = (stats.KNOCKBACK_MUL !== undefined) ? stats.KNOCKBACK_MUL : 1;
        this._glowTimer = 0;
        this._glowColor = '#ffffff';
        this._lastHitColor = null;
        // 오러 입자 초기화 (풀 재사용 시 이전 보스 잔상 방지)
        this._auraP.length = 0;
        this._auraLast = 0;
        this._auraAcc = 0;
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

        // 보스 → 적색 연기 오러 (스프라이트 뒤에서 피어오름)
        if (this.type === 'BOSS') {
            this._updateAndRenderAura(ctx, screen.x, footY, spriteH || this.radius * 4, AURA.BOSS);
        }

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

        // 넉백 (공격 반대 방향으로 밀기) — 보스/드라큘라는 저항 배율로 거의 안 밀림
        if (fromX !== undefined && fromY !== undefined) {
            const dir = normalize(this.x - fromX, this.y - fromY);
            this.knockbackX = dir.x * 200 * this.knockbackMul;
            this.knockbackY = dir.y * 200 * this.knockbackMul;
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

        // 골드 획득 (즉시 적립) + HUD로 빨려드는 코인 연출
        game.goldEarned += this._calcGoldValue(game);
        game.spawnGoldCoin(this.x, this.y);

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
        const auraCY = footY - spriteH * 0.45;

        // 들썩임(스프라이트/림라이트 공통)
        const bob = Math.sin(this._animTime * SPRITE.BOB_SPEED) * SPRITE.BOB_AMPLITUDE;

        // ===== 보라색 연기 오러: 발밑에서 안개처럼 랜덤하게 피어오름 =====
        this._updateAndRenderAura(ctx, screen.x, footY, spriteH || this.radius * 4.2, AURA.DRACULA);

        // ===== 림라이트: 실루엣 윤곽을 보라로 빛나게 (몸을 감싸는 백라이트) =====
        this._renderRimLight(ctx, sprite, screen.x, footY, spriteH, bob, !this.facingRight, AURA.DRACULA);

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
