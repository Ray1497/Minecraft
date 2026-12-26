import { Engine } from './core/Engine.js';
import { InputManager } from './core/InputManager.js';
import { TextureAtlas } from './utils/TextureAtlas.js';
import { SoundManager } from './utils/SoundManager.js';
import { ParticleSystem } from './utils/ParticleSystem.js';
import { Noise } from './utils/Noise.js';
import { TerrainGen } from './world/TerrainGen.js';
import { ChunkMesher } from './world/ChunkMesher.js';
import { WorldManager } from './world/WorldManager.js';
import { PhysicsEngine } from './physics/PhysicsEngine.js';
import { Player } from './player/Player.js';
import { HUD } from './ui/HUD.js';
import { Minimap } from './ui/Minimap.js';

const engine = new Engine();
const input = new InputManager(engine.renderer.domElement);
const atlas = new TextureAtlas(16, 4);
const sound = new SoundManager();
const particles = new ParticleSystem(engine.scene);
const noise = new Noise(42);
const terrainGen = new TerrainGen(noise);
const mesher = new ChunkMesher(atlas);

const world = new WorldManager(engine.scene, terrainGen, mesher, 2);
const physics = new PhysicsEngine(world);
const hud = new HUD();
const player = new Player(engine.camera, input, world, physics, hud, sound, particles, atlas);
const minimap = new Minimap(world, 16);

world.updateChunks(player.position);

window.addEventListener('keydown', (e) => {
    if (e.code === 'F5') {
        e.preventDefault();
        world.saveWorld();
    } else if (e.code === 'F9') {
        e.preventDefault();
        world.clearSave();
    } else if (e.code === 'KeyT') {
        engine.timeOfDay = (engine.timeOfDay + 0.25) % 1;
    }
});

setInterval(() => {
    if (world.savedChunks.size > 0) {
        world.saveWorld();
    }
}, 30000);

let lastTime = performance.now();

function animate(currentTime) {
    requestAnimationFrame(animate);

    const deltaTime = Math.min((currentTime - lastTime) / 1000, 0.05);
    lastTime = currentTime;

    player.update(deltaTime);
    world.updateChunks(player.position);
    particles.update(deltaTime);
    engine.updateDayNight(deltaTime, player.position, player.isEyeUnderwater());
    hud.updateDebug(deltaTime, player.position, world.chunks.size);
    minimap.update(deltaTime, player.position, player.yaw, input.isLocked);
    engine.render();
}

requestAnimationFrame(animate);
