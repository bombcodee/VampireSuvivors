/**
 * 골드 획득 연출 (GoldFx)
 * - 적 처치 위치(화면좌표)에서 HUD 골드 표시로 코인이 포물선 비행 → 빨려들어감
 * - 도착 시 콜백(onArrive)로 HUD 톡 튐 + 틱 사운드 트리거
 * - 완전 화면좌표계 모듈(카메라 변환 끝난 HUD 레이어에서 렌더). 이동·충돌·스폰 무관
 * - 동시 코인 수 캡으로 대량 처치 시 과부하 방지(넘치면 코인 생략, 골드는 이미 적립됨)
 */

const MAX_COINS = 22;      // 동시 코인 캡
const DUR = 0.72;          // 비행 시간(초, 개체별 약간 변동) — 살짝 길게 해 스르륵
const COIN_SRC = 'assets/effects/coin_sheet.png';  // 왕관 금화 회전 시트(1×6)
const COIN_FRAMES = 6;     // 회전 프레임 수
const SPIN_MS = 70;        // 프레임당 ms (6프레임 ≈ 0.42초에 한 바퀴)
const FRAME_W = [1, 0.8, 0.45, 0.12, 0.45, 0.8];  // 프레임별 코인 가로폭 비율(앞→엣지→앞)
const COIN_GLOW = false;   // 코인 뒤 글로우 on/off (사용자 선택: 제거)

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
// 부드러운 가속→감속(smoothstep): 출발·도착이 매끄러워 '텔레포트' 느낌 제거
const easeMove = (t) => t * t * (3 - 2 * t);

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
        // 제어점 ≈ 직선 중간(+약간의 자연스러운 흔들림).
        // 코인이 '있던 방향에서 그대로' 골드 중앙 한 점으로 직진 수렴한다.
        const cx = (sx + tx) / 2 + (Math.random() - 0.5) * 24;
        const cy = (sy + ty) / 2 + (Math.random() - 0.5) * 24;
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
        const fw = ready ? img.naturalWidth / COIN_FRAMES : 0;
        const fh = ready ? img.naturalHeight : 0;
        const now = performance.now();

        for (const c of this.coins) {
            const e = easeMove(clamp01(c.t));
            const u = 1 - e;
            // 2차 베지어 (출발 → 제어점 → 목표)
            const x = u * u * c.sx + 2 * u * e * c.cx + e * e * c.tx;
            const y = u * u * c.sy + 2 * u * e * c.cy + e * e * c.ty;
            const r = 7 * (1 - 0.3 * e);   // 도착 가까울수록 약간 작게
            // 현재 회전 프레임 (개체별 위상으로 제각각)
            const frame = ready
                ? (Math.floor(now / SPIN_MS + c.phase * COIN_FRAMES) % COIN_FRAMES + COIN_FRAMES) % COIN_FRAMES
                : 0;

            // ※ save/restore로 감싼다 — setTransform으로 리셋하면 게임의 DPR 변환이 날아가
            //    두 번째 코인부터 좌상단으로 쏠리므로 반드시 이 방식 유지
            ctx.save();
            ctx.translate(x, y);

            // 글로우 — 회전 프레임 폭에 맞춰 같이 납작해짐(코인과 함께 회전하는 느낌)
            if (COIN_GLOW) {
                const wf = 0.3 + 0.7 * FRAME_W[frame];
                ctx.globalCompositeOperation = 'lighter';
                ctx.fillStyle = 'rgba(255, 205, 90, 0.45)';
                ctx.beginPath();
                ctx.ellipse(0, 0, r * 1.7 * wf, r * 1.7, 0, 0, Math.PI * 2);
                ctx.fill();
            }

            if (ready) {
                const sz = r * 2.4;
                const w = sz * (fw / fh);
                ctx.globalCompositeOperation = 'source-over';
                ctx.drawImage(img, frame * fw, 0, fw, fh, -w / 2, -sz / 2, w, sz);
            } else {
                ctx.fillStyle = '#ffcf3f';
                ctx.beginPath();
                ctx.arc(0, 0, r, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }
    }
}
