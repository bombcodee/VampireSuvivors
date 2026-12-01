/**
 * 진화 UI (EvolutionUI)
 * - 상자를 열었을 때 진화 선택지를 보여준다 (금색 테마)
 * - 진화 가능 무기가 있으면 진화 카드, 없으면 폴백 보상 카드
 * - 마우스 + 키보드 선택, 선택지가 많으면 페이지 가로 슬라이드 (CardSelector)
 */
import { UI } from '../data/config.js';
import { CardSelector } from './CardSelector.js';

export class EvolutionUI {
    constructor() {
        this.evolutions = [];       // 진화 가능 목록
        this.isFallback = false;    // 폴백 보상 모드인지
        this.selector = new CardSelector({ cardW: 340, cardH: 65, gapY: 12, topOffset: 55 });
    }

    /**
     * 진화 선택지를 설정한다
     * @param {Array} evolutions - EvolutionSystem이 반환한 진화 목록
     */
    setEvolutions(evolutions) {
        this.evolutions = evolutions;
        this.isFallback = evolutions.length === 0;
        this.selector.setCount(this.isFallback ? 1 : evolutions.length);
    }

    /**
     * 입력(마우스+키보드)을 처리한다
     * @returns {number} 선택된 인덱스 (-1이면 미선택, 폴백이면 0)
     */
    update(input, canvasWidth, canvasHeight) {
        return this.selector.update(input, canvasWidth, canvasHeight);
    }

    render(ctx, canvasWidth, canvasHeight) {
        // 어두운 오버레이
        ctx.fillStyle = UI.OVERLAY_COLOR;
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);

        // 금색 타이틀 + 안내
        ctx.fillStyle = '#ffd700';
        ctx.font = `bold 36px ${UI.FONT_FAMILY}`;
        ctx.textAlign = 'center';

        if (this.isFallback) {
            ctx.fillText('TREASURE CHEST!', canvasWidth / 2, canvasHeight / 2 - 100);
            ctx.fillStyle = '#90a4ae';
            ctx.font = `12px ${UI.FONT_FAMILY}`;
            ctx.fillText('Enter · Space · 클릭  으로 받기', canvasWidth / 2, canvasHeight / 2 - 72);
        } else {
            ctx.fillText('WEAPON EVOLUTION!', canvasWidth / 2, canvasHeight / 2 - 140);
            ctx.fillStyle = '#fff9c4';
            ctx.font = `16px ${UI.FONT_FAMILY}`;
            ctx.fillText('Choose a weapon to evolve:', canvasWidth / 2, canvasHeight / 2 - 105);
            ctx.fillStyle = '#90a4ae';
            ctx.font = `12px ${UI.FONT_FAMILY}`;
            ctx.fillText('↑↓ / W S  이동    Enter · Space  선택    1~9 바로선택', canvasWidth / 2, canvasHeight / 2 - 82);
        }

        // 카드 그리기
        const items = this.isFallback ? [this._getFallbackCard()] : this.evolutions;
        const rects = this.selector.rects();
        for (let i = 0; i < items.length; i++) {
            this._drawCard(ctx, items[i], rects[i], i === this.selector.selected);
        }

        // 페이지 표시
        this._drawPager(ctx, canvasWidth, canvasHeight);
    }

    /** 페이지 인디케이터 (◀ n/m ▶) */
    _drawPager(ctx, canvasWidth, canvasHeight) {
        if (this.selector.pages <= 1) return;
        ctx.fillStyle = '#d7c27a';
        ctx.font = `14px ${UI.FONT_FAMILY}`;
        ctx.textAlign = 'center';
        ctx.fillText(
            `◀  ${this.selector.page + 1} / ${this.selector.pages}  ▶   ( ← → · A D 로 페이지 이동 )`,
            canvasWidth / 2, canvasHeight - 24
        );
    }

    _drawCard(ctx, item, rect, isActive) {
        if (!item || !rect) return;
        ctx.save();

        // 카드 배경 (금색 테마)
        if (isActive) {
            ctx.fillStyle = '#4a3800';
            ctx.shadowColor = '#ffd700';
            ctx.shadowBlur = 20;
        } else {
            ctx.fillStyle = '#2a2000';
        }
        this._roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 8);
        ctx.fill();

        ctx.strokeStyle = isActive ? '#ffd700' : '#8b7500';
        ctx.lineWidth = isActive ? 2 : 1;
        this._roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 8);
        ctx.stroke();

        ctx.shadowBlur = 0;

        // 왼쪽 색상 바
        const color = item.config?.COLOR || '#ffd700';
        ctx.fillStyle = color;
        ctx.fillRect(rect.x, rect.y + 4, 4, rect.height - 8);

        // 이름
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold 16px ${UI.FONT_FAMILY}`;
        ctx.textAlign = 'left';
        if (this.isFallback) {
            ctx.fillText(item.name, rect.x + 16, rect.y + 28);
        } else {
            const baseName = item.baseWeapon?.name || '???';
            const evoName = item.config.NAME;
            ctx.fillText(`${baseName}  →  ${evoName}`, rect.x + 16, rect.y + 28);
        }

        // 설명
        ctx.fillStyle = '#b0bec5';
        ctx.font = `13px ${UI.FONT_FAMILY}`;
        const desc = this.isFallback ? item.description : item.config.DESCRIPTION;
        ctx.fillText(desc, rect.x + 16, rect.y + 50);

        ctx.restore();
    }

    _getFallbackCard() {
        return {
            name: 'Treasure Reward',
            description: 'HP +30 회복, EXP +50 획득',
            config: { COLOR: '#ffd700' },
        };
    }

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
