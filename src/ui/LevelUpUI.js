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
        this.selector = new CardSelector({ cardW: 300, cardH: 65, gapY: 12, topOffset: 55 });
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

        // 타이틀
        ctx.fillStyle = '#ffd54f';
        ctx.font = `bold 36px ${UI.FONT_FAMILY}`;
        ctx.textAlign = 'center';
        ctx.fillText('LEVEL UP!', canvasWidth / 2, canvasHeight / 2 - 140);

        ctx.fillStyle = '#ffffff';
        ctx.font = `16px ${UI.FONT_FAMILY}`;
        ctx.fillText('Choose an upgrade:', canvasWidth / 2, canvasHeight / 2 - 105);

        // 조작 안내
        ctx.fillStyle = '#90a4ae';
        ctx.font = `12px ${UI.FONT_FAMILY}`;
        ctx.fillText('↑↓ / W S  이동    Enter · Space  선택    1~9 바로선택', canvasWidth / 2, canvasHeight / 2 - 82);

        // 카드 그리기 (CardSelector가 계산한 위치에)
        const rects = this.selector.rects();
        for (let i = 0; i < this.choices.length; i++) {
            this._drawChoiceCard(ctx, this.choices[i], rects[i], i === this.selector.selected);
        }

        // 페이지 표시 (여러 페이지일 때만)
        this._drawPager(ctx, canvasWidth, canvasHeight);
    }

    /** 페이지 인디케이터 (◀ n/m ▶) */
    _drawPager(ctx, canvasWidth, canvasHeight) {
        if (this.selector.pages <= 1) return;
        ctx.fillStyle = '#b0bec5';
        ctx.font = `14px ${UI.FONT_FAMILY}`;
        ctx.textAlign = 'center';
        ctx.fillText(
            `◀  ${this.selector.page + 1} / ${this.selector.pages}  ▶   ( ← → · A D 로 페이지 이동 )`,
            canvasWidth / 2, canvasHeight - 24
        );
    }

    /**
     * 선택지 카드를 그린다
     */
    _drawChoiceCard(ctx, choice, rect, isActive) {
        if (!choice || !rect) return;
        ctx.save();

        if (isActive) {
            ctx.fillStyle = '#37474f';
            ctx.shadowColor = choice.color;
            ctx.shadowBlur = 15;
        } else {
            ctx.fillStyle = '#263238';
        }
        this._roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 8);
        ctx.fill();

        ctx.strokeStyle = isActive ? choice.color : '#546e7a';
        ctx.lineWidth = isActive ? 2 : 1;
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
