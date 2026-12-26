import { BLOCK_IDS } from './BlockRegistry.js';
import { CHUNK_SIZE_X, CHUNK_SIZE_Y, CHUNK_SIZE_Z } from './Chunk.js';

export class TerrainGen {
    constructor(noise) {
        this.noise = noise;
    }

    generateChunk(chunk) {
        const baseHeight = 8;
        const heightAmplitude = 10;
        const scale = 0.08;

        for (let x = 0; x < CHUNK_SIZE_X; x++) {
            for (let z = 0; z < CHUNK_SIZE_Z; z++) {
                const worldX = chunk.chunkX * CHUNK_SIZE_X + x;
                const worldZ = chunk.chunkZ * CHUNK_SIZE_Z + z;

                const n = this.noise.fbm2D(worldX * scale, worldZ * scale, 3);
                const surfaceY = Math.floor(baseHeight + n * heightAmplitude);

                for (let y = 0; y <= surfaceY && y < CHUNK_SIZE_Y; y++) {
                    if (y === surfaceY) {
                        chunk.setBlock(x, y, z, BLOCK_IDS.GRASS);
                    } else if (y >= surfaceY - 3) {
                        chunk.setBlock(x, y, z, BLOCK_IDS.DIRT);
                    } else {
                        chunk.setBlock(x, y, z, BLOCK_IDS.STONE);
                    }
                }

                // 在區塊內側留 2 格邊距，隨機生成樹木 (約 2.5% 機率)
                const isInside = x >= 2 && x <= CHUNK_SIZE_X - 3 && z >= 2 && z <= CHUNK_SIZE_Z - 3;
                if (isInside && surfaceY + 7 < CHUNK_SIZE_Y) {
                    const treeHash = this.noise._hash(worldX * 3.1, worldZ * 7.3);
                    if (treeHash > 0.975) {
                        this._placeTree(chunk, x, surfaceY + 1, z);
                    }
                }
            }
        }
    }

    _placeTree(chunk, x, baseY, z) {
        const trunkHeight = 4 + Math.floor(Math.random() * 2); // 4~5 格高

        // 1. 生成樹幹
        for (let y = 0; y < trunkHeight; y++) {
            chunk.setBlock(x, baseY + y, z, BLOCK_IDS.LOG);
        }

        // 2. 生成樹冠 (三層立體樹葉)
        const leafStartY = baseY + trunkHeight - 2;
        for (let dy = 0; dy <= 2; dy++) {
            const radius = dy === 2 ? 1 : 2;
            const ly = leafStartY + dy;

            for (let dx = -radius; dx <= radius; dx++) {
                for (let dz = -radius; dz <= radius; dz++) {
                    // 去掉角落讓樹冠更圓潤
                    if (Math.abs(dx) === radius && Math.abs(dz) === radius && Math.random() > 0.4) {
                        continue;
                    }
                    // 不覆蓋樹幹本身
                    if (dx === 0 && dz === 0 && ly < baseY + trunkHeight) {
                        continue;
                    }
                    chunk.setBlock(x + dx, ly, z + dz, BLOCK_IDS.LEAVES);
                }
            }
        }
        // 頂端再加一格樹葉
        chunk.setBlock(x, leafStartY + 3, z, BLOCK_IDS.LEAVES);
    }
}
