import { Engine } from './core/Engine.js';
import { TextureAtlas } from './utils/TextureAtlas.js';
import { Noise } from './utils/Noise.js';
import { Chunk } from './world/Chunk.js';
import { ChunkMesher } from './world/ChunkMesher.js';

// 1. 初始化引擎與工具
const engine = new Engine();
const atlas = new TextureAtlas(16, 4);
const noise = new Noise(42); // 修改這個數字可以換不同地形種子碼！
const mesher = new ChunkMesher(atlas);

// 2. 生成 2x2 個 Chunk (32x32 範圍的起伏地形)
const chunkRadius = 1; // 會產生 (-1..0) 共 2x2，或調整為 2 產生 4x4
for (let cx = 0; cx < 2; cx++) {
    for (let cz = 0; cz < 2; cz++) {
        const chunk = new Chunk(cx, cz);
        chunk.generateTerrain(noise);

        const chunkMesh = mesher.buildMesh(chunk);
        engine.scene.add(chunkMesh);
    }
}

// 調整相機目標至 2x2 地形的正中央
engine.controls.target.set(16, 10, 16);
engine.camera.position.set(42, 32, 42);

// 3. 遊戲主迴圈
function animate() {
    requestAnimationFrame(animate);
    engine.render();
}

requestAnimationFrame(animate);
