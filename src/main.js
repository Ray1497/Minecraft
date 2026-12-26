import { Engine } from './core/Engine.js';
import { InputManager } from './core/InputManager.js';
import { TextureAtlas } from './utils/TextureAtlas.js';
import { Noise } from './utils/Noise.js';
import { ChunkMesher } from './world/ChunkMesher.js';
import { WorldManager } from './world/WorldManager.js';
import { PhysicsEngine } from './physics/PhysicsEngine.js';
import { Player } from './player/Player.js';

// 1. 初始化基礎系統
const engine = new Engine();
const input = new InputManager(engine.renderer.domElement);
const atlas = new TextureAtlas(16, 4);
const noise = new Noise(42);
const mesher = new ChunkMesher(atlas);

// 2. 初始化世界並生成 2x2 個 Chunk (32x32 地形)
const world = new WorldManager(engine.scene, noise, mesher);
world.generateWorld(2);

// 3. 初始化物理引擎與第一人稱玩家
const physics = new PhysicsEngine(world);
const player = new Player(engine.camera, input, world, physics);

// 4. 遊戲主迴圈 (限制最大 deltaTime 避免分頁切換時穿模)
let lastTime = performance.now();

function animate(currentTime) {
    requestAnimationFrame(animate);

    const deltaTime = Math.min((currentTime - lastTime) / 1000, 0.05);
    lastTime = currentTime;

    player.update(deltaTime);
    engine.render();
}

requestAnimationFrame(animate);
