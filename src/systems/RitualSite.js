/**
 * 소환 제단(펜타그램) 시스템 (RitualSite)
 * - 맵에 "항상 1개"만 존재하는 상호작용 오브젝트 (장식과 분리된 독립 시스템)
 * - 플레이어가 제단 위에서 1.5초 버티면(채널링) 마법진이 선을 따라 차오른다
 * - 완성 0.5초 전에 "색"으로 결과를 공개 → 도박성
 * - 완성 순간: 체력 5% 제물 → 색깔별 효과 발동
 *      🟡 노랑 SUPPLY : 보급 상자
 *      🔵 청  BUFF   : 5초 강력 버프 (공격 ×2, 이속 ×1.5)
 *      🔴 적  HORDE  : 적 12마리 즉시 소환
 * - 발동 후 공중으로 빛나며 증발 → 맵 다른 곳에 새 제단 재생성
 * - 이동/충돌/스폰 로직을 건드리지 않는다 (Game에서 update/render만 호출)
 */
import { RITUAL, ENEMY } from '../data/config.js';
import { Sprite } from '../utils/Sprite.js';

export class RitualSite {
    constructor() {
        // 상태: 'idle'(미생성) → 'active'(대기/채널링) → 'vanishing'(증발연출) → 다시 생성
        this.state = 'idle';
        this.x = 0;
        this.y = 0;
        this.channel = 0;       // 채널링 누적 시간(초)
        this.revealed = false;  // 색(결과) 공개 여부
        this.outcome = null;    // 이번 제단의 결과(미리 롤해둠)
        this.vanishT = 0;       // 증발 연출 남은 시간
        this._pulse = 0;        // 발광 맥동용 시간
        this._dust = null;      // 증발 시 흩날리는 가루 입자 배열

        // 가중치 누적 테이블 (결과 선택용)
        this._cum = [];
        let total = 0;
        for (const o of RITUAL.OUTCOMES) { total += o.weight; this._cum.push(total); }
        this._total = total || 1;

        // 색 교체된 펜타그램 캐시 ("r,g,b" → 캔버스)
        this._tintCache = {};
    }

    /**
     * 펜타그램 이미지를 지정 색으로 리컬러한 캔버스를 만든다 (캐시)
     * - 'color' 합성: 명도(선 디테일/음영)는 유지하고 색상만 교체
     * @param {HTMLImageElement} img - 원본 펜타그램
     * @param {string} rgb - "r, g, b"
     * @returns {HTMLCanvasElement}
     */
    _tinted(img, rgb) {
        if (this._tintCache[rgb]) return this._tintCache[rgb];
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        const cx = c.getContext('2d');
        cx.drawImage(img, 0, 0);
        cx.globalCompositeOperation = 'color';          // 원본 명도 + 새 색상
        cx.fillStyle = `rgb(${rgb})`;
        cx.fillRect(0, 0, c.width, c.height);
        cx.globalCompositeOperation = 'destination-in'; // 원본 투명도 복원
        cx.drawImage(img, 0, 0);
        cx.globalCompositeOperation = 'source-over';
        this._tintCache[rgb] = c;
        return c;
    }

    /**
     * 새 게임 시작 시 호출 — 제단을 미생성 상태로 되돌린다 (다음 update에서 재배치)
     */
    reset() {
        this.state = 'idle';
        this.channel = 0;
        this.revealed = false;
        this.outcome = null;
        this.vanishT = 0;
    }

    /**
     * 플레이어 주변에 새 제단을 배치하고 결과를 미리 롤한다
     */
    _spawn(px, py) {
        const angle = Math.random() * Math.PI * 2;
        const dist = RITUAL.SPAWN_MIN_DIST + Math.random() * (RITUAL.SPAWN_MAX_DIST - RITUAL.SPAWN_MIN_DIST);
        this.x = px + Math.cos(angle) * dist;
        this.y = py + Math.sin(angle) * dist;
        this.state = 'active';
        this.channel = 0;
        this.revealed = false;
        this.outcome = this._rollOutcome();
    }

