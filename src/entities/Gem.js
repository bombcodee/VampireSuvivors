/**
 * 경험치 보석 클래스 (Gem)
 * - 적이 죽을 때 드롭되는 경험치 아이템
 * - 플레이어가 가까이 가면 자석처럼 끌려온다
 * - 플레이어와 겹치면 흡수되어 경험치 증가
 * - 오브젝트 풀에서 재사용된다
 */
import { distance, normalize } from '../utils/MathUtils.js';
import { EXP } from '../data/config.js';

export class Gem {
    constructor() {
        // ===== 위치/크기 =====
        this.x = 0;
        this.y = 0;
        this.radius = EXP.GEM_RADIUS;

        // ===== 값 =====
        this.value = 1;         // 경험치 값

        // ===== 상태 =====
        this.active = false;
        this.isMagneted = false; // 플레이어에게 끌리고 있는 중인가

        // ===== 수명 =====
        this.lifetime = EXP.GEM_LIFETIME;   // 남은 수명 (초)

        // ===== 애니메이션 =====
        this._bobTimer = 0;     // 위아래 흔들림 타이머
        this._bobOffset = 0;    // 위아래 흔들림 오프셋
    }

    /**
     * 보석을 초기화한다 (오브젝트 풀에서 꺼낼 때 호출)
     * @param {number} x - 드롭 X 위치
     * @param {number} y - 드롭 Y 위치
     * @param {number} value - 경험치 값
     */
    init(x, y, value) {
        this.x = x;
        this.y = y;
        this.value = value;
        this.active = true;
        this.isMagneted = false;
        this.lifetime = EXP.GEM_LIFETIME;
        this._bobTimer = Math.random() * Math.PI * 2; // 랜덤 시작 위상
    }

    /**
     * 매 프레임 보석 상태를 업데이트한다
     * @param {number} dt - 델타타임 (초)
     * @param {number} playerX - 플레이어 X
     * @param {number} playerY - 플레이어 Y
     * @param {number} pickupRange - 플레이어의 보석 흡수 범위
     */
    update(dt, playerX, playerY, pickupRange) {
        if (!this.active) return;

        // 수명 감소 (자석에 끌리고 있으면 소멸하지 않음)
        if (!this.isMagneted) {
            this.lifetime -= dt;
            if (this.lifetime <= 0) {
                this.active = false;
                return;
            }
        }

        // 위아래 흔들림 애니메이션
        this._bobTimer += dt * 3;
        this._bobOffset = Math.sin(this._bobTimer) * 3;

        // 플레이어와의 거리 계산
        const dist = distance(this.x, this.y, playerX, playerY);

        // 흡수 범위 안에 들어오면 자석 효과
        if (dist < pickupRange) {
            this.isMagneted = true;
        }

        // 자석 효과: 플레이어에게 끌려감
        if (this.isMagneted) {
            const dir = normalize(playerX - this.x, playerY - this.y);
            this.x += dir.x * EXP.GEM_MAGNET_SPEED * dt;
            this.y += dir.y * EXP.GEM_MAGNET_SPEED * dt;
        }
    }

    /**
     * 보석을 화면에 그린다
     * @param {CanvasRenderingContext2D} ctx - 캔버스 컨텍스트
     * @param {Camera} camera - 카메라
     */
    render(ctx, camera) {
        if (!this.active) return;
        if (!camera.isVisible(this.x, this.y)) return;

        const screen = camera.worldToScreen(this.x, this.y);
        const displayY = screen.y + this._bobOffset;

        ctx.save();

        // 소멸 전 깜빡임 (남은 수명이 BLINK_TIME 이하일 때)
        if (this.lifetime <= EXP.GEM_BLINK_TIME) {
            // 빠르게 깜빡 (0.15초 간격)
            if (Math.floor(this.lifetime * 6.67) % 2 === 0) {
                ctx.restore();
                return;
            }
        }

        // 경험치 값에 맞는 등급 선택 (값 ≤ max 인 첫 등급)
        const tier = this._pickTier(this.value);
        const s = tier.size;

        ctx.translate(screen.x, displayY);

        // ① 외곽 발광 (가산 혼합) — 고등급은 맥동. 그라디언트 없이 반투명 원 2겹으로 저비용
        const pulse = tier.pulse ? (0.72 + 0.28 * Math.sin(performance.now() / 1000 * 5)) : 1;
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(${tier.glow}, ${0.22 * pulse})`;
        ctx.beginPath();
        ctx.arc(0, 0, s * 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 0, s * 1.0, 0, Math.PI * 2);   // 중심부 밝기 보강
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';

        // ② 입체 보석(마름모) — 꼭짓점: 위(0,-s) 우(s,0) 아래(0,s) 좌(-s,0)
        //    아랫면(어두움) → 윗면(기본) → 좌상 하이라이트면 순으로 덮어 그려 컷팅감
        ctx.fillStyle = tier.dark;                      // 아랫면: 좌-아래-우
        this._tri(ctx, -s, 0, 0, s, s, 0);
        ctx.fillStyle = tier.main;                      // 윗면: 좌-위-우
        this._tri(ctx, -s, 0, 0, -s, s, 0);
        ctx.fillStyle = tier.light;                     // 좌상 하이라이트면: 좌-위-중앙
        this._tri(ctx, -s, 0, 0, -s, 0, 0);

        // ③ 윤곽선 (어두운 테두리로 밝은 배경에서도 또렷)
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, -s); ctx.lineTo(s, 0); ctx.lineTo(0, s); ctx.lineTo(-s, 0); ctx.closePath();
        ctx.stroke();

        // ④ 흰 글린트 (좌상단 반짝)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.beginPath();
        ctx.arc(-s * 0.28, -s * 0.34, s * 0.14, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    /**
     * 경험치 값에 맞는 등급을 고른다 (값 ≤ max 인 첫 등급)
     * @param {number} value
     * @returns {Object} 등급 정의
     */
    _pickTier(value) {
        const tiers = EXP.GEM_TIERS;
        for (let i = 0; i < tiers.length; i++) {
            if (value <= tiers[i].max) return tiers[i];
        }
        return tiers[tiers.length - 1];
    }

    /**
     * 삼각형을 채운다 (마름모 면 그리기용 내부 헬퍼)
     */
    _tri(ctx, x1, y1, x2, y2, x3, y3) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x3, y3);
        ctx.closePath();
        ctx.fill();
    }
}
