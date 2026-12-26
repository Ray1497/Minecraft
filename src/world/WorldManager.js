import { Chunk, CHUNK_SIZE_X, CHUNK_SIZE_Y, CHUNK_SIZE_Z } from './Chunk.js';
import { BLOCK_IDS } from './BlockRegistry.js';

const SAVE_KEY = 'voxel_engine_world_save_v1';

export class WorldManager {
    constructor(scene, terrainGen, mesher, renderDistance = 2) {
        this.scene = scene;
        this.terrainGen = terrainGen;
        this.mesher = mesher;
        this.renderDistance = renderDistance;

        this.chunks = new Map();
        this.savedChunks = new Map();
        this.meshes = [];

        this.lastPlayerChunkX = null;
        this.lastPlayerChunkZ = null;

        // 啟動時自動載入先前的存檔
        this.loadWorld();
    }

    _getChunkKey(cx, cz) {
        return `${cx},${cz}`;
    }

    saveWorld() {
        try {
            const payload = {};
            for (const [key, chunk] of this.savedChunks.entries()) {
                payload[key] = Array.from(chunk.blocks);
            }
            localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
            console.log(`世界已存檔！共記錄 ${this.savedChunks.size} 個修改過的區塊。`);
            return true;
        } catch (err) {
            console.warn('存檔失敗 (可能超過 LocalStorage 容量)：', err);
            return false;
        }
    }

    loadWorld() {
        try {
            const raw = localStorage.getItem(SAVE_KEY);
            if (!raw) return false;

            const payload = JSON.parse(raw);
            for (const [key, blocksArr] of Object.entries(payload)) {
                const [cx, cz] = key.split(',').map(Number);
                const chunk = new Chunk(cx, cz);
                chunk.blocks = new Uint8Array(blocksArr);
                this.savedChunks.set(key, chunk);
            }
            console.log(`已載入世界存檔！共還原 ${this.savedChunks.size} 個區塊。`);
            return true;
        } catch (err) {
            console.warn('讀取存檔失敗：', err);
            return false;
        }
    }

    clearSave() {
        localStorage.removeItem(SAVE_KEY);
        console.log('已清除世界存檔，請重新整理頁面以生成全新世界。');
    }

    updateChunks(playerPos) {
        const pcx = Math.floor(playerPos.x / CHUNK_SIZE_X);
        const pcz = Math.floor(playerPos.z / CHUNK_SIZE_Z);

        if (pcx === this.lastPlayerChunkX && pcz === this.lastPlayerChunkZ) {
            return;
        }
        this.lastPlayerChunkX = pcx;
        this.lastPlayerChunkZ = pcz;

        const neededKeys = new Set();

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

        for (const [key, entry] of this.chunks.entries()) {
            if (!neededKeys.has(key)) {
                this._unloadChunk(key, entry);
            }
        }
    }

    _loadChunk(cx, cz) {
        const key = this._getChunkKey(cx, cz);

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
        this.savedChunks.set(key, entry.chunk);

        this._rebuildChunk(cx, cz);

        if (lx === 0) this._rebuildChunk(cx - 1, cz);
        if (lx === CHUNK_SIZE_X - 1) this._rebuildChunk(cx + 1, cz);
        if (lz === 0) this._rebuildChunk(cx, cz - 1);
        if (lz === CHUNK_SIZE_Z - 1) this._rebuildChunk(cx, cz + 1);
    }
}