    /**
     * 가중치에 따라 결과를 뽑는다
     */
    _rollOutcome() {
        const r = Math.random() * this._total;
        for (let i = 0; i < this._cum.length; i++) {
            if (r < this._cum[i]) return RITUAL.OUTCOMES[i];
        }
        return RITUAL.OUTCOMES[RITUAL.OUTCOMES.length - 1];
    }

    /**
     * 매 프레임 갱신 (플레이 중에만 Game이 호출)
     * @param {number} dt - 델타타임(초)
     * @param {Object} game - Game 인스턴스
     */
    update(dt, game) {
        this._pulse += dt;
        const player = game.player;

        // 미생성 → 플레이어 주변에 생성
        if (this.state === 'idle') {
            this._spawn(player.x, player.y);
            return;
        }

        // 증발 연출 중 → 끝나면 새 제단 생성
        if (this.state === 'vanishing') {
            this.vanishT -= dt;
            if (this.vanishT <= 0) this._spawn(player.x, player.y);
            return;
        }

        // active: 플레이어가 제단 반경 안에 있으면 채널링 진행
        const dx = player.x - this.x;
        const dy = player.y - this.y;
        const inside = (dx * dx + dy * dy) <= RITUAL.TRIGGER_RADIUS * RITUAL.TRIGGER_RADIUS;

        if (inside) {
            this.channel += dt;

            // 완성 REVEAL_LEAD초 전 → 색(결과) 공개
            if (!this.revealed && this.channel >= RITUAL.CHANNEL_TIME - RITUAL.REVEAL_LEAD) {
                this.revealed = true;
            }

            // 완성 → 발동
            if (this.channel >= RITUAL.CHANNEL_TIME) {
                this._activate(game);
            }
        } else {
            // 벗어나면 즉시 리셋 (마법진 처음부터 다시)
            this.channel = 0;
            this.revealed = false;
        }
    }

    /**
     * 제단 발동 — 체력 제물 + 색깔별 효과
     */
    _activate(game) {
        const player = game.player;

        // 체력 제물 (최대 체력 비율, 최소 1 보장)
        const cost = Math.max(1, Math.ceil(player.maxHp * RITUAL.HP_COST_RATIO));
        player.sacrificeHp(cost);

        const key = this.outcome ? this.outcome.key : 'SUPPLY';

        if (key === 'SUPPLY') {
            // 🟡 보급 상자 (제단 위치에 생성 → 바로 수집)
            const chest = game.chests.get();
            if (chest) chest.init(this.x, this.y + RITUAL.SUPPLY_OFFSET_Y);
            if (game.sound) game.sound.play('chest');

        } else if (key === 'BUFF') {
            // 🔵 순간 강버프
            player.applyRitualBuff(RITUAL.BUFF_DAMAGE_MUL, RITUAL.BUFF_SPEED_MUL, RITUAL.BUFF_DURATION);

        } else if (key === 'HORDE') {
            // 🔴 적 떼 즉시 소환 (제단 주변 링)
            const stats = ENEMY[RITUAL.HORDE_TYPE];
            for (let i = 0; i < RITUAL.HORDE_COUNT; i++) {
                const a = (i / RITUAL.HORDE_COUNT) * Math.PI * 2;
                const ex = this.x + Math.cos(a) * RITUAL.HORDE_RADIUS;
                const ey = this.y + Math.sin(a) * RITUAL.HORDE_RADIUS;
                const enemy = game.enemies.get();
                if (enemy) enemy.init(ex, ey, stats, RITUAL.HORDE_TYPE);
            }
            if (game.sound) game.sound.play('bosswarn');
        }

        // 발동 파티클 (결과 색) — 기존 프리셋(LEVELUP_RING) 재활용, 색상만 오버라이드
        if (game.particles && this.outcome) {
            game.particles.emit(this.x, this.y, 'LEVELUP_RING', `rgb(${this.outcome.color})`);
        }

        // 증발 연출 시작 — 마법진이 "가루(분자)로 흩날리며" 사라지도록 입자 생성
        this._buildDust();
        this.state = 'vanishing';
        this.vanishT = RITUAL.VANISH_TIME;
    }

