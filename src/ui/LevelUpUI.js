/**
 * 레벨업 선택 UI (LevelUpUI)
 * - 레벨업 시 게임을 일시정지하고 선택지를 보여준다
 * - 마우스 + 키보드로 선택 (레이아웃/네비/가로슬라이드는 CardSelector가 담당)
 * - 선택지가 화면보다 많으면 자동으로 페이지 가로 슬라이드
 */
import { UI } from '../data/config.js';
import { CardSelector } from './CardSelector.js';

export class LevelUpUI {
    constructor() {
        this.choices = [];          // 현재 표시중인 선택지
        this.selector = new CardSelector({ cardW: 234, cardH: 124, gapX: 16, centerYFrac: 0.58 });
    }

    /**
     * 선택지를 설정한다 (레벨업 시 Game에서 호출)
     * @param {Array} choices - ExpSystem이 생성한 선택지 배열
     */
    setChoices(choices) {
        this.choices = choices;
        this.selector.setCount(choices.length);
    }

    /**
     * 입력(마우스+키보드)을 처리한다
     * @returns {number} 선택된 인덱스 (-1이면 선택 안 함)
     */
    update(input, canvasWidth, canvasHeight) {
        return this.selector.update(input, canvasWidth, canvasHeight);
    }

    /**
     * 레벨업 UI를 화면에 그린다
     */
    render(ctx, canvasWidth, canvasHeight) {
        // 어두운 오버레이
        ctx.fillStyle = UI.OVERLAY_COLOR;
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);

        const titleY = Math.round(canvasHeight * 0.22);

        // 타이틀 (LEVEL UP!만 크게)
        ctx.fillStyle = '#ffd54f';
        ctx.font = `bold 34px ${UI.FONT_FAMILY}`;
        ctx.textAlign = 'center';
        ctx.fillText('LEVEL UP!', canvasWidth / 2, titleY);

        // 부제 + 안내 (작게)
        ctx.fillStyle = '#cfd8dc';
        ctx.font = `13px ${UI.FONT_FAMILY}`;
        ctx.fillText('Choose an upgrade', canvasWidth / 2, titleY + 24);
        ctx.fillStyle = '#8a9aa3';
        ctx.font = `11px ${UI.FONT_FAMILY}`;
        ctx.fillText('← → / A D  이동    Enter · Space  선택    1~9 바로선택', canvasWidth / 2, titleY + 42);

        // 카드 그리기
        const rects = this.selector.rects();
        for (let i = 0; i < this.choices.length; i++) {
            this._drawChoiceCard(ctx, this.choices[i], rects[i], i === this.selector.selected, i);
        }

        // 캐러셀일 때만 좌우 위치 표시
        if (this.selector.overflow) {
            ctx.fillStyle = '#90a4ae';
            ctx.font = `13px ${UI.FONT_FAMILY}`;
            ctx.textAlign = 'center';
            ctx.fillText(`◀  ${this.selector.selected + 1} / ${this.choices.length}  ▶`, canvasWidth / 2, canvasHeight - 26);
        }
    }

    /**
     * 선택지 카드를 그린다 (세로 패널)
     */
    _drawChoiceCard(ctx, choice, rect, isActive, index) {
        if (!choice || !rect) return;
        ctx.save();

        // 배경
        ctx.fillStyle = isActive ? '#2f3b43' : '#222b30';
        this._roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 10);
        ctx.fill();

        // 테두리 (활성 시 색상 글로우)
        if (isActive) { ctx.shadowColor = choice.color; ctx.shadowBlur = 16; }
        ctx.strokeStyle = isActive ? choice.color : '#3b4a52';
        ctx.lineWidth = isActive ? 2.5 : 1;
        this._roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 10);
        ctx.stroke();
        ctx.shadowBlur = 0;

        // 상단 색상 바
        ctx.fillStyle = choice.color;
        ctx.fillRect(rect.x + 3, rect.y + 3, rect.width - 6, 5);

        // 번호 뱃지 (키보드 1~9)
        const bx = rect.x + 20, by = rect.y + 30;
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath(); ctx.arc(bx, by, 11, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = choice.color; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(bx, by, 11, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold 12px ${UI.FONT_FAMILY}`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(index + 1), bx, by + 1);
        ctx.textBaseline = 'alphabetic';

        // 이름
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold 14px ${UI.FONT_FAMILY}`;
        ctx.textAlign = 'left';
        const nameLines = CardSelector.wrap(ctx, choice.name, rect.width - 44, 1);
        ctx.fillText(nameLines[0], rect.x + 38, by + 5);

        // 설명 (줄바꿈)
        ctx.fillStyle = '#b0bec5';
        ctx.font = `12px ${UI.FONT_FAMILY}`;
        const lines = CardSelector.wrap(ctx, choice.description, rect.width - 28, 3);
        let ly = rect.y + 62;
        for (const line of lines) {
            ctx.fillText(line, rect.x + 15, ly);
            ly += 17;
        }

        ctx.restore();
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
