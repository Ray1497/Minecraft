import { BLOCK_IDS } from '../world/BlockRegistry.js';
import { CHUNK_SIZE_Y } from '../world/Chunk.js';

const MAP_COLORS = {
    [BLOCK_IDS.AIR]: '#1E1E1E',
    [BLOCK_IDS.GRASS]: '#55A847',
    [BLOCK_IDS.DIRT]: '#866043',
    [BLOCK_IDS.STONE]: '#7D7D7D',
    [BLOCK_IDS.LOG]: '#6E4B2E',
    [BLOCK_IDS.LEAVES]: '#3B7A2A',
    [BLOCK_IDS.WATER]: '#2E8BC0',
    [BLOCK_IDS.LANTERN]: '#FFD966',
    [BLOCK_IDS.PLANKS]: '#B88B58',
    [BLOCK_IDS.GLASS]: '#A0D8EF'
};

export class Minimap {
    constructor(world, radius = 16) {
        this.world = world;
        this.radius = radius;
        this.size = radius * 2 + 1;
        this.pixelScale = 2;
        this.enabled = true;

        this.canvas = document.getElementById('minimap');
        if (this.canvas) {
            this.canvas.width = this.size * this.pixelScale;
            this.canvas.height = this.size * this.pixelScale;
            this.ctx = this.canvas.getContext('2d');
        }

        this.updateTimer = 0;

        window.addEventListener('keydown', (e) => {
            if (e.code === 'KeyM') {
                this.enabled = !this.enabled;
                if (this.canvas) {
                    this.canvas.style.display = this.enabled ? 'block' : 'none';
                }
            }
        });
    }

    _getTopBlock(wx, wz) {
        for (let y = CHUNK_SIZE_Y - 1; y >= 0; y--) {
            const id = this.world.getBlock(wx, y, wz);
            if (id !== BLOCK_IDS.AIR) return id;
        }
        return BLOCK_IDS.AIR;
    }

    update(deltaTime, playerPos, playerYaw, isLocked, entities = []) {
        if (!this.canvas || !this.ctx) return;
        const shouldShow = isLocked && this.enabled;
        this.canvas.style.display = shouldShow ? 'block' : 'none';
        if (!shouldShow) return;

        this.updateTimer += deltaTime;
        if (this.updateTimer < 0.1) return;
        this.updateTimer = 0;

        const px = Math.floor(playerPos.x);
        const pz = Math.floor(playerPos.z);

        // 1. 繪製地表俯視圖
        for (let dz = -this.radius; dz <= this.radius; dz++) {
            for (let dx = -this.radius; dx <= this.radius; dx++) {
                const blockId = this._getTopBlock(px + dx, pz + dz);
                this.ctx.fillStyle = MAP_COLORS[blockId] || '#000000';
                this.ctx.fillRect(
                    (dx + this.radius) * this.pixelScale,
                    (dz + this.radius) * this.pixelScale,
                    this.pixelScale,
                    this.pixelScale
                );
            }
        }

        // 2. 繪製範圍內的綿羊 (白色小圓點)
        for (const e of entities) {
            const dx = e.mesh.position.x - px;
            const dz = e.mesh.position.z - pz;
            if (Math.abs(dx) <= this.radius && Math.abs(dz) <= this.radius) {
                const mx = (dx + this.radius + 0.5) * this.pixelScale;
                const mz = (dz + this.radius + 0.5) * this.pixelScale;
                this.ctx.fillStyle = '#FFFFFF';
                this.ctx.beginPath();
                this.ctx.arc(mx, mz, 2, 0, Math.PI * 2);
                this.ctx.fill();
                this.ctx.strokeStyle = '#000000';
                this.ctx.lineWidth = 0.6;
                this.ctx.stroke();
            }
        }

        // 3. 繪製中央玩家位置與方向箭頭
        const centerX = (this.radius + 0.5) * this.pixelScale;
        const centerZ = (this.radius + 0.5) * this.pixelScale;

        this.ctx.save();
        this.ctx.translate(centerX, centerZ);
        this.ctx.rotate(-playerYaw);

        this.ctx.fillStyle = '#FF3B30';
        this.ctx.beginPath();
        this.ctx.moveTo(0, -4.5);
        this.ctx.lineTo(3, 3.5);
        this.ctx.lineTo(0, 1.8);
        this.ctx.lineTo(-3, 3.5);
        this.ctx.closePath();
        this.ctx.fill();

        this.ctx.strokeStyle = '#FFFFFF';
        this.ctx.lineWidth = 0.8;
        this.ctx.stroke();
        this.ctx.restore();
    }
}
