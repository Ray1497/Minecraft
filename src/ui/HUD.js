import { BLOCK_IDS, getBlockData } from '../world/BlockRegistry.js';

const SLOT_COLORS = {
    [BLOCK_IDS.GRASS]: '#55A847',
    [BLOCK_IDS.DIRT]: '#866043',
    [BLOCK_IDS.STONE]: '#7D7D7D',
    [BLOCK_IDS.LOG]: '#6E4B2E',
    [BLOCK_IDS.LEAVES]: '#3B7A2A',
    [BLOCK_IDS.LANTERN]: '#FFD966',
    [BLOCK_IDS.PLANKS]: '#B88B58',
    [BLOCK_IDS.GLASS]: '#A0D8EF'
};

export class HUD {
    constructor() {
        this.hotbarSlots = [
            BLOCK_IDS.GRASS,
            BLOCK_IDS.DIRT,
            BLOCK_IDS.STONE,
            BLOCK_IDS.LOG,
            BLOCK_IDS.LEAVES,
            BLOCK_IDS.LANTERN,
            BLOCK_IDS.PLANKS,
            BLOCK_IDS.GLASS
        ];
        this.selectedIndex = 0;

        this.hotbarEl = document.getElementById('hotbar');
        this.debugEl = document.getElementById('debug-panel');
        this.statusEl = document.getElementById('status-bar');
        this.toastEl = document.getElementById('toast');
        this.toastTimer = null;

        this.debugVisible = false;
        this.frameCount = 0;
        this.fpsTime = 0;
        this.fps = 0;

        this._buildHotbar();
        window.addEventListener('keydown', (e) => {
            if (e.code === 'F3') {
                e.preventDefault();
                this.debugVisible = !this.debugVisible;
                if (this.debugEl) {
                    this.debugEl.style.display = this.debugVisible ? 'block' : 'none';
                }
            }
        });
    }

    _buildHotbar() {
        if (!this.hotbarEl) return;
        this.hotbarEl.innerHTML = '';

        this.hotbarSlots.forEach((blockId, idx) => {
            const slot = document.createElement('div');
            slot.className = 'hotbar-slot' + (idx === this.selectedIndex ? ' active' : '');
            const blockName = getBlockData(blockId).name;
            const color = SLOT_COLORS[blockId] || '#ffffff';
            slot.innerHTML = `
                <span class="slot-key">${idx + 1}</span>
                <div style="width:14px;height:14px;background:${color};border:1px solid rgba(0,0,0,0.4);border-radius:2px;margin-bottom:2px;"></div>
                <span style="font-size:11px;">${blockName}</span>
            `;
            slot.style.flexDirection = 'column';
            this.hotbarEl.appendChild(slot);
        });
    }

    selectSlot(index) {
        this.selectedIndex = (index + this.hotbarSlots.length) % this.hotbarSlots.length;
        const slots = this.hotbarEl?.querySelectorAll('.hotbar-slot') || [];
        slots.forEach((el, i) => {
            el.classList.toggle('active', i === this.selectedIndex);
        });
        return this.hotbarSlots[this.selectedIndex];
    }

    /**
     * 顯示底部浮動提示訊息
     */
    showToast(message, duration = 2000) {
        if (!this.toastEl) return;
        this.toastEl.textContent = message;
        this.toastEl.classList.add('show');

        clearTimeout(this.toastTimer);
        this.toastTimer = setTimeout(() => {
            this.toastEl.classList.remove('show');
        }, duration);
    }

    /**
     * 更新左上角即時世界狀態列 (時間、天氣、飛行/步行模式)
     */
    updateStatus(timeOfDay, isRaining, isFlying, isLocked) {
        if (!this.statusEl) return;
        this.statusEl.style.display = isLocked ? 'flex' : 'none';
        if (!isLocked) return;

        // 將 0~1 的日夜進度換算為 24 小時制 (0.25 ≈ 12:00 正午)
        const totalHours = (timeOfDay * 24 + 6) % 24;
        const hh = Math.floor(totalHours).toString().padStart(2, '0');
        const mm = Math.floor((totalHours % 1) * 60).toString().padStart(2, '0');

        const isNight = totalHours < 6 || totalHours >= 19;
        const isSunset = (totalHours >= 17 && totalHours < 19) || (totalHours >= 5 && totalHours < 6.5);

        let icon = '☀️';
        let period = '白天';
        if (isRaining) {
            icon = '🌧️';
            period = isNight ? '雨夜' : '雨天';
        } else if (isNight) {
            icon = '🌙';
            period = '夜晚';
        } else if (isSunset) {
            icon = '🌇';
            period = '黃昏';
        }

        const modeBadge = isFlying
            ? `<span class="status-badge" style="background:rgba(56,189,248,0.35);">🦅 飛行</span>`
            : `<span class="status-badge">🚶 步行</span>`;

        this.statusEl.innerHTML = `<span>${icon} ${period} ${hh}:${mm}</span>${modeBadge}`;
    }

    updateDebug(deltaTime, playerPos, chunkCount) {
        if (!this.debugVisible || !this.debugEl) return;

        this.frameCount++;
        this.fpsTime += deltaTime;
        if (this.fpsTime >= 0.5) {
            this.fps = Math.round(this.frameCount / this.fpsTime);
            this.frameCount = 0;
            this.fpsTime = 0;
        }

        this.debugEl.textContent =
            `FPS: ${this.fps}\n` +
            `XYZ: ${playerPos.x.toFixed(1)} / ${playerPos.y.toFixed(1)} / ${playerPos.z.toFixed(1)}\n` +
            `Chunks: ${chunkCount}`;
    }
}
