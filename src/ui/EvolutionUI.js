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
        this.selector = new CardSelector({ cardW: 248, cardH: 128, gapX: 16, centerYFrac: 0.58 });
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

        const titleY = Math.round(canvasHeight * 0.22);

        // 금색 타이틀 (크게) + 안내 (작게)
        ctx.fillStyle = '#ffd700';
        ctx.font = `bold 34px ${UI.FONT_FAMILY}`;
        ctx.textAlign = 'center';

        if (this.isFallback) {
            ctx.fillText('TREASURE CHEST!', canvasWidth / 2, titleY);
            ctx.fillStyle = '#9aa0a6';
            ctx.font = `12px ${UI.FONT_FAMILY}`;
            ctx.fillText('Enter · Space · 클릭  으로 받기', canvasWidth / 2, titleY + 26);
        } else {
            ctx.fillText('WEAPON EVOLUTION!', canvasWidth / 2, titleY);
            ctx.fillStyle = '#e8dca0';
            ctx.font = `13px ${UI.FONT_FAMILY}`;
            ctx.fillText('Choose a weapon to evolve', canvasWidth / 2, titleY + 24);
            ctx.fillStyle = '#9aa0a6';
            ctx.font = `11px ${UI.FONT_FAMILY}`;
            ctx.fillText('← → / A D  이동    Enter · Space  선택    1~9 바로선택', canvasWidth / 2, titleY + 42);
        }

        // 카드 그리기
        const items = this.isFallback ? [this._getFallbackCard()] : this.evolutions;
        const rects = this.selector.rects();
        for (let i = 0; i < items.length; i++) {
            this._drawCard(ctx, items[i], rects[i], i === this.selector.selected, i);
        }

        // 캐러셀일 때만 좌우 위치 표시
        if (this.selector.overflow) {
            ctx.fillStyle = '#d7c27a';
            ctx.font = `13px ${UI.FONT_FAMILY}`;
            ctx.textAlign = 'center';
            ctx.fillText(`◀  ${this.selector.selected + 1} / ${items.length}  ▶`, canvasWidth / 2, canvasHeight - 26);
        }
    }

    _drawCard(ctx, item, rect, isActive, index) {
        if (!item || !rect) return;
        const color = item.config?.COLOR || '#ffd700';
        ctx.save();

        // 배경 (금색 테마)
        ctx.fillStyle = isActive ? '#43350a' : '#241d06';
        this._roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 10);
        ctx.fill();

        if (isActive) { ctx.shadowColor = '#ffd700'; ctx.shadowBlur = 18; }
        ctx.strokeStyle = isActive ? '#ffd700' : '#7a6710';
        ctx.lineWidth = isActive ? 2.5 : 1;
        this._roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 10);
        ctx.stroke();
        ctx.shadowBlur = 0;

        // 상단 색상 바
        ctx.fillStyle = color;
        ctx.fillRect(rect.x + 3, rect.y + 3, rect.width - 6, 5);

        // 번호 뱃지
        const bx = rect.x + 20, by = rect.y + 30;
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath(); ctx.arc(bx, by, 11, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = color; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(bx, by, 11, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold 12px ${UI.FONT_FAMILY}`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(index + 1), bx, by + 1);
        ctx.textBaseline = 'alphabetic';

        // 이름 (진화는 "기본 → 진화" 2줄 허용)
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold 14px ${UI.FONT_FAMILY}`;
        ctx.textAlign = 'left';
        const nameText = this.isFallback
            ? item.name
            : `${item.baseWeapon?.name || '???'} → ${item.config.NAME}`;
        const nameLines = CardSelector.wrap(ctx, nameText, rect.width - 44, 2);
        let ny = by + 5;
        for (const l of nameLines) { ctx.fillText(l, rect.x + 38, ny); ny += 17; }

        // 설명
        ctx.fillStyle = '#c9b98a';
        ctx.font = `12px ${UI.FONT_FAMILY}`;
        const desc = this.isFallback ? item.description : item.config.DESCRIPTION;
        const lines = CardSelector.wrap(ctx, desc, rect.width - 28, 2);
        let ly = rect.y + (nameLines.length > 1 ? 82 : 66);
        for (const line of lines) { ctx.fillText(line, rect.x + 15, ly); ly += 17; }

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
