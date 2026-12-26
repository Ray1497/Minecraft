import { Chunk, CHUNK_SIZE_X, CHUNK_SIZE_Y, CHUNK_SIZE_Z } from './Chunk.js';
import { BLOCK_IDS } from './BlockRegistry.js';

export class WorldManager {
    constructor(scene, terrainGen, mesher, renderDistance = 2) {
        this.scene = scene;
        this.terrainGen = terrainGen;
        this.mesher = mesher;
        this.renderDistance = renderDistance; // 視距半徑 (2 = 5x5 區塊)

        this.chunks = new Map();      // 目前載入中的區塊: "cx,cz" -> { chunk, mesh }
        this.savedChunks = new Map(); // 曾經修改過的區塊資料備份: "cx,cz" -> Chunk
        this.meshes = [];             // 給 Raycaster 射線檢測用

        // 紀錄玩家上次所在的 Chunk 座標，只有跨區塊時才觸發更新
        this.lastPlayerChunkX = null;
        this.lastPlayerChunkZ = null;
    }

    _getChunkKey(cx, cz) {
        return `${cx},${cz}`;
    }

    /**
     * 根據玩家當前位置，動態載入新區塊並卸載遠處區塊
     */
    updateChunks(playerPos) {
        const pcx = Math.floor(playerPos.x / CHUNK_SIZE_X);
        const pcz = Math.floor(playerPos.z / CHUNK_SIZE_Z);

        // 若玩家還在同一個 Chunk 內，不需重新計算
        if (pcx === this.lastPlayerChunkX && pcz === this.lastPlayerChunkZ) {
            return;
        }
        this.lastPlayerChunkX = pcx;
        this.lastPlayerChunkZ = pcz;

        const neededKeys = new Set();

        // 1. 載入視距範圍內的區塊
        for (let dx = -this.renderDistance; dx <= this.renderDistance; dx++) {
            for (let dz = -this.renderDistance; dz <= this.renderDistance; dz++) {
                const cx = pcx + dx;
                const cz = pcz + dz;
                const key = this._getChunkKey(cx, cz);
                neededKeys.add(key);

                if (!this.chunks.has(key)) {
                    this._loadChunk(cx, cz);
                }
            }
        }

        // 2. 卸載超出視距的區塊 (釋放記憶體)
        for (const [key, entry] of this.chunks.entries()) {
            if (!neededKeys.has(key)) {
                this._unloadChunk(key, entry);
            }
        }
    }

    _loadChunk(cx, cz) {
        const key = this._getChunkKey(cx, cz);

        // 如果這個區塊曾經被玩家修改過，直接還原舊資料；否則重新用 TerrainGen 生成
        let chunk;
        if (this.savedChunks.has(key)) {
            chunk = this.savedChunks.get(key);
        } else {
            chunk = new Chunk(cx, cz);
            this.terrainGen.generateChunk(chunk);
        }

        const mesh = this.mesher.buildMesh(chunk);
        this.scene.add(mesh);
        this.chunks.set(key, { chunk, mesh });
        this.meshes.push(mesh);
    }

    _unloadChunk(key, entry) {
        this.scene.remove(entry.mesh);
        entry.mesh.geometry.dispose();
        this.meshes = this.meshes.filter((m) => m !== entry.mesh);
        this.chunks.delete(key);
    }

    // 重建指定 Chunk 的 Mesh
    _rebuildChunk(cx, cz) {
        const entry = this.chunks.get(this._getChunkKey(cx, cz));
        if (!entry) return;

        this.scene.remove(entry.mesh);
        entry.mesh.geometry.dispose();
        this.meshes = this.meshes.filter((m) => m !== entry.mesh);

        const newMesh = this.mesher.buildMesh(entry.chunk);
        this.scene.add(newMesh);
        entry.mesh = newMesh;
        this.meshes.push(newMesh);
    }

    // 世界座標轉換為 Chunk 座標與局部座標 (完整支援負數座標)
    _worldToChunk(wx, wy, wz) {
        const x = Math.floor(wx);
        const y = Math.floor(wy);
        const z = Math.floor(wz);

        const cx = Math.floor(x / CHUNK_SIZE_X);
        const cz = Math.floor(z / CHUNK_SIZE_Z);

        const lx = ((x % CHUNK_SIZE_X) + CHUNK_SIZE_X) % CHUNK_SIZE_X;
        const lz = ((z % CHUNK_SIZE_Z) + CHUNK_SIZE_Z) % CHUNK_SIZE_Z;

        return { cx, cz, lx, ly: y, lz };
    }

    getBlock(wx, wy, wz) {
        const { cx, cz, lx, ly, lz } = this._worldToChunk(wx, wy, wz);
        const entry = this.chunks.get(this._getChunkKey(cx, cz));
        if (!entry) return BLOCK_IDS.AIR;
        return entry.chunk.getBlock(lx, ly, lz);
    }

    setBlock(wx, wy, wz, blockId) {
        const { cx, cz, lx, ly, lz } = this._worldToChunk(wx, wy, wz);
        if (ly < 0 || ly >= CHUNK_SIZE_Y) return;

        const key = this._getChunkKey(cx, cz);
        const entry = this.chunks.get(key);
        if (!entry) return;

        entry.chunk.setBlock(lx, ly, lz, blockId);
        // 將修改過的區塊備份，確保走遠卸載再回來時建築依然存在
        this.savedChunks.set(key, entry.chunk);

        this._rebuildChunk(cx, cz);

        // 若修改在區塊邊緣，順便更新相鄰 Chunk 的網格避免破圖
        if (lx === 0) this._rebuildChunk(cx - 1, cz);
        if (lx === CHUNK_SIZE_X - 1) this._rebuildChunk(cx + 1, cz);
        if (lz === 0) this._rebuildChunk(cx, cz - 1);
        if (lz === CHUNK_SIZE_Z - 1) this._rebuildChunk(cx, cz + 1);
    }
}
