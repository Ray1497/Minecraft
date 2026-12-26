import { Chunk, CHUNK_SIZE_X, CHUNK_SIZE_Y, CHUNK_SIZE_Z } from './Chunk.js';
import { BLOCK_IDS } from './BlockRegistry.js';

export class WorldManager {
    constructor(scene, terrainGen, mesher) {
        this.scene = scene;
        this.terrainGen = terrainGen;
        this.mesher = mesher;

        this.chunks = new Map(); // key: "cx,cz" -> { chunk, mesh }
        this.meshes = [];        // 方便給 Raycaster 做射線檢測的陣列
    }

    _getChunkKey(cx, cz) {
        return `${cx},${cz}`;
    }

    generateWorld(chunkCount = 2) {
        for (let cx = 0; cx < chunkCount; cx++) {
            for (let cz = 0; cz < chunkCount; cz++) {
                const chunk = new Chunk(cx, cz);
                this.terrainGen.generateChunk(chunk);
                const mesh = this.mesher.buildMesh(chunk);

                this.scene.add(mesh);
                this.chunks.set(this._getChunkKey(cx, cz), { chunk, mesh });
                this.meshes.push(mesh);
            }
        }
    }

    // 重建指定 Chunk 的 Mesh
    _rebuildChunk(cx, cz) {
        const entry = this.chunks.get(this._getChunkKey(cx, cz));
        if (!entry) return;

        // 移除舊 Mesh 並釋放 GPU 記憶體
        this.scene.remove(entry.mesh);
        entry.mesh.geometry.dispose();
        this.meshes = this.meshes.filter((m) => m !== entry.mesh);

        // 建立新 Mesh
        const newMesh = this.mesher.buildMesh(entry.chunk);
        this.scene.add(newMesh);
        entry.mesh = newMesh;
        this.meshes.push(newMesh);
    }

    // 世界座標轉換為 Chunk 座標與局部座標
    _worldToChunk(wx, wy, wz) {
        const x = Math.floor(wx);
        const y = Math.floor(wy);
        const z = Math.floor(wz);

        const cx = Math.floor(x / CHUNK_SIZE_X);
        const cz = Math.floor(z / CHUNK_SIZE_Z);

        // 處理負數座標取餘數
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

        const entry = this.chunks.get(this._getChunkKey(cx, cz));
        if (!entry) return;

        entry.chunk.setBlock(lx, ly, lz, blockId);
        this._rebuildChunk(cx, cz);

        // 若修改在區塊邊緣，順便更新相鄰 Chunk 的網格避免破圖
        if (lx === 0) this._rebuildChunk(cx - 1, cz);
        if (lx === CHUNK_SIZE_X - 1) this._rebuildChunk(cx + 1, cz);
        if (lz === 0) this._rebuildChunk(cx, cz - 1);
        if (lz === CHUNK_SIZE_Z - 1) this._rebuildChunk(cx, cz + 1);
    }
}
