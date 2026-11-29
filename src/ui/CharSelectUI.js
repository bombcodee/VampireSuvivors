/**
 * 캐릭터 선택 UI (CharSelectUI)
 * - 게임 시작 전 캐릭터를 선택하는 화면
 * - 좌우 방향키 또는 1/2/3 키로 선택
 * - Enter 또는 Space로 확정
 * - 각 캐릭터의 일러스트(PORTRAIT)를 카드에 표시 (없으면 색깔 원으로 폴백)
 */
import { CHARACTERS } from '../data/config.js';
import { UI } from '../data/config.js';

export class CharSelectUI {
    constructor() {
        this._characterIds = Object.keys(CHARACTERS);
        this.selectedIndex = 0;

        // ===== 캐릭터 일러스트 미리 로딩 =====
        // 이 게임 최초의 이미지 에셋. new Image()로 비동기 로딩하고,
        // 완료되면 _loaded 플래그를 켠다. 실패하면 null로 두어 원형 폴백.
        this._portraits = {};   // { 캐릭터ID: { img, loaded } }
        for (const id of this._characterIds) {
            const path = CHARACTERS[id].PORTRAIT;
            if (!path) continue;
            const entry = { img: new Image(), loaded: false };
            entry.img.onload = () => { entry.loaded = true; };
            entry.img.onerror = () => { entry.loaded = false; entry.img = null; };
            entry.img.src = path;
            this._portraits[id] = entry;
        }
    }

    /**
     * 입력을 처리하고 선택된 캐릭터 ID를 반환한다
     * @param {Input} input
     * @returns {string|null} 선택 확정 시 캐릭터 ID, 아니면 null
     */
    update(input) {
        // 좌우 방향키로 선택 이동
        if (input.isKeyPressed('ArrowLeft') || input.isKeyPressed('KeyA')) {
            this.selectedIndex = (this.selectedIndex - 1 + this._characterIds.length) % this._characterIds.length;
        }
        if (input.isKeyPressed('ArrowRight') || input.isKeyPressed('KeyD')) {
            this.selectedIndex = (this.selectedIndex + 1) % this._characterIds.length;
        }

        // 숫자키로 직접 선택
        if (input.isKeyPressed('Digit1')) this.selectedIndex = 0;
        if (input.isKeyPressed('Digit2') && this._characterIds.length > 1) this.selectedIndex = 1;
        if (input.isKeyPressed('Digit3') && this._characterIds.length > 2) this.selectedIndex = 2;

        // Enter/Space로 확정
        if (input.isKeyPressed('Enter') || input.isKeyPressed('Space')) {
            return this._characterIds[this.selectedIndex];
        }

        return null;
    }

    /**
     * 캐릭터 선택 화면을 그린다
     */
    render(ctx, canvasWidth, canvasHeight) {
        // 배경
        ctx.fillStyle = '#1a1a2e';
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);

        const centerX = canvasWidth / 2;

        // 타이틀
        ctx.fillStyle = '#ffd54f';
        ctx.font = `bold 32px ${UI.FONT_FAMILY}`;
        ctx.textAlign = 'center';
        ctx.fillText('SELECT CHARACTER', centerX, 70);

        // 캐릭터 카드들 (일러스트가 들어가므로 세로로 길게)
        const cardWidth = 230;
        const cardHeight = 360;
        const gap = 40;
        const n = this._characterIds.length;
        const totalWidth = n * cardWidth + (n - 1) * gap;
        const startX = (canvasWidth - totalWidth) / 2;
        const cardY = 110;

        for (let i = 0; i < n; i++) {
            const id = this._characterIds[i];
            const charConfig = CHARACTERS[id];
            const x = startX + i * (cardWidth + gap);
            const isSelected = i === this.selectedIndex;

            this._renderCard(ctx, x, cardY, cardWidth, cardHeight, id, charConfig, i + 1, isSelected);
        }

