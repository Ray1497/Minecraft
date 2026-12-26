import * as THREE from 'three';
import { CHUNK_SIZE_X, CHUNK_SIZE_Y, CHUNK_SIZE_Z } from './Chunk.js';
import { BLOCK_IDS, getBlockData } from './BlockRegistry.js';

// 定義方塊 6 個面的鄰居方向、頂點座標 (CCW 逆時針朝外)、UV 順序與光影係數
const FACES = [
    {
        // +Y 頂面 (Top)
        dir: [0, 1, 0],
        textureKey: 'top',
        light: 1.0,
        corners: [
            { pos: [0, 1, 1], uv: [0, 0] },
            { pos: [1, 1, 1], uv: [1, 0] },
            { pos: [1, 1, 0], uv: [1, 1] },
            { pos: [0, 1, 0], uv: [0, 1] }
        ]
    },
    {
        // -Y 底面 (Bottom)
        dir: [0, -1, 0],
        textureKey: 'bottom',
        light: 0.5,
        corners: [
            { pos: [0, 0, 0], uv: [0, 0] },
            { pos: [1, 0, 0], uv: [1, 0] },
            { pos: [1, 0, 1], uv: [1, 1] },
            { pos: [0, 0, 1], uv: [0, 1] }
        ]
    },
    {
        // +X 右面 (Right)
        dir: [1, 0, 0],
        textureKey: 'side',
        light: 0.8,
        corners: [
            { pos: [1, 0, 1], uv: [0, 0] },
            { pos: [1, 0, 0], uv: [1, 0] },
            { pos: [1, 1, 0], uv: [1, 1] },
            { pos: [1, 1, 1], uv: [0, 1] }
        ]
    },
    {
        // -X 左面 (Left)
        dir: [-1, 0, 0],
        textureKey: 'side',
        light: 0.75,
        corners: [
            { pos: [0, 0, 0], uv: [0, 0] },
            { pos: [0, 0, 1], uv: [1, 0] },
            { pos: [0, 1, 1], uv: [1, 1] },
            { pos: [0, 1, 0], uv: [0, 1] }
        ]
    },
    {
        // +Z 前面 (Front)
        dir: [0, 0, 1],
        textureKey: 'side',
        light: 0.9,
        corners: [
            { pos: [0, 0, 1], uv: [0, 0] },
            { pos: [1, 0, 1], uv: [1, 0] },
            { pos: [1, 1, 1], uv: [1, 1] },
            { pos: [0, 1, 1], uv: [0, 1] }
        ]
    },
    {
        // -Z 後面 (Back)
        dir: [0, 0, -1],
        textureKey: 'side',
        light: 0.7,
        corners: [
            { pos: [1, 0, 0], uv: [0, 0] },
            { pos: [0, 0, 0], uv: [1, 0] },
            { pos: [0, 1, 0], uv: [1, 1] },
            { pos: [1, 1, 0], uv: [0, 1] }
        ]
    }
];

export class ChunkMesher {
    constructor(textureAtlas) {
        this.atlas = textureAtlas;
        // 使用 MeshLambertMaterial 並啟用頂點顏色 (vertexColors)
        this.material = new THREE.MeshLambertMaterial({
            map: this.atlas.texture,
            vertexColors: true
        });
    }

    /**
     * 將一個 Chunk 轉換成單一最佳化後的 Three.js Mesh
     */
    buildMesh(chunk) {
        const positions = [];
        const normals = [];
        const uvs = [];
        const colors = [];
        const indices = [];

        let vertexCount = 0;

        for (let y = 0; y < CHUNK_SIZE_Y; y++) {
            for (let z = 0; z < CHUNK_SIZE_Z; z++) {
                for (let x = 0; x < CHUNK_SIZE_X; x++) {
                    const blockId = chunk.getBlock(x, y, z);
                    if (blockId === BLOCK_IDS.AIR) continue;

                    const blockData = getBlockData(blockId);

                    for (const face of FACES) {
                        const nx = x + face.dir[0];
                        const ny = y + face.dir[1];
                        const nz = z + face.dir[2];

                        // 【核心：面剔除 Face Culling】
                        // 只有當相鄰方塊是空氣/透明時，才生成這個面
                        const neighborId = chunk.getBlock(nx, ny, nz);
                        const neighborData = getBlockData(neighborId);

                        if (neighborData.transparent) {
                            const texIndex = blockData.textures[face.textureKey];
                            const { u0, v0, u1, v1 } = this.atlas.getUVs(texIndex);

                            // 加入該面的 4 個頂點
                            for (const corner of face.corners) {
                                positions.push(
                                    x + corner.pos[0],
                                    y + corner.pos[1],
                                    z + corner.pos[2]
                                );
                                normals.push(face.dir[0], face.dir[1], face.dir[2]);

                                // 對應 TextureAtlas 的 UV
                                const u = corner.uv[0] === 0 ? u0 : u1;
                                const v = corner.uv[1] === 0 ? v0 : v1;
                                uvs.push(u, v);

                                // 簡易面亮度 (RGB 相同)
                                const c = face.light;
                                colors.push(c, c, c);
                            }

                            // 2 個三角形組成一個正方形面 (0-1-2, 0-2-3)
                            indices.push(
                                vertexCount,
                                vertexCount + 1,
                                vertexCount + 2,
                                vertexCount,
                                vertexCount + 2,
                                vertexCount + 3
                            );
                            vertexCount += 4;
                        }
                    }
                }
            }
        }

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
        geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        geometry.setIndex(indices);

        const mesh = new THREE.Mesh(geometry, this.material);
        mesh.position.set(chunk.chunkX * CHUNK_SIZE_X, 0, chunk.chunkZ * CHUNK_SIZE_Z);
        return mesh;
    }
}
