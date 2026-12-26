import { Engine } from './core/Engine.js';
import { InputManager } from './core/InputManager.js';
import { TextureAtlas } from './utils/TextureAtlas.js';
import { Noise } from './utils/Noise.js';
import { TerrainGen } from './world/TerrainGen.js';
import { ChunkMesher } from './world/ChunkMesher.js';
import { WorldManager } from './world/WorldManager.js';
import { PhysicsEngine } from './physics/PhysicsEngine.js';
import { Player } from './player/Player.js';
import { HUD } from './ui/HUD.js';

const engine = new Engine();
const input = new InputManager(engine.renderer.domElement);
const atlas = new TextureAtlas(16, 4);
const noise = new Noise(42);
const terrainGen = new TerrainGen(noise);
const mesher = new ChunkMesher(atlas);

// 設定視距半徑為 2 (同時載入周圍 5x5 = 25 個區塊，可依電腦效能調為 3)
const world = new WorldManager(engine.scene, terrainGen, mesher, 2);

const physics = new PhysicsEngine(world);
const hud = new HUD();
const player = new Player(engine.camera, input, world, physics, hud);

// 遊戲啟動前先載入玩家出生點周圍的區塊
world.updateChunks(player.position);

let lastTime = performance.now();

function animate(currentTime) {
    requestAnimationFrame(animate);

    const deltaTime = Math.min((currentTime - lastTime) / 1000, 0.05);
    lastTime = currentTime;

    player.update(deltaTime);
    world.updateChunks(player.position);
    hud.updateDebug(deltaTime, player.position, world.chunks.size);
    engine.render();
}

requestAnimationFrame(animate);
