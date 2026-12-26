import { BLOCK_IDS } from './BlockRegistry.js';

export const CHUNK_SIZE_X = 16;
export const CHUNK_SIZE_Y = 32;
export const CHUNK_SIZE_Z = 16;

export class Chunk {
    constructor(chunkX = 0, chunkZ = 0) {
        this.chunkX = chunkX;
        this.chunkZ = chunkZ;
        // 使用 Uint8Array 儲存 16 * 32 * 16 = 8192 個方塊 ID，效能與記憶體最佳
        this.blocks = new Uint8Array(CHUNK_SIZE_X * CHUNK_SIZE_Y * CHUNK_SIZE_Z);
    }

    // 將 3D 局部座標轉換為 1D 陣列索引
    _getIndex(x, y, z) {
        return x + z * CHUNK_SIZE_X + y * CHUNK_SIZE_X * CHUNK_SIZE_Z;
    }

    // 檢查座標是否在區塊範圍內
    isInBounds(x, y, z) {
        return (
            x >= 0 && x < CHUNK_SIZE_X &&
            y >= 0 && y < CHUNK_SIZE_Y &&
            z >= 0 && z < CHUNK_SIZE_Z
        );
    }

    getBlock(x, y, z) {
        if (!this.isInBounds(x, y, z)) {
            return BLOCK_IDS.AIR;
        }
        return this.blocks[this._getIndex(x, y, z)];
    }

    setBlock(x, y, z, blockId) {
        if (!this.isInBounds(x, y, z)) return;
        this.blocks[this._getIndex(x, y, z)] = blockId;
    }

    /**
     * 使用 Noise 生成簡易起伏地形
     */
    generateTerrain(noise) {
        const baseHeight = 8;
        const heightAmplitude = 10;
        const scale = 0.08;

        for (let x = 0; x < CHUNK_SIZE_X; x++) {
            for (let z = 0; z < CHUNK_SIZE_Z; z++) {
                const worldX = this.chunkX * CHUNK_SIZE_X + x;
                const worldZ = this.chunkZ * CHUNK_SIZE_Z + z;

                const n = noise.fbm2D(worldX * scale, worldZ * scale, 3);
                const surfaceY = Math.floor(baseHeight + n * heightAmplitude);

                for (let y = 0; y <= surfaceY && y < CHUNK_SIZE_Y; y++) {
                    if (y === surfaceY) {
                        this.setBlock(x, y, z, BLOCK_IDS.GRASS);
                    } else if (y >= surfaceY - 3) {
                        this.setBlock(x, y, z, BLOCK_IDS.DIRT);
                    } else {
                        this.setBlock(x, y, z, BLOCK_IDS.STONE);
                    }
                }
            }
        }
    }
}