    /**
     * 증발용 가루 입자를 만든다 — 펜타그램 표면 곳곳에서 바깥+위로 흩날림
     */
    _buildDust() {
        const N = 64;
        const spread = RITUAL.TILE_SIZE * 0.38;  // 시작 위치 퍼짐(펜타그램 반경 정도)
        this._dust = [];
        for (let i = 0; i < N; i++) {
            const a = Math.random() * Math.PI * 2;
            const spd = 30 + Math.random() * 130;    // 바깥으로 퍼지는 속도(px/s)
            this._dust.push({
                rx: (Math.random() - 0.5) * 2 * spread,   // 펜타그램 위 시작점
                ry: (Math.random() - 0.5) * 2 * spread,
                vx: Math.cos(a) * spd,
                vy: Math.sin(a) * spd - (45 + Math.random() * 90),  // 위로 흩날림 bias
                size: 1.5 + Math.random() * 3.5,
            });
        }
    }

    /**
     * 제단을 그린다 (배경 위, 엔티티 아래 — 바닥 룬)
     * @param {CanvasRenderingContext2D} ctx
     * @param {Camera} camera
     * @param {number} [viewW] - 논리 화면 폭 (화면 밖 표시기용)
     * @param {number} [viewH] - 논리 화면 높이
     */
    render(ctx, camera, viewW, viewH) {
        if (this.state === 'idle') return;

        const s = camera.worldToScreen(this.x, this.y);
        const size = RITUAL.TILE_SIZE;

        // 화면 밖이면 가장자리에 방향 표시기 (찾아가기 쉽게)
        if (viewW && viewH && this.state === 'active') {
            const onScreen = s.x >= 0 && s.x <= viewW && s.y >= 0 && s.y <= viewH;
            if (!onScreen) {
                this._renderEdgeMarker(ctx, s, viewW, viewH);
                return; // 화면 밖이면 마법진 본체는 생략
            }
        }
        // 증발 연출: 마법진이 가루(분자)로 흩날리며 사라짐 (별도 경로)
        if (this.state === 'vanishing') {
            this._renderVanish(ctx, s);
            return;
        }

        const colorRGB = this.revealed && this.outcome ? this.outcome.color : RITUAL.IDLE_COLOR;

        ctx.save();
        ctx.translate(s.x, s.y);

        // 1) 색 글로우 (가산 혼합, 맥동) — 결과 색을 뚜렷하게 보여줌
        const pulse = 0.6 + 0.4 * Math.sin(this._pulse * 4);
        const glowR = size * 0.6;
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, glowR);
        grad.addColorStop(0, `rgba(${colorRGB}, ${0.45 * pulse})`);
        grad.addColorStop(1, `rgba(${colorRGB}, 0)`);
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, glowR, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';

        // 2) 펜타그램 이미지 (바닥 데칼, 평평)
        //    공개 전 → 원본(붉은 마법진), 공개 후 → 결과 색으로 리컬러
        const sprite = Sprite.get(RITUAL.SRC);
        if (sprite && sprite.ready && sprite.img) {
            const w = size;
            const h = size * (sprite.img.height / sprite.img.width);
            const drawSrc = (this.revealed && this.outcome)
                ? this._tinted(sprite.img, this.outcome.color)
                : sprite.img;
            ctx.drawImage(drawSrc, -w / 2, -h / 2, w, h);
        }

        // 3) 채널링 게이지 (원 외곽을 따라 차오르는 빛나는 선)
        if (this.state === 'active' && this.channel > 0) {
            const prog = Math.min(1, this.channel / RITUAL.CHANNEL_TIME);
            const ringR = size * 0.46;
            ctx.lineWidth = 5;
            ctx.strokeStyle = `rgba(${colorRGB}, 0.95)`;
            ctx.shadowColor = `rgba(${colorRGB}, 0.95)`;
            ctx.shadowBlur = 14;
            ctx.beginPath();
            // 12시 방향에서 시계방향으로
            ctx.arc(0, 0, ringR, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2);
            ctx.stroke();
            ctx.shadowBlur = 0;
        }

