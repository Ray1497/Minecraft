import * as THREE from 'three';
import { CHUNK_SIZE_X, CHUNK_SIZE_Y, CHUNK_SIZE_Z } from './Chunk.js';
import { BLOCK_IDS, getBlockData } from './BlockRegistry.js';

const FACES = [
    { dir: [0, 1, 0],  textureKey: 'top',    light: 1.0,  corners: [{ pos: [0, 1, 1], uv: [0, 0] }, { pos: [1, 1, 1], uv: [1, 0] }, { pos: [1, 1, 0], uv: [1, 1] }, { pos: [0, 1, 0], uv: [0, 1] }] },
    { dir: [0, -1, 0], textureKey: 'bottom', light: 0.5,  corners: [{ pos: [0, 0, 0], uv: [0, 0] }, { pos: [1, 0, 0], uv: [1, 0] }, { pos: [1, 0, 1], uv: [1, 1] }, { pos: [0, 0, 1], uv: [0, 1] }] },
    { dir: [1, 0, 0],  textureKey: 'side',   light: 0.8,  corners: [{ pos: [1, 0, 1], uv: [0, 0] }, { pos: [1, 0, 0], uv: [1, 0] }, { pos: [1, 1, 0], uv: [1, 1] }, { pos: [1, 1, 1], uv: [0, 1] }] },
    { dir: [-1, 0, 0], textureKey: 'side',   light: 0.75, corners: [{ pos: [0, 0, 0], uv: [0, 0] }, { pos: [0, 0, 1], uv: [1, 0] }, { pos: [0, 1, 1], uv: [1, 1] }, { pos: [0, 1, 0], uv: [0, 1] }] },
    { dir: [0, 0, 1],  textureKey: 'side',   light: 0.9,  corners: [{ pos: [0, 0, 1], uv: [0, 0] }, { pos: [1, 0, 1], uv: [1, 0] }, { pos: [1, 1, 1], uv: [1, 1] }, { pos: [0, 1, 1], uv: [0, 1] }] },
    { dir: [0, 0, -1], textureKey: 'side',   light: 0.7,  corners: [{ pos: [1, 0, 0], uv: [0, 0] }, { pos: [0, 0, 0], uv: [1, 0] }, { pos: [0, 1, 0], uv: [1, 1] }, { pos: [1, 1, 0], uv: [0, 1] }] }
];

export class ChunkMesher {
    constructor(textureAtlas) {
        this.atlas = textureAtlas;
        this.solidMaterial = new THREE.MeshLambertMaterial({
            map: this.atlas.texture,
            vertexColors: true
        });
        this.waterMaterial = new THREE.MeshLambertMaterial({
            map: this.atlas.texture,
            vertexColors: true,
            transparent: true,
            opacity: 0.65,
            depthWrite: false
        });
    }

    _createBufferAccumulator() {
        return { positions: [], normals: [], uvs: [], colors: [], indices: [], vertexCount: 0 };
    }

    _toGeometry(acc) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(acc.positions, 3));
        geo.setAttribute('normal', new THREE.Float32BufferAttribute(acc.normals, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(acc.uvs, 2));
        geo.setAttribute('color', new THREE.Float32BufferAttribute(acc.colors, 3));
        geo.setIndex(acc.indices);
        return geo;
    }

    buildMesh(chunk) {
        const solid = this._createBufferAccumulator();
        const water = this._createBufferAccumulator();
        const lights = [];

        for (let y = 0; y < CHUNK_SIZE_Y; y++) {
            for (let z = 0; z < CHUNK_SIZE_Z; z++) {
                for (let x = 0; x < CHUNK_SIZE_X; x++) {
                    const blockId = chunk.getBlock(x, y, z);
                    if (blockId === BLOCK_IDS.AIR) continue;

                    const blockData = getBlockData(blockId);
                    const isWater = blockId === BLOCK_IDS.WATER;
                    const acc = isWater ? water : solid;

                    // 若為發光方塊（燈籠），記錄光源位置
                    if (blockData.emissive) {
                        lights.push({ x: x + 0.5, y: y + 0.5, z: z + 0.5 });
                    }

                    for (const face of FACES) {
                        const nx = x + face.dir[0];
                        const ny = y + face.dir[1];
                        const nz = z + face.dir[2];

                        const neighborId = chunk.getBlock(nx, ny, nz);
                        const neighborData = getBlockData(neighborId);

                        const shouldDraw = isWater
                            ? neighborId === BLOCK_IDS.AIR
                            : neighborData.transparent;

                        if (shouldDraw) {
                            const texIndex = blockData.textures[face.textureKey];
                            const { u0, v0, u1, v1 } = this.atlas.getUVs(texIndex);
                            // 燈籠本身不受暗面影響，維持明亮
                            const faceLight = blockData.emissive ? 1.5 : face.light;

                            for (const corner of face.corners) {
                                const yOffset = (isWater && corner.pos[1] === 1) ? -0.15 : 0;
                                acc.positions.push(
                                    x + corner.pos[0],
                                    y + corner.pos[1] + yOffset,
                                    z + corner.pos[2]
                                );
                                acc.normals.push(face.dir[0], face.dir[1], face.dir[2]);
                                acc.uvs.push(
                                    corner.uv[0] === 0 ? u0 : u1,
                                    corner.uv[1] === 0 ? v0 : v1
                                );
                                acc.colors.push(faceLight, faceLight, faceLight);
                            }

                            acc.indices.push(
                                acc.vertexCount, acc.vertexCount + 1, acc.vertexCount + 2,
                                acc.vertexCount, acc.vertexCount + 2, acc.vertexCount + 3
                            );
                            acc.vertexCount += 4;
                        }
                    }
                }
            }
        }

        const group = new THREE.Group();
        group.position.set(chunk.chunkX * CHUNK_SIZE_X, 0, chunk.chunkZ * CHUNK_SIZE_Z);

        const solidGeo = this._toGeometry(solid);
        const solidMesh = new THREE.Mesh(solidGeo, this.solidMaterial);
        group.add(solidMesh);

        if (water.vertexCount > 0) {
            const waterGeo = this._toGeometry(water);
            const waterMesh = new THREE.Mesh(waterGeo, this.waterMaterial);
            group.add(waterMesh);
        }

        // 加入燈籠的真實動態點光源
        for (const pos of lights) {
            const pointLight = new THREE.PointLight(0xFFD27D, 2.2, 12, 1.5);
            pointLight.position.set(pos.x, pos.y, pos.z);
            group.add(pointLight);
        }

        group.geometry = {
            dispose: () => {
                group.children.forEach((child) => {
                    if (child.geometry) child.geometry.dispose();
                });
            }
        };

        return group;
    }
}
