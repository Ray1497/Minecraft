import { BLOCK_IDS, getBlockData } from '../world/BlockRegistry.js';

export class HUD {
    constructor() {
        this.hotbarSlots = [
            BLOCK_IDS.GRASS,
            BLOCK_IDS.DIRT,
            BLOCK_IDS.STONE,
            BLOCK_IDS.LOG,
            BLOCK_IDS.LEAVES
        ];
        this.selectedIndex = 0;

        this.hotbarEl = document.getElementById('hotbar');
        this.debugEl = document.getElementById('debug-panel');
        this.debugVisible = false;

        // FPS 計算用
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
            slot.innerHTML = `<span class="slot-key">${idx + 1}</span>${blockName}`;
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
