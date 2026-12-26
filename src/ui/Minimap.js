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
    constructor(world, radius = 24) {
        this.world = world;
        this.radius = radius; // 顯示半徑 (24 格 = 49x49 範圍)
        this.size = radius * 2 + 1;
        this.pixelScale = 3; // 每一格方塊佔 3x3 像素

        this.canvas = document.getElementById('minimap');
        if (this.canvas) {
            this.canvas.width = this.size * this.pixelScale;
            this.canvas.height = this.size * this.pixelScale;
            this.ctx = this.canvas.getContext('2d');
        }

        // 降低更新頻率 (每 0.1 秒重繪一次)，確保遊戲維持高 FPS
        this.updateTimer = 0;
    }

    _getTopBlock(wx, wz) {
        for (let y = CHUNK_SIZE_Y - 1; y >= 0; y--) {
            const id = this.world.getBlock(wx, y, wz);
            if (id !== BLOCK_IDS.AIR) return id;
        }
        return BLOCK_IDS.AIR;
    }

    update(deltaTime, playerPos, playerYaw, isVisible) {
        if (!this.canvas || !this.ctx) return;
        this.canvas.style.display = isVisible ? 'block' : 'none';
        if (!isVisible) return;

        this.updateTimer += deltaTime;
        if (this.updateTimer < 0.1) return;
        this.updateTimer = 0;

        const px = Math.floor(playerPos.x);
        const pz = Math.floor(playerPos.z);

        // 繪製地表俯視圖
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

        // 繪製中央玩家位置與方向箭頭
        const centerX = (this.radius + 0.5) * this.pixelScale;
        const centerZ = (this.radius + 0.5) * this.pixelScale;

        this.ctx.save();
        this.ctx.translate(centerX, centerZ);
        // Three.js 的 yaw = 0 朝向 -Z (地圖上方)
        this.ctx.rotate(-playerYaw);

        this.ctx.fillStyle = '#FF3B30';
        this.ctx.beginPath();
        this.ctx.moveTo(0, -6);
        this.ctx.lineTo(4, 5);
        this.ctx.lineTo(0, 2.5);
        this.ctx.lineTo(-4, 5);
        this.ctx.closePath();
        this.ctx.fill();

        this.ctx.strokeStyle = '#FFFFFF';
        this.ctx.lineWidth = 1;
        this.ctx.stroke();
        this.ctx.restore();
    }
}
