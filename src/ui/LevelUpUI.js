/**
 * 레벨업 선택 UI (LevelUpUI)
 * - 레벨업 시 게임을 일시정지하고 선택지를 보여준다
 * - 마우스 클릭으로 무기/패시브를 선택한다
 * - 선택 완료 후 게임을 재개한다
 */
import { UI } from '../data/config.js';

export class LevelUpUI {
    constructor() {
        this.choices = [];          // 현재 표시중인 선택지
        this.selected = 0;          // 활성(강조) 인덱스 — 마우스 호버/키보드 공용 커서
        this._choiceRects = [];     // 선택지 버튼 영역 (클릭 판정용)
    }

    /**
     * 선택지를 설정한다 (레벨업 시 Game에서 호출)
     * @param {Array} choices - ExpSystem이 생성한 선택지 배열
     */
    setChoices(choices) {
        this.choices = choices;
        this.selected = 0;          // 기본 0번에 커서 (키보드로 바로 조작 가능)
        this._choiceRects = [];
    }

    /**
     * 입력(마우스+키보드)을 처리하여 선택을 감지한다
     * - 마우스: 호버로 커서 이동, 클릭으로 확정
     * - 키보드: ↑↓ / W·S 이동, Enter·Space 확정, 숫자키(1~9) 직접 선택
     * @param {Input} input - 입력 시스템
     * @param {number} canvasWidth - 캔버스 너비
     * @param {number} canvasHeight - 캔버스 높이
     * @returns {number} 선택된 인덱스 (-1이면 선택 안 함)
     */
    update(input, canvasWidth, canvasHeight) {
        this._calculateRects(canvasWidth, canvasHeight);
        const n = this.choices.length;
        if (n === 0) return -1;
        this.selected = Math.max(0, Math.min(this.selected, n - 1));

        // 마우스 호버 → 커서 이동
        const hover = this._hitIndex(input.mouseX, input.mouseY);
        if (hover >= 0) this.selected = hover;

        // 키보드 이동
        if (input.isKeyPressed('ArrowUp') || input.isKeyPressed('KeyW')) {
            this.selected = (this.selected - 1 + n) % n;
        }
        if (input.isKeyPressed('ArrowDown') || input.isKeyPressed('KeyS')) {
            this.selected = (this.selected + 1) % n;
        }

        // 숫자키 직접 선택 (1~9)
        for (let i = 0; i < Math.min(n, 9); i++) {
            if (input.isKeyPressed('Digit' + (i + 1))) return i;
        }

        // 확정 (키보드)
        if (input.isKeyPressed('Enter') || input.isKeyPressed('Space')) {
            return this.selected;
        }
        // 확정 (마우스 클릭)
        if (input.mouseClicked && hover >= 0) {
            return hover;
        }

        return -1;
    }

    /** 좌표가 어느 카드 위인지 (없으면 -1) */
    _hitIndex(mx, my) {
        for (let i = 0; i < this._choiceRects.length; i++) {
            const r = this._choiceRects[i];
            if (mx >= r.x && mx <= r.x + r.width && my >= r.y && my <= r.y + r.height) {
                return i;
            }
        }
        return -1;
    }

    /**
     * 레벨업 UI를 화면에 그린다
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} canvasWidth
     * @param {number} canvasHeight
     */
    render(ctx, canvasWidth, canvasHeight) {
        // 어두운 오버레이 (배경 어둡게)
        ctx.fillStyle = UI.OVERLAY_COLOR;
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);

        // "LEVEL UP!" 타이틀
        ctx.fillStyle = '#ffd54f';
        ctx.font = `bold 36px ${UI.FONT_FAMILY}`;
        ctx.textAlign = 'center';
        ctx.fillText('LEVEL UP!', canvasWidth / 2, canvasHeight / 2 - 140);

        ctx.fillStyle = '#ffffff';
        ctx.font = `16px ${UI.FONT_FAMILY}`;
        ctx.fillText('Choose an upgrade:', canvasWidth / 2, canvasHeight / 2 - 105);

        // 조작 안내 (마우스/키보드)
        ctx.fillStyle = '#90a4ae';
        ctx.font = `12px ${UI.FONT_FAMILY}`;
        ctx.fillText('↑↓ / W S  이동    Enter · Space  선택    1~9 바로선택', canvasWidth / 2, canvasHeight / 2 - 82);

        // 선택지 영역 계산
        this._calculateRects(canvasWidth, canvasHeight);

        // 선택지 카드 그리기
        for (let i = 0; i < this.choices.length; i++) {
            const choice = this.choices[i];
            const rect = this._choiceRects[i];
            const isActive = (i === this.selected);

            this._drawChoiceCard(ctx, choice, rect, isActive);
        }
    }

    /**
     * 선택지 카드를 그린다
     */
    _drawChoiceCard(ctx, choice, rect, isHovered) {
        ctx.save();

        // 카드 배경
        if (isHovered) {
            ctx.fillStyle = '#37474f';
            ctx.shadowColor = choice.color;
            ctx.shadowBlur = 15;
        } else {
            ctx.fillStyle = '#263238';
        }

        // 둥근 모서리 사각형
        this._roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 8);
        ctx.fill();

        // 테두리
        ctx.strokeStyle = isHovered ? choice.color : '#546e7a';
        ctx.lineWidth = isHovered ? 2 : 1;
        this._roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 8);
        ctx.stroke();

        ctx.shadowBlur = 0;

        // 왼쪽 색상 바
        ctx.fillStyle = choice.color;
        ctx.fillRect(rect.x, rect.y + 4, 4, rect.height - 8);

        // 이름
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold 16px ${UI.FONT_FAMILY}`;
        ctx.textAlign = 'left';
        ctx.fillText(choice.name, rect.x + 16, rect.y + 28);

        // 설명
        ctx.fillStyle = '#b0bec5';
        ctx.font = `13px ${UI.FONT_FAMILY}`;
        ctx.fillText(choice.description, rect.x + 16, rect.y + 50);

        ctx.restore();
    }

    /**
     * 선택지 영역 좌표를 계산한다
     */
    _calculateRects(canvasWidth, canvasHeight) {
        this._choiceRects = [];

        const cardWidth = 300;
        const cardHeight = 65;
        const gap = 12;
        const totalHeight = this.choices.length * (cardHeight + gap) - gap;
        const startY = canvasHeight / 2 - totalHeight / 2 - 20;

        for (let i = 0; i < this.choices.length; i++) {
            this._choiceRects.push({
                x: canvasWidth / 2 - cardWidth / 2,
                y: startY + i * (cardHeight + gap),
                width: cardWidth,
                height: cardHeight,
            });
        }
    }

    /**
     * 둥근 모서리 사각형 경로를 그린다 (유틸리티)
     */
    _roundRect(ctx, x, y, width, height, radius) {
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + width - radius, y);
        ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
        ctx.lineTo(x + width, y + height - radius);
        ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        ctx.lineTo(x + radius, y + height);
        ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
    }
}
