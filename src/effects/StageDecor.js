/**
 * 맵 소품(장식) 시스템 (StageDecor)
 * - 무한 월드에 소품(횃불·석상·비석·펜타그램)을 결정론적 스캐터로 배치
 * - 셀 격자마다 해시로 "소품 유무/종류/위치"를 결정 → 이동해도 항상 같은 자리 (깜빡임 없음)
 * - 순수 장식: 충돌·게임 로직에 전혀 영향 없음 (렌더링만)
 * - 로딩 전/실패한 소품은 자동으로 건너뜀 (안전)
 */
import { DECOR } from '../data/config.js';
import { Sprite } from '../utils/Sprite.js';

export class StageDecor {
    constructor() {
        // 가중치 누적 테이블 (종류 선택용)
        this._cum = [];
        let total = 0;
        for (const p of DECOR.PROPS) { total += p.weight; this._cum.push(total); }
        this._total = total || 1;
    }

    /**
     * 정수 좌표 + salt로 0~1 유사난수 생성 (결정론적)
     */
    _hash(x, y, salt) {
        let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(salt, 2246822519);
        h = Math.imul(h ^ (h >>> 13), 1274126177);
        h = h ^ (h >>> 16);
        return (h >>> 0) / 4294967295;
    }

    /**
     * 가중치에 따라 소품 종류 선택
     */
    _pick(r) {
        const t = r * this._total;
        for (let i = 0; i < this._cum.length; i++) {
            if (t < this._cum[i]) return DECOR.PROPS[i];
        }
        return DECOR.PROPS[DECOR.PROPS.length - 1];
    }

    /**
     * 화면에 보이는 셀들의 소품을 그린다 (배경 위, 엔티티 아래)
     * @param {CanvasRenderingContext2D} ctx
     * @param {Camera} camera
     * @param {number} viewW - 논리 화면 폭
     * @param {number} viewH - 논리 화면 높이
     */
    render(ctx, camera, viewW, viewH) {
        const cell = DECOR.CELL_SIZE;
        const c0x = Math.floor(camera.x / cell) - 1;
        const c1x = Math.floor((camera.x + viewW) / cell) + 1;
        const c0y = Math.floor(camera.y / cell) - 1;
        const c1y = Math.floor((camera.y + viewH) / cell) + 1;

        for (let cx = c0x; cx <= c1x; cx++) {
            for (let cy = c0y; cy <= c1y; cy++) {
                // 이 셀에 소품이 있나?
                if (this._hash(cx, cy, 1) > DECOR.DENSITY) continue;

                const prop = this._pick(this._hash(cx, cy, 2));
                const sprite = Sprite.get(prop.src);
                if (!sprite || !sprite.ready || !sprite.img) continue;

                // 셀 중앙 기준 소폭 흔들림 (경계 근처 금지 → 옆 셀 소품과 안 붙음)
                const jit = cell * DECOR.JITTER;
                const wx = cx * cell + cell * 0.5 + (this._hash(cx, cy, 3) - 0.5) * 2 * jit;
                const wy = cy * cell + cell * 0.5 + (this._hash(cx, cy, 4) - 0.5) * 2 * jit;
                const s = camera.worldToScreen(wx, wy);

                if (prop.ground) {
                    // 바닥 데칼 (평평, 중앙 정렬, 그림자 없음)
                    const w = prop.size;
                    const h = prop.size * (sprite.img.height / sprite.img.width);
                    ctx.save();
                    ctx.globalAlpha = prop.alpha != null ? prop.alpha : 1;
                    ctx.drawImage(sprite.img, s.x - w / 2, s.y - h / 2, w, h);
                    ctx.restore();
                } else {
                    // 스탠딩 소품 (바닥에 세우고 발밑 그림자)
                    sprite.draw(ctx, s.x, s.y, { height: prop.size, shadow: true });
                }
            }
        }
    }
}