        ctx.restore();
    }

    /**
     * 증발 연출 렌더 — 마법진이 빠르게 바스러지며 가루(분자)로 흩날려 사라진다
     * (위로 통째로 떠오르는 느낌 ❌ → 제자리에서 입자로 분해)
     * @param {CanvasRenderingContext2D} ctx
     * @param {{x:number,y:number}} s - 제단 화면 좌표
     */
    _renderVanish(ctx, s) {
        const colorRGB = this.outcome ? this.outcome.color : RITUAL.IDLE_COLOR;
        const total = RITUAL.VANISH_TIME;
        const el = total - this.vanishT;        // 경과 시간(초)
        const t = Math.min(1, el / total);      // 0 → 1

        // 1) 마법진 본체: 앞쪽 45% 동안 빠르게 바스러져 사라짐 (상승 없음)
        const fade = Math.max(0, 1 - t / 0.45);
        const sprite = Sprite.get(RITUAL.SRC);
        if (fade > 0 && sprite && sprite.ready && sprite.img) {
            const w = RITUAL.TILE_SIZE;
            const h = w * (sprite.img.height / sprite.img.width);
            const drawSrc = (this.revealed && this.outcome)
                ? this._tinted(sprite.img, this.outcome.color)
                : sprite.img;
            ctx.save();
            ctx.globalAlpha = fade;
            ctx.drawImage(drawSrc, s.x - w / 2, s.y - h / 2, w, h);
            ctx.restore();
        }

        // 2) 가루 입자: 펜타그램 곳곳에서 바깥+위로 흩날리며 증발 (가산 혼합)
        if (this._dust) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (const d of this._dust) {
                const x = s.x + d.rx + d.vx * el;
                const y = s.y + d.ry + d.vy * el + 55 * el * el;  // 약한 중력으로 포물선
                const a = (1 - t) * 0.9;
                if (a <= 0.01) continue;
                const r = d.size * (1 - t * 0.45) * 2.2;
                if (r <= 0.2) continue;
                const g = ctx.createRadialGradient(x, y, 0, x, y, r);
                g.addColorStop(0, `rgba(${colorRGB}, ${a})`);
                g.addColorStop(1, `rgba(${colorRGB}, 0)`);
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(x, y, r, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }
    }

    /**
     * 화면 밖 제단 방향을 가장자리에 화살표로 표시한다
     * @param {CanvasRenderingContext2D} ctx
     * @param {{x:number,y:number}} s - 제단의 화면 좌표(화면 밖 값)
     * @param {number} w - 화면 폭
     * @param {number} h - 화면 높이
     */
    _renderEdgeMarker(ctx, s, w, h) {
        const pad = 44;
        const cx = w / 2, cy = h / 2;
        const dx = s.x - cx, dy = s.y - cy;
        if (dx === 0 && dy === 0) return;

        // 중앙에서 제단 방향 ray를 화면 가장자리(패딩)로 클램프
        const scale = Math.min(
            (w / 2 - pad) / Math.max(1, Math.abs(dx)),
            (h / 2 - pad) / Math.max(1, Math.abs(dy))
        );
        const ix = cx + dx * scale;
        const iy = cy + dy * scale;
        const col = '220, 55, 65';      // 밝은 붉은색 (표시기 전용 — 잘 보이게)
        const pulse = 0.65 + 0.35 * Math.sin(this._pulse * 5);

        ctx.save();
        ctx.translate(ix, iy);

        // 외곽 펄스 링 (존재감)
        ctx.strokeStyle = `rgba(${col}, ${0.5 * pulse})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 18 + 3 * pulse, 0, Math.PI * 2);
        ctx.stroke();

        // 발광 원
        ctx.shadowColor = `rgba(${col}, 1)`;
        ctx.shadowBlur = 16;
        ctx.fillStyle = `rgba(${col}, ${0.95 * pulse})`;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();

        // 바깥(제단)을 향한 화살표
        ctx.shadowBlur = 0;
        ctx.rotate(Math.atan2(dy, dx));
        ctx.fillStyle = '#fff2f2';       // 흰빛 화살 — 대비
        ctx.beginPath();
        ctx.moveTo(24, 0);
        ctx.lineTo(9, -9);
        ctx.lineTo(9, 9);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
    }
}
