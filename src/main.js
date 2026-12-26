import * as THREE from 'three';
import { Engine } from './core/Engine.js';
import { TextureAtlas } from './utils/TextureAtlas.js';
import { BLOCK_IDS, getBlockData } from './world/BlockRegistry.js';

// 初始化核心引擎與紋理圖集
const engine = new Engine();
const atlas = new TextureAtlas(16, 4);

/**
 * 根據 BlockID 與 TextureAtlas 建立一個正確映射各面 UV 的 3D 方塊
 */
function createVoxelCube(blockId) {
    const blockData = getBlockData(blockId);
    const geometry = new THREE.BoxGeometry(1, 1, 1);

    // Three.js BoxGeometry 的 6 個面順序固定為：
    // 0: +x (右), 1: -x (左), 2: +y (頂), 3: -y (底), 4: +z (前), 5: -z (後)
    const faceTextureIndices = [
        blockData.textures.side,   // 右
        blockData.textures.side,   // 左
        blockData.textures.top,    // 頂
        blockData.textures.bottom, // 底
        blockData.textures.side,   // 前
        blockData.textures.side    // 後
    ];

    const uvAttribute = geometry.attributes.uv;

    // 為每個面 (每面 4 個頂點) 重新指派圖集中的 UV 座標
    for (let face = 0; face < 6; face++) {
        const texIndex = faceTextureIndices[face];
        const { u0, v0, u1, v1 } = atlas.getUVs(texIndex);

        const vertexOffset = face * 4;
        // 每個面的頂點順序：左上 (u0, v1)、右上 (u1, v1)、左下 (u0, v0)、右下 (u1, v0)
        uvAttribute.setXY(vertexOffset + 0, u0, v1);
        uvAttribute.setXY(vertexOffset + 1, u1, v1);
        uvAttribute.setXY(vertexOffset + 2, u0, v0);
        uvAttribute.setXY(vertexOffset + 3, u1, v0);
    }

    uvAttribute.needsUpdate = true;

    const material = new THREE.MeshLambertMaterial({
        map: atlas.texture
    });

    return new THREE.Mesh(geometry, material);
}

// 生成草地方塊並加入場景
const grassBlock = createVoxelCube(BLOCK_IDS.GRASS);
engine.scene.add(grassBlock);

// 動畫主迴圈 (含 Delta Time 計算)
let lastTime = performance.now();

function animate(currentTime) {
    requestAnimationFrame(animate);

    const deltaTime = (currentTime - lastTime) / 1000;
    lastTime = currentTime;

    // 讓方塊緩慢旋轉
    grassBlock.rotation.y += 0.8 * deltaTime;
    grassBlock.rotation.x += 0.3 * deltaTime;

    engine.render();
}

requestAnimationFrame(animate);
