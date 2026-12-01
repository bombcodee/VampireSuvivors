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
    // ===== 영혼 불꽃 스프라이트 (모든 보석 공유) =====
    static _img = null;                 // 현재 활성 시트 이미지
    static _tintCache = new Map();      // 등급색별 틴팅 캔버스 캐시
    static _sheetIndex = EXP.SOUL_SHEET_INDEX;  // 활성 세트 인덱스 (디버그 J로 전환)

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

        // 소멸 전 깜빡임 (남은 수명이 BLINK_TIME 이하일 때, 0.15초 간격)
        if (this.lifetime <= EXP.GEM_BLINK_TIME) {
            if (Math.floor(this.lifetime * 6.67) % 2 === 0) return;
        }

        // 경험치 값에 맞는 등급 선택 (값 ≤ max 인 첫 등급)
        const tier = this._pickTier(this.value);
        const img = Gem._loadImg();

        // 이미지 로딩 전 폴백: 간단한 발광 점
        if (!img.complete || !img.naturalWidth) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = `rgba(${tier.glow}, 0.85)`;
            ctx.beginPath();
            ctx.arc(screen.x, displayY, tier.size * 0.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            return;
        }

        // ===== 프레임 선택 =====
        const N = EXP.SOUL_FRAMES;
        const fw = img.naturalWidth / N;   // 프레임 한 칸 가로
        const fh = img.naturalHeight;      // 프레임 세로
        const h = tier.size * EXP.SOUL_SCALE;
        const w = h * (fw / fh);

        const t = performance.now() / 1000;
        const ph = this._bobTimer;
        // 현재 프레임 — 보석마다 위상(ph)이 달라 제각각 타오름
        let frame = Math.floor(t * EXP.SOUL_FPS + ph * 2.0) % N;
        if (frame < 0) frame += N;
        const srcX = frame * fw;

        const bright = 0.82 + 0.18 * (0.5 + 0.5 * Math.sin(t * 6 + ph * 2)); // 오러 은은한 맥동
        const colored = Gem._tintedSheet(tier.main);

        ctx.save();
        ctx.translate(screen.x, displayY);

        // ① 뒤쪽 오러 글로우 (가산)
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(${tier.glow}, ${0.13 * bright})`;
        ctx.beginPath();
        ctx.ellipse(0, -h * 0.45, w * 0.5, h * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();

        // ①.5 중심 코어 매스 (부피감) — 가운데에 가산 2겹을 겹쳐 꽉 찬 덩어리감 (세트별 설정)
        const core = EXP.SOUL_CORE[Gem._sheetIndex] || EXP.SOUL_CORE[0];
        const coreY = -h * core.y;
        ctx.fillStyle = `rgba(${tier.glow}, ${core.alpha * bright})`;
        ctx.beginPath();
        ctx.ellipse(0, coreY, w * core.r, h * core.r * 0.95, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(${tier.glow}, ${core.alpha * 0.9 * bright})`;
        ctx.beginPath();
        ctx.ellipse(0, coreY, w * core.r * 0.55, h * core.r * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();

        // ② 영혼 본체 (등급색 틴팅 프레임) — 하단 중앙 앵커(바닥 y=0에서 위로)
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
        ctx.drawImage(colored, srcX, 0, fw, fh, -w / 2, -h, w, h);

        // ③ 흰 핫코어 (원본 흰 프레임을 가산으로 겹쳐 중심이 하얗게 타오름)
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.33;
        ctx.drawImage(img, srcX, 0, fw, fh, -w / 2, -h, w, h);

        ctx.restore();
    }

    /**
     * 픽업 파티클에 쓸 등급 색상 (현재 값 기준)
     * - 먹었을 때 반짝임을 보석 색과 통일하기 위함
     * @returns {string} 등급 메인 색상 (예: '#29b6f6')
     */
    get pickupColor() {
        return this._pickTier(this.value).main;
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
     * 영혼 불꽃 원본 이미지를 로드한다 (최초 1회, 모든 보석 공유)
     * @returns {HTMLImageElement}
     */
    static _loadImg() {
        if (!Gem._img) {
            Gem._img = new Image();
            Gem._img.src = EXP.SOUL_SHEETS[Gem._sheetIndex];
        }
        return Gem._img;
    }

    /**
     * 활성 영혼 세트를 바꾼다 (디버그 비교용)
     * - 이미지 재로드 + 색 캐시 무효화
     * @param {number} i - 세트 인덱스
     * @returns {number} 적용된 인덱스
     */
    static setSheet(i) {
        const n = EXP.SOUL_SHEETS.length;
        Gem._sheetIndex = ((i % n) + n) % n;
        Gem._img = null;            // 다음 _loadImg에서 새 시트 로드
        Gem._tintCache.clear();     // 색별 캐시 폐기
        return Gem._sheetIndex;
    }

    /** 다음 세트로 순환 (디버그 J) @returns {number} 적용된 인덱스 */
    static cycleSheet() {
        return Gem.setSheet(Gem._sheetIndex + 1);
    }

    /**
     * 등급색으로 틴팅한 "시트 전체" 캔버스를 돌려준다 (색별 1회만 만들고 캐시)
     * - 흰 원본의 알파는 유지하고 색만 교체(source-in) → 부드러운 색 불꽃
     * - 프레임은 그릴 때 소스 사각형(srcX)으로 잘라 쓴다
     * @param {string} colorHex - 등급 메인 색 (예: '#b388ff')
     * @returns {HTMLCanvasElement}
     */
    static _tintedSheet(colorHex) {
        const cached = Gem._tintCache.get(colorHex);
        if (cached) return cached;

        const img = Gem._loadImg();
        const cv = document.createElement('canvas');
        cv.width = img.naturalWidth;
        cv.height = img.naturalHeight;
        const g = cv.getContext('2d');
        g.drawImage(img, 0, 0);
        g.globalCompositeOperation = 'source-in';  // 알파 유지, RGB만 등급색으로
        g.fillStyle = colorHex;
        g.fillRect(0, 0, cv.width, cv.height);

        Gem._tintCache.set(colorHex, cv);
        return cv;
    }
}
