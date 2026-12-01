/**
 * 골드 획득 연출 (GoldFx)
 * - 적 처치 위치(화면좌표)에서 HUD 골드 표시로 코인이 포물선 비행 → 빨려들어감
 * - 도착 시 콜백(onArrive)로 HUD 톡 튐 + 틱 사운드 트리거
 * - 완전 화면좌표계 모듈(카메라 변환 끝난 HUD 레이어에서 렌더). 이동·충돌·스폰 무관
 * - 동시 코인 수 캡으로 대량 처치 시 과부하 방지(넘치면 코인 생략, 골드는 이미 적립됨)
 */

const MAX_COINS = 22;      // 동시 코인 캡
const DUR = 0.55;          // 비행 시간(초, 개체별 약간 변동)
const COIN_SRC = 'assets/effects/coin.png';  // 왕관 금화 스프라이트

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeInQuad = (t) => t * t;   // 도착할수록 가속(빨려드는 느낌)

export class GoldFx {
    static _img = null;   // 코인 스프라이트(공유)

    /** 코인 이미지 로드 (최초 1회) */
    static _loadImg() {
        if (!GoldFx._img) {
            GoldFx._img = new Image();
            GoldFx._img.src = COIN_SRC;
        }
        return GoldFx._img;
    }

    constructor() {
        this.coins = [];
        this.onArrive = null;   // 코인 1개 도착 시 호출(HUD 톡 튐 + 사운드)
    }

    /**
     * 코인 하나를 날린다
     * @param {number} sx - 출발 화면 X (적 위치 → 화면 변환됨)
     * @param {number} sy - 출발 화면 Y
     * @param {number} tx - 목표 화면 X (HUD 골드)
     * @param {number} ty - 목표 화면 Y
     */
    spawn(sx, sy, tx, ty) {
        if (this.coins.length >= MAX_COINS) return;  // 넘치면 생략(골드는 이미 적립)
        // 제어점: 목표 쪽으로 치우친 중간점을 위로 띄워 포물선(흔들림 최소화)
        const cx = sx * 0.35 + tx * 0.65 + (Math.random() - 0.5) * 36;
        const cy = Math.min(sy, ty) - 40 - Math.random() * 45;
        this.coins.push({
            sx, sy, tx, ty, cx, cy,
            t: 0,
            dur: DUR * (0.85 + Math.random() * 0.3),
            phase: Math.random() * Math.PI * 2,   // 회전 위상
        });
    }

    /** @param {number} dt - 델타타임(초) */
    update(dt) {
        for (let i = this.coins.length - 1; i >= 0; i--) {
            const c = this.coins[i];
            c.t += dt / c.dur;
            if (c.t >= 1) {
                this.coins.splice(i, 1);
                if (this.onArrive) this.onArrive();
            }
        }
    }

    /** @param {CanvasRenderingContext2D} ctx */
    render(ctx) {
        if (this.coins.length === 0) return;
        const img = GoldFx._loadImg();
        const ready = img.complete && img.naturalWidth > 0;
        const now = performance.now();
        ctx.save();
        for (const c of this.coins) {
            const e = easeInQuad(clamp01(c.t));
            const u = 1 - e;
            // 2차 베지어 (출발 → 제어점 → 목표)
            const x = u * u * c.sx + 2 * u * e * c.cx + e * e * c.tx;
            const y = u * u * c.sy + 2 * u * e * c.cy + e * e * c.ty;
            const r = 7 * (1 - 0.3 * e);   // 도착 가까울수록 약간 작게

            ctx.translate(x, y);
            // 글로우
            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = 'rgba(255, 205, 90, 0.45)';
            ctx.beginPath();
            ctx.arc(0, 0, r * 1.7, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalCompositeOperation = 'source-over';

            if (ready) {
                // 금화 스프라이트 (가로 스케일로 가볍게 회전감)
                const sz = r * 2.4;
                const spin = 0.4 + 0.6 * Math.abs(Math.cos(now * 0.012 + c.phase));
                const w = sz * (img.naturalWidth / img.naturalHeight) * spin;
                ctx.drawImage(img, -w / 2, -sz / 2, w, sz);
            } else {
                // 폴백: 금색 원
                ctx.fillStyle = '#ffcf3f';
                ctx.beginPath();
                ctx.arc(0, 0, r, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.setTransform(1, 0, 0, 1, 0, 0);  // translate 리셋
        }
        ctx.restore();
    }
}