        // 조작 안내
        ctx.fillStyle = '#78909c';
        ctx.font = `14px ${UI.FONT_FAMILY}`;
        ctx.textAlign = 'center';
        ctx.fillText('방향키 / 숫자키로 선택, ENTER로 확정', centerX, canvasHeight - 35);
    }

    _renderCard(ctx, x, y, w, h, id, charConfig, number, isSelected) {
        ctx.save();

        // 카드 배경
        if (isSelected) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
            ctx.strokeStyle = '#ffd54f';
            ctx.lineWidth = 3;
        } else {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
            ctx.strokeStyle = '#546e7a';
            ctx.lineWidth = 1;
        }
        ctx.fillRect(x, y, w, h);
        ctx.strokeRect(x, y, w, h);

        const cx = x + w / 2;

        // ===== 일러스트 영역 =====
        // 카드 상단에 일러스트. 이미지가 로딩됐으면 그리고, 아니면 색깔 원으로 폴백.
        const portraitPad = 6;
        const px = x + portraitPad;
        const py = y + portraitPad;
        const pw = w - portraitPad * 2;
        const ph = 240;   // 일러스트 높이

        const portrait = this._portraits[id];
        if (portrait && portrait.loaded && portrait.img) {
            // 영역 안으로만 그리도록 클립
            ctx.save();
            ctx.beginPath();
            ctx.rect(px, py, pw, ph);
            ctx.clip();
            this._drawImageCover(ctx, portrait.img, px, py, pw, ph, 0.0); // 상단(얼굴) 정렬
            ctx.restore();

            // 일러스트 하단 그라데이션 (글자 가독성)
            const grad = ctx.createLinearGradient(0, py + ph - 60, 0, py + ph);
            grad.addColorStop(0, 'rgba(26,26,46,0)');
            grad.addColorStop(1, 'rgba(26,26,46,0.85)');
            ctx.fillStyle = grad;
            ctx.fillRect(px, py + ph - 60, pw, 60);
        } else {
            // 폴백: 기존 색깔 원
            ctx.beginPath();
            ctx.arc(cx, py + ph / 2, 45, 0, Math.PI * 2);
            ctx.fillStyle = charConfig.COLOR;
            ctx.fill();
        }

        // 번호 뱃지 (좌상단)
        ctx.fillStyle = isSelected ? '#ffd54f' : '#b0bec5';
        ctx.font = `bold 16px ${UI.FONT_FAMILY}`;
        ctx.textAlign = 'left';
        ctx.fillText(`[${number}]`, x + 10, y + 26);

        // ===== 텍스트 영역 =====
        ctx.textAlign = 'center';
        let ty = py + ph + 30;

        // 이름
        ctx.fillStyle = isSelected ? '#ffffff' : '#b0bec5';
        ctx.font = `bold 22px ${UI.FONT_FAMILY}`;
        ctx.fillText(charConfig.NAME, cx, ty);
        ty += 26;

        // 특성
        ctx.fillStyle = isSelected ? '#69f0ae' : '#78909c';
        ctx.font = `15px ${UI.FONT_FAMILY}`;
        ctx.fillText(charConfig.DESCRIPTION, cx, ty);
        ty += 22;

        // 부제 (설정 한 줄) — 길면 줄바꿈
        if (charConfig.SUBTITLE) {
            ctx.fillStyle = '#78909c';
            ctx.font = `11px ${UI.FONT_FAMILY}`;
            this._fillWrappedText(ctx, charConfig.SUBTITLE, cx, ty, w - 20, 14);
        }

        // 선택됨 표시 (하단 삼각형)
        if (isSelected) {
            ctx.fillStyle = '#ffd54f';
            ctx.font = `14px ${UI.FONT_FAMILY}`;
            ctx.fillText('▲', cx, y + h - 8);
        }

        ctx.restore();
    }

    /**
     * 이미지를 지정 영역에 '꽉 채워서(cover)' 그린다 — 넘치는 부분은 잘림
     * @param {number} alignY - 세로 정렬 (0=상단, 0.5=중앙, 1=하단)
     */
    _drawImageCover(ctx, img, dx, dy, dw, dh, alignY = 0.5) {
        const imgRatio = img.width / img.height;
        const dstRatio = dw / dh;
        let sx, sy, sw, sh;
        if (imgRatio > dstRatio) {
            // 이미지가 더 넓음 → 좌우를 자름
            sh = img.height;
            sw = sh * dstRatio;
            sx = (img.width - sw) / 2;
            sy = 0;
        } else {
            // 이미지가 더 높음 → 위아래를 자름
            sw = img.width;
            sh = sw / dstRatio;
            sx = 0;
            sy = (img.height - sh) * alignY;
        }
        ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
    }

    /**
     * 긴 텍스트를 지정 폭에 맞춰 줄바꿈하여 그린다
     */
    _fillWrappedText(ctx, text, cx, startY, maxWidth, lineHeight) {
        const words = text.split(' ');
        let line = '';
        let y = startY;
        for (let i = 0; i < words.length; i++) {
            const test = line ? line + ' ' + words[i] : words[i];
            if (ctx.measureText(test).width > maxWidth && line) {
                ctx.fillText(line, cx, y);
                line = words[i];
                y += lineHeight;
            } else {
                line = test;
            }
        }
        if (line) ctx.fillText(line, cx, y);
    }
}
