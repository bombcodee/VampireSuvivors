/**
 * 카드 선택기 (CardSelector) — 가로 한 줄 캐러셀
 * - 카드를 가로로 한 줄에 배치하고 좌우(←→/A·D)로 고른다
 * - 카드가 화면보다 많으면 선택 카드를 가운데 두고 좌우로 슬라이드(캐러셀)
 * - 카드 '그리기'는 각 UI가 rects()로 받은 사각형에 직접 그린다 (표현 분리)
 */
export class CardSelector {
    /**
     * @param {Object} opts - { cardW, cardH, gapX, centerYFrac }
     */
    constructor(opts = {}) {
        this.cardW = opts.cardW ?? 240;
        this.cardH = opts.cardH ?? 120;
        this.gapX = opts.gapX ?? 16;
        this.centerYFrac = opts.centerYFrac ?? 0.56;  // 카드 줄의 세로 중심(화면 비율)

        this.n = 0;
        this.selected = 0;
        this.overflow = false;   // 한 줄에 다 안 들어가 캐러셀인지
        this._scrollX = 0;
        this._rects = [];
    }

    setCount(n) {
        this.n = n;
        this.selected = 0;
        this._scrollX = 0;
    }

    /** 레이아웃 + 슬라이드 애니메이션 */
    _layout(cw, ch) {
        const stride = this.cardW + this.gapX;
        const rowWidth = this.n * this.cardW + Math.max(0, this.n - 1) * this.gapX;
        this.overflow = rowWidth > cw - 40;

        const top = Math.round(ch * this.centerYFrac - this.cardH / 2);
        this._rects = [];

        if (!this.overflow) {
            // 한 줄에 다 들어감 → 가운데 정렬(슬라이드 없음)
            const startX = Math.round((cw - rowWidth) / 2);
            this._scrollX = 0;
            for (let i = 0; i < this.n; i++) {
                this._rects.push({ x: startX + i * stride, y: top, width: this.cardW, height: this.cardH });
            }
        } else {
            // 캐러셀: 선택 카드를 화면 중앙에 두고 부드럽게 슬라이드
            const anchorX = Math.round(cw / 2 - this.cardW / 2);
            const target = this.selected * stride;
            this._scrollX += (target - this._scrollX) * 0.25;
            if (Math.abs(target - this._scrollX) < 0.5) this._scrollX = target;
            for (let i = 0; i < this.n; i++) {
                this._rects.push({ x: Math.round(anchorX + i * stride - this._scrollX), y: top, width: this.cardW, height: this.cardH });
            }
        }
    }

    /** 입력 처리 @returns {number} 확정 인덱스(-1=미확정) */
    update(input, cw, ch) {
        this._layout(cw, ch);
        const n = this.n;
        if (n === 0) return -1;
        this.selected = Math.max(0, Math.min(this.selected, n - 1));

        // 마우스 호버 → 커서 이동
        const hover = this._hit(input.mouseX, input.mouseY);
        if (hover >= 0) this.selected = hover;

        // 키보드 이동 (좌우 기본, 상하도 동일 동작)
        if (input.isKeyPressed('ArrowLeft') || input.isKeyPressed('KeyA')
            || input.isKeyPressed('ArrowUp') || input.isKeyPressed('KeyW')) {
            this.selected = (this.selected - 1 + n) % n;
        }
        if (input.isKeyPressed('ArrowRight') || input.isKeyPressed('KeyD')
            || input.isKeyPressed('ArrowDown') || input.isKeyPressed('KeyS')) {
            this.selected = (this.selected + 1) % n;
        }

        // 숫자키 직접 선택
        for (let i = 0; i < Math.min(n, 9); i++) {
            if (input.isKeyPressed('Digit' + (i + 1))) return i;
        }

        if (input.isKeyPressed('Enter') || input.isKeyPressed('Space')) return this.selected;
        if (input.mouseClicked && hover >= 0) return hover;
        return -1;
    }

    _hit(mx, my) {
        for (let i = 0; i < this._rects.length; i++) {
            const r = this._rects[i];
            if (mx >= r.x && mx <= r.x + r.width && my >= r.y && my <= r.y + r.height) return i;
        }
        return -1;
    }

    rects() {
        return this._rects;
    }

    /**
     * 텍스트를 maxWidth에 맞게 여러 줄로 쪼갠다 (카드 설명 줄바꿈용)
     * @returns {string[]} 줄 배열
     */
    static wrap(ctx, text, maxWidth, maxLines = 2) {
        if (!text) return [''];
        const words = String(text).split(' ');
        const lines = [];
        let line = '';
        for (const w of words) {
            const test = line ? line + ' ' + w : w;
            if (ctx.measureText(test).width > maxWidth && line) {
                lines.push(line);
                line = w;
                if (lines.length === maxLines - 1) {
                    // 마지막 줄: 남은 단어 합치고 넘치면 … 처리
                    let rest = words.slice(words.indexOf(w)).join(' ');
                    while (ctx.measureText(rest + '…').width > maxWidth && rest.length > 1) {
                        rest = rest.slice(0, -1);
                    }
                    lines.push(rest.length < String(text).length ? rest + '…' : rest);
                    return lines;
                }
            } else {
                line = test;
            }
        }
        if (line) lines.push(line);
        return lines;
    }
}
