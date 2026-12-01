/**
 * 보물상자 오픈 연출 (ChestOpeningUI)
 * - 상자 수집 시 게임을 멈추고(=CHEST_OPENING 상태) 화면 중앙에서 재생되는 컷신
 * - 흐름: 어둡게 페이드 → 상자 등장(드롭 바운스) → 뚜껑 열림 + 빛기둥/반짝이 분출 → 보상 선택(기존 EVOLUTION)으로 전환
 * - 완전 독립 모듈: start()/update()/render()/isDone() 만으로 동작하고 이동·충돌·스폰을 건드리지 않음
 * - 클릭/스페이스/엔터로 스킵 가능(반복 플레이 피로 방지)
 */

import { CHEST } from '../data/config.js';

// 연출 타이밍/수치 (초, px) — 프레젠테이션 값
const C = {
    FADE_IN: 0.3,       // 암전 페이드 시간
    DROP: 0.5,          // 상자 등장(낙하·착지) 시간
    OPEN_AT: 0.8,       // 뚜껑 열리기 시작 시점
    OPEN_DUR: 0.4,      // 뚜껑 열리는 시간
    TOTAL: 1.6,         // 전체 길이 → 이후 보상 UI로
    SKIP_AFTER: 0.25,   // 이 시간 뒤부터 스킵 허용(실수 스킵 방지)
    OVERLAY_ALPHA: 0.82,
    CHEST_H: 180,       // 상자 그릴 높이(px)
    SPARK_COUNT: 26,
};

// ===== 이징 =====
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
function easeOutBack(x) {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}
function easeOutCubic(x) { return 1 - Math.pow(1 - x, 3); }

export class ChestOpeningUI {
    static _img = null;   // 상자 3프레임 시트 (공유)

    /** 상자 시트 로드 (최초 1회) */
    static _loadImg() {
        if (!ChestOpeningUI._img) {
            ChestOpeningUI._img = new Image();
            ChestOpeningUI._img.src = CHEST.OPEN_SHEET;
        }
        return ChestOpeningUI._img;
    }

    constructor() {
        this.active = false;
        this.elapsed = 0;
        this.onOpen = null;      // 뚜껑 열리는 순간 콜백(사운드 등)
        this._opened = false;
        this._sparks = [];
    }

    /**
     * 연출을 시작한다
     * @param {Function} [onOpen] - 뚜껑 열리는 순간 1회 호출(사운드용)
     */
    start(onOpen) {
        this.active = true;
        this.elapsed = 0;
        this.onOpen = onOpen || null;
        this._opened = false;
        this._sparks.length = 0;
    }

    /** 연출이 끝났는가 (Game이 보상 UI로 넘기는 판단) */
    isDone() {
        return this.elapsed >= C.TOTAL;
    }

    /**
     * @param {number} dt - 델타타임(초)
     * @param {Object} input - 입력(스킵 판정용)
     */
    update(dt, input) {
        if (!this.active) return;
        this.elapsed += dt;

        // 뚜껑 열리는 순간: 사운드 + 반짝이 분출 (1회)
        if (!this._opened && this.elapsed >= C.OPEN_AT) {
            this._opened = true;
            if (this.onOpen) this.onOpen();
            this._burst();
        }

        // 반짝이 입자 업데이트 (위로 솟았다가 중력으로)
        for (const p of this._sparks) {
            p.life -= dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 420 * dt;
        }

        // 스킵 (일정 시간 뒤부터)
        if (this.elapsed >= C.SKIP_AFTER && input) {
            const skip = input.mouseClicked
                || input.isKeyPressed('Space')
                || input.isKeyPressed('Enter');
            if (skip) this.elapsed = C.TOTAL;
        }
    }

    /** 뚜껑 열림 순간 반짝이 분출 생성 */
    _burst() {
        this._sparks.length = 0;
        for (let i = 0; i < C.SPARK_COUNT; i++) {
            const ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.5; // 위쪽 부채꼴
            const spd = 80 + Math.random() * 190;
            this._sparks.push({
                x: (Math.random() - 0.5) * C.W * 0.5,
                y: 0,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                life: 0.5 + Math.random() * 0.5,
                size: 1.5 + Math.random() * 2.5,
                hot: Math.random() < 0.4, // 일부는 흰빛
            });
        }
    }

