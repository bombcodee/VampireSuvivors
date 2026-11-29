/**
 * 스프라이트 로더/렌더러 (Sprite)
 * - 이미지를 비동기 로딩하고, 중심-바닥 기준으로 그린다 (크기 조절 / 좌우 반전 / 발밑 그림자 / 들썩임)
 * - 피격 흰색 플래시용 실루엣 캔버스를 자동 생성
 * - 로딩 전/실패 시 draw()가 false 반환 → 호출부에서 원형 폴백 가능
 * - 같은 경로는 캐시(Sprite.get)로 1개만 로딩해 공유
 */
const _cache = new Map();

export class Sprite {
    /**
     * @param {string} src - 이미지 경로
     */
    constructor(src) {
        this.ready = false;
        this.img = new Image();
        this.white = null;  // 흰색 실루엣 캔버스 (피격 플래시용)
        this.img.onload = () => { this.ready = true; this._buildWhite(); };
        this.img.onerror = () => { this.img = null; };  // 실패 → 폴백
        this.img.src = src;
    }

    /**
     * 경로로 캐시된 스프라이트를 가져온다 (없으면 생성)
     * @param {string} src
     * @returns {Sprite|null}
     */
    static get(src) {
        if (!src) return null;
        let s = _cache.get(src);
        if (!s) { s = new Sprite(src); _cache.set(src, s); }
        return s;
    }

    /**
     * 흰색 실루엣 캔버스 생성 (원본 알파 모양으로 흰색 채우기)
     */
    _buildWhite() {
        try {
            const c = document.createElement('canvas');
            c.width = this.img.width;
            c.height = this.img.height;
            const g = c.getContext('2d');
            g.drawImage(this.img, 0, 0);
            g.globalCompositeOperation = 'source-in';  // 기존 알파 모양만 남기고 흰색으로
            g.fillStyle = '#ffffff';
            g.fillRect(0, 0, c.width, c.height);
            this.white = c;
        } catch (e) {
            this.white = null;
        }
    }

    /**
     * 중심(cx) + 발 위치(footY) 기준으로 그린다
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} cx - 화면상 가로 중심
     * @param {number} footY - 화면상 발이 닿는 y
     * @param {object} opt
     *   - height {number} 그릴 높이(px)
     *   - flip {boolean} 좌우 반전 (왼쪽을 볼 때)
     *   - bob {number} 위아래 들썩임 오프셋(px) — 걷기 느낌
     *   - flash {number} 흰색 플래시 강도 0~1
     *   - shadow {boolean} 발밑 그림자 표시
     * @returns {boolean} 그렸으면 true, 아직 로딩 안됐으면 false
     */
    draw(ctx, cx, footY, opt = {}) {
        if (!this.ready || !this.img) return false;

        const height = opt.height || 64;
        const flip = opt.flip || false;
        const bob = opt.bob || 0;
        const flash = opt.flash || 0;
        const shadow = opt.shadow !== false;

        const w = height * (this.img.width / this.img.height);
        const h = height;
        const top = (footY + bob) - h;   // bob은 몸체만 들썩
        const left = cx - w / 2;

        // 발밑 타원 그림자 (bob 영향 없이 고정 → 입체감 핵심)
        if (shadow) {
            ctx.save();
            ctx.fillStyle = 'rgba(0, 0, 0, 0.33)';
            ctx.beginPath();
            ctx.ellipse(cx, footY, w * 0.30, w * 0.12, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        ctx.save();
        if (flip) {
            // cx 기준 좌우 반전
            ctx.translate(cx, 0);
            ctx.scale(-1, 1);
            ctx.translate(-cx, 0);
        }
        ctx.drawImage(this.img, left, top, w, h);

        // 피격 흰색 플래시 오버레이
        if (flash > 0 && this.white) {
            ctx.globalAlpha = Math.min(1, flash);
            ctx.drawImage(this.white, left, top, w, h);
            ctx.globalAlpha = 1;
        }
        ctx.restore();
        return true;
    }
}
