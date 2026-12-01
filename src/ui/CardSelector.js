/**
 * 카드 선택기 (CardSelector)
 * - 세로 카드 목록의 레이아웃 + 선택(마우스/키보드) + 페이지 가로 슬라이드를 담당하는 공용 모듈
 * - 화면에 다 안 들어갈 만큼 카드가 많으면 자동으로 '페이지'로 나누고, 좌우로 슬라이드한다
 * - 카드 '그리기'는 각 UI(LevelUpUI/EvolutionUI)가 rects()로 받은 사각형에 직접 그린다 (표현 분리)
 * - 조작: ↑↓/W·S(1칸 이동, 페이지 자동 전환) · ←→/A·D(페이지 이동) · Enter/Space(확정) · 1~9(직접선택) · 마우스 호버/클릭
 */
export class CardSelector {
    /**
     * @param {Object} opts - { cardW, cardH, gapY, topOffset }
     */
    constructor(opts = {}) {
        this.cardW = opts.cardW ?? 320;
        this.cardH = opts.cardH ?? 65;
        this.gapY = opts.gapY ?? 12;
        this.topOffset = opts.topOffset ?? 60;  // 카드 영역 상단 = 화면중앙 - topOffset

        this.n = 0;              // 카드 수
        this.selected = 0;       // 활성(강조) 인덱스
        this.maxRows = 1;        // 한 페이지에 들어가는 행 수
        this.pages = 1;          // 전체 페이지 수
        this.page = 0;           // 현재 페이지
        this._scrollX = 0;       // 가로 슬라이드 현재값(애니메이션)
        this._rects = [];        // 각 카드의 화면 사각형(슬라이드 반영)
    }

    /** 카드 개수를 설정한다 (목록 갱신 시) */
    setCount(n) {
        this.n = n;
        this.selected = 0;
        this.page = 0;
        this._scrollX = 0;
    }

    /** 레이아웃 계산 + 슬라이드 애니메이션 (매 프레임) */
    _layout(cw, ch) {
        const top = Math.round(ch / 2 - this.topOffset);
        const avail = (ch - 24) - top;                       // 카드가 쓸 수 있는 세로 공간
        const unit = this.cardH + this.gapY;
        this.maxRows = Math.max(1, Math.floor((avail + this.gapY) / unit));
        this.pages = Math.max(1, Math.ceil(this.n / this.maxRows));
        this.page = Math.min(Math.floor(this.selected / this.maxRows), this.pages - 1);

        // 페이지 가로 슬라이드(한 페이지 = 화면 폭만큼 떨어뜨림) — 부드럽게 수렴
        const stride = cw;
        const target = this.page * stride;
        this._scrollX += (target - this._scrollX) * 0.25;
        if (Math.abs(target - this._scrollX) < 0.5) this._scrollX = target;

        const anchorX = Math.round(cw / 2 - this.cardW / 2);
        this._rects = [];
        for (let i = 0; i < this.n; i++) {
            const pg = Math.floor(i / this.maxRows);
            const row = i % this.maxRows;
            const rowsThisPage = Math.min(this.maxRows, this.n - pg * this.maxRows);
            const stackH = rowsThisPage * unit - this.gapY;
            const colTop = top + Math.max(0, Math.round((avail - stackH) / 2));
            this._rects.push({
                x: Math.round(anchorX + pg * stride - this._scrollX),
                y: colTop + row * unit,
                width: this.cardW,
                height: this.cardH,
            });
        }
    }

    /**
     * 입력 처리 (매 프레임)
     * @returns {number} 확정된 인덱스 (-1이면 미확정)
     */
    update(input, cw, ch) {
        this._layout(cw, ch);
        const n = this.n;
        if (n === 0) return -1;
        this.selected = Math.max(0, Math.min(this.selected, n - 1));

        // 마우스 호버 → 커서 이동
        const hover = this._hit(input.mouseX, input.mouseY);
        if (hover >= 0) this.selected = hover;

        // 키보드 이동
        if (input.isKeyPressed('ArrowUp') || input.isKeyPressed('KeyW')) {
            this.selected = (this.selected - 1 + n) % n;
        }
        if (input.isKeyPressed('ArrowDown') || input.isKeyPressed('KeyS')) {
            this.selected = (this.selected + 1) % n;
        }
        if (input.isKeyPressed('ArrowLeft') || input.isKeyPressed('KeyA')) {
            this.selected = Math.max(0, this.selected - this.maxRows);   // 이전 페이지
        }
        if (input.isKeyPressed('ArrowRight') || input.isKeyPressed('KeyD')) {
            this.selected = Math.min(n - 1, this.selected + this.maxRows); // 다음 페이지
        }

        // 숫자키 직접 선택 (1~9)
        for (let i = 0; i < Math.min(n, 9); i++) {
            if (input.isKeyPressed('Digit' + (i + 1))) return i;
        }

        // 확정
        if (input.isKeyPressed('Enter') || input.isKeyPressed('Space')) return this.selected;
        if (input.mouseClicked && hover >= 0) return hover;

        return -1;
    }

    /** 좌표가 어느 카드 위인지 (없으면 -1) */
    _hit(mx, my) {
        for (let i = 0; i < this._rects.length; i++) {
            const r = this._rects[i];
            if (mx >= r.x && mx <= r.x + r.width && my >= r.y && my <= r.y + r.height) return i;
        }
        return -1;
    }

    /** 각 카드의 화면 사각형 목록 */
    rects() {
        return this._rects;
    }
}