    /**
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} w - 화면 너비
     * @param {number} h - 화면 높이
     */
    render(ctx, w, h) {
        if (!this.active) return;
        const t = this.elapsed;
        const cx = w / 2;
        const ccy = h / 2 + 10;      // 상자 중심(살짝 아래 → 위로 솟는 빛 공간 확보)

        // 1) 암전
        const fade = clamp01(t / C.FADE_IN);
        ctx.save();
        ctx.fillStyle = `rgba(8, 6, 12, ${C.OVERLAY_ALPHA * fade})`;
        ctx.fillRect(0, 0, w, h);

        // 2) 상자 등장 (위에서 낙하 → 바운스 착지)
        const dropP = clamp01(t / C.DROP);
        const settle = easeOutBack(dropP);
        const chestY = ccy - 90 * (1 - settle);   // 위에서 떨어져 ccy로
        const appear = clamp01(t / 0.2);           // 초반 서서히 나타남

        const openP = easeOutCubic(clamp01((t - C.OPEN_AT) / C.OPEN_DUR));

        // 그릴 상자 크기 (스프라이트 비율)
        const img = ChestOpeningUI._loadImg();
        const ready = img.complete && img.naturalWidth > 0;
        const fw = ready ? img.naturalWidth / CHEST.OPEN_FRAMES : 1;
        const fh = ready ? img.naturalHeight : 1;
        const dH = C.CHEST_H;
        const dW = dH * (fw / fh);
        // 상자 '입구'(빛·반짝이 솟는 지점) = 상자 중심 살짝 위
        const mouthY = chestY - dH * 0.12;

        ctx.globalAlpha = appear;

        // 2-1) 바닥 발광(상자 아래 금빛 바닥 광)
        const glow = 0.3 + 0.7 * openP;
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(255, 205, 100, ${0.16 * glow})`;
        ctx.beginPath();
        ctx.ellipse(cx, chestY + dH * 0.46, dW * 0.6, dH * 0.18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';

        // 3) 상자 스프라이트 (openP로 프레임 선택: 닫힘→반→활짝)
        if (ready) {
            let fi = 0;
            if (openP >= 0.5) fi = 2;
            else if (openP > 0.02) fi = 1;
            ctx.drawImage(img, fi * fw, 0, fw, fh, cx - dW / 2, chestY - dH / 2, dW, dH);
        }

        // 4) 열린 뒤: 떠오르는 보석빛 + 반짝이 (스프라이트의 빛연출 위에 모션 추가)
        if (openP > 0.05) {
            this._drawBurst(ctx, cx, mouthY, openP, t);
        }

        ctx.restore();
    }

    /** 떠오르는 보석빛 + 반짝이 입자 (origin = 상자 입구) */
    _drawBurst(ctx, cx, oy0, openP, t) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        // 떠오르는 "보물의 광채" — 금빛 반짝 별(스파클). 위로 상승하며 회전·점멸
        const riseP = clamp01((openP - 0.3) / 0.7);
        if (riseP > 0) {
            const oy = oy0 - 20 - 70 * riseP;
            const pulse = 0.7 + 0.3 * Math.sin(t * 10);
            const R = (12 + 16 * riseP) * pulse;
            const a = 1 - riseP * 0.2;
            // 중심 글로우 원
            ctx.fillStyle = `rgba(255, 235, 170, ${0.85 * a})`;
            ctx.beginPath();
            ctx.arc(cx, oy, R * 0.42, 0, Math.PI * 2);
            ctx.fill();
            // 4방향 큰 별빛(흰빛)
            ctx.fillStyle = `rgba(255, 255, 255, ${0.95 * a})`;
            this._star(ctx, cx, oy, R, R * 0.16);
            // 대각 작은 별빛(금빛) — 45도 회전
            ctx.save();
            ctx.translate(cx, oy);
            ctx.rotate(Math.PI / 4);
            ctx.fillStyle = `rgba(255, 225, 140, ${0.7 * a})`;
            this._star(ctx, 0, 0, R * 0.62, R * 0.12);
            ctx.restore();
        }

        // 반짝이 입자
        for (const p of this._sparks) {
            if (p.life <= 0) continue;
            const a = clamp01(p.life * 2);
            ctx.fillStyle = p.hot
                ? `rgba(255, 255, 255, ${a})`
                : `rgba(255, 215, 120, ${a})`;
            ctx.beginPath();
            ctx.arc(cx + p.x, oy0 + p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }

    /** 4방향 반짝 별(스파클) — 세로/가로 얇은 다이아 2개 */
    _star(ctx, cx, cy, len, wid) {
        ctx.beginPath();  // 세로
        ctx.moveTo(cx, cy - len);
        ctx.lineTo(cx + wid, cy);
        ctx.lineTo(cx, cy + len);
        ctx.lineTo(cx - wid, cy);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();  // 가로
        ctx.moveTo(cx - len, cy);
        ctx.lineTo(cx, cy - wid);
        ctx.lineTo(cx + len, cy);
        ctx.lineTo(cx, cy + wid);
        ctx.closePath();
        ctx.fill();
    }
}
