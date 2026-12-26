import { Engine } from './core/Engine.js';
import { InputManager } from './core/InputManager.js';
import { TextureAtlas } from './utils/TextureAtlas.js';
import { SoundManager } from './utils/SoundManager.js';
import { ParticleSystem } from './utils/ParticleSystem.js';
import { WeatherSystem } from './utils/WeatherSystem.js';
import { Noise } from './utils/Noise.js';
import { BLOCK_IDS } from './world/BlockRegistry.js';
import { TerrainGen } from './world/TerrainGen.js';
import { ChunkMesher } from './world/ChunkMesher.js';
import { WorldManager } from './world/WorldManager.js';
import { EntityManager } from './world/EntityManager.js';
import { PhysicsEngine } from './physics/PhysicsEngine.js';
import { Player } from './player/Player.js';
import { HUD } from './ui/HUD.js';
import { Minimap } from './ui/Minimap.js';
import { NetworkManager } from './network/NetworkManager.js';

const engine = new Engine();
const input = new InputManager(engine.renderer.domElement);
const atlas = new TextureAtlas(16, 4);
const sound = new SoundManager();
const particles = new ParticleSystem(engine.scene);
const weather = new WeatherSystem(engine.scene, 450);
const noise = new Noise(42);
const terrainGen = new TerrainGen(noise);
const mesher = new ChunkMesher(atlas);

const world = new WorldManager(engine.scene, terrainGen, mesher, 2);
const physics = new PhysicsEngine(world);
const hud = new HUD();
const player = new Player(engine.camera, input, world, physics, hud, sound, particles, atlas);
const minimap = new Minimap(world, 16);

const network = new NetworkManager(engine.scene, world, hud);

const nameDisplayEl = document.getElementById('player-name-display');
if (nameDisplayEl) {
    nameDisplayEl.textContent = `玩家：${network.playerName}`;
}

const roomInput = document.getElementById('room-code-input');
const urlRoom = new URLSearchParams(window.location.search).get('room');
if (urlRoom && roomInput) {
    roomInput.value = urlRoom;
}

document.getElementById('btn-host-room')?.addEventListener('click', (e) => {
    e.stopPropagation();
    network.createRoom(roomInput?.value || 'main');
});
document.getElementById('btn-join-room')?.addEventListener('click', (e) => {
    e.stopPropagation();
    network.joinRoom(roomInput?.value || 'main');
});

player.onBlockChange = (x, y, z, blockId) => {
    network.broadcastBlockChange(x, y, z, blockId);
};

world.updateChunks(player.position);

const entities = new EntityManager(engine.scene, world, 8);
entities.spawnInitial(player.position);

function buildCabinInFrontOfPlayer() {
    const forwardX = -Math.sin(player.yaw);
    const forwardZ = -Math.cos(player.yaw);

    const originX = Math.floor(player.position.x + forwardX * 6) - 2;
    const originY = Math.floor(player.position.y);
    const originZ = Math.floor(player.position.z + forwardZ * 6) - 2;

    const size = 5;
    const height = 4;

    const placeSynced = (wx, wy, wz, blockId) => {
        world.setBlock(wx, wy, wz, blockId);
        network.broadcastBlockChange(wx, wy, wz, blockId);
    };

    for (let dx = 0; dx < size; dx++) {
        for (let dz = 0; dz < size; dz++) {
            const wx = originX + dx;
            const wz = originZ + dz;

            placeSynced(wx, originY - 1, wz, BLOCK_IDS.STONE);
            placeSynced(wx, originY, wz, BLOCK_IDS.PLANKS);

            const isEdgeX = dx === 0 || dx === size - 1;
            const isEdgeZ = dz === 0 || dz === size - 1;
            const isCorner = isEdgeX && isEdgeZ;

            for (let dy = 1; dy <= height; dy++) {
                const wy = originY + dy;

                if (dy === height) {
                    const roofBlock = (isEdgeX || isEdgeZ) ? BLOCK_IDS.LOG : BLOCK_IDS.PLANKS;
                    placeSynced(wx, wy, wz, roofBlock);
                } else if (isCorner) {
                    placeSynced(wx, wy, wz, BLOCK_IDS.LOG);
                } else if (isEdgeX || isEdgeZ) {
                    const isDoor = dz === 0 && dx === 2 && (dy === 1 || dy === 2);
                    const isWindow = dy === 2 && (dx === 2 || dz === 2) && !isDoor;

                    if (isDoor) {
                        placeSynced(wx, wy, wz, BLOCK_IDS.AIR);
                    } else if (isWindow) {
                        placeSynced(wx, wy, wz, BLOCK_IDS.GLASS);
                    } else {
                        placeSynced(wx, wy, wz, BLOCK_IDS.PLANKS);
                    }
                } else {
                    placeSynced(wx, wy, wz, BLOCK_IDS.AIR);
                }
            }
        }
    }

    placeSynced(originX + 1, originY + 1, originZ + 1, BLOCK_IDS.LANTERN);
    placeSynced(originX + 3, originY + 1, originZ + 3, BLOCK_IDS.LANTERN);

    sound.playPlace();
    particles.spawnBlockBurst(originX + 2, originY + 2, originZ + 2, BLOCK_IDS.PLANKS, 16);
    hud.showToast('🏠 小木屋建造完成！');
}

window.addEventListener('keydown', (e) => {
    if (e.code === 'F5') {
        e.preventDefault();
        const ok = world.saveWorld();
        hud.showToast(ok ? '💾 世界已手動存檔' : '⚠️ 存檔失敗');
    } else if (e.code === 'F7') {
        e.preventDefault();
        world.exportWorld();
        hud.showToast('📤 已下載世界備份 (.json)');
    } else if (e.code === 'F8') {
        e.preventDefault();
        world.importWorld(() => {
            world.updateChunks(player.position);
            hud.showToast('📥 世界存檔匯入成功！');
        });
    } else if (e.code === 'F9') {
        e.preventDefault();
        world.clearSave();
        hud.showToast('🗑️ 已清除存檔（重整後重置世界）');
    } else if (e.code === 'KeyT') {
        engine.timeOfDay = (engine.timeOfDay + 0.25) % 1;
        hud.showToast('⏩ 已快轉時間');
    } else if (e.code === 'KeyR') {
        const raining = weather.toggleRain();
        sound.setRainSound(raining);
        hud.showToast(raining ? '🌧️ 開始下雨了' : '☀️ 天氣轉為晴天');
    } else if (e.code === 'KeyF') {
        setTimeout(() => {
            hud.showToast(player.isFlying ? '🦅 飛行模式：開啟' : '🚶 飛行模式：關閉');
        }, 0);
    } else if (e.code === 'KeyM') {
        setTimeout(() => {
            hud.showToast(minimap.enabled ? '🗺️ 小地圖：顯示' : '🗺️ 小地圖：隱藏');
        }, 0);
    } else if (e.code === 'KeyB' && input.isLocked) {
        buildCabinInFrontOfPlayer();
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
    entities.update(deltaTime, player.position, player.selectedBlockId);
    particles.update(deltaTime);
    weather.update(deltaTime, player.position);
    network.update(deltaTime, player.position, player.yaw);
    engine.updateDayNight(deltaTime, player.position, player.isEyeUnderwater(), weather.isRaining);
    hud.updateStatus(engine.timeOfDay, weather.isRaining, player.isFlying, input.isLocked);
    hud.updateDebug(deltaTime, player.position, world.chunks.size);
    minimap.update(deltaTime, player.position, player.yaw, input.isLocked, entities.entities);
    engine.render();
}

requestAnimationFrame(animate);
