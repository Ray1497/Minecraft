import * as THREE from 'three';
import { BLOCK_IDS } from './BlockRegistry.js';
import { CHUNK_SIZE_Y } from './Chunk.js';

export class EntityManager {
    constructor(scene, world, count = 8) {
        this.scene = scene;
        this.world = world;
        this.entities = [];
        this.count = count;

        this.woolMat = new THREE.MeshLambertMaterial({ color: 0xF5F5F0 });
        this.skinMat = new THREE.MeshLambertMaterial({ color: 0x3A3A3A });
        this.legMat = new THREE.MeshLambertMaterial({ color: 0xC8B8A6 });
    }

    spawnInitial(playerPos) {
        let spawned = 0;
        let attempts = 0;

        while (spawned < this.count && attempts < 80) {
            attempts++;
            const rx = Math.floor(playerPos.x + (Math.random() - 0.5) * 32);
            const rz = Math.floor(playerPos.z + (Math.random() - 0.5) * 32);
            const groundY = this._getGroundY(rx, rz);

            if (groundY !== null) {
                this._createSheep(rx + 0.5, groundY, rz + 0.5);
                spawned++;
            }
        }
    }

    _getGroundY(wx, wz) {
        for (let y = CHUNK_SIZE_Y - 1; y >= 0; y--) {
            const id = this.world.getBlock(wx, y, wz);
            if (id === BLOCK_IDS.WATER) return null;
            if (id === BLOCK_IDS.GRASS || id === BLOCK_IDS.DIRT || id === BLOCK_IDS.PLANKS) {
                return y + 1;
            }
        }
        return null;
    }

    _createSheep(x, y, z) {
        const group = new THREE.Group();
        group.position.set(x, y, z);

        const body = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.55, 1.05), this.woolMat);
        body.position.set(0, 0.65, 0);
        group.add(body);

        const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.42, 0.45), this.skinMat);
        head.position.set(0, 0.9, 0.62);
        group.add(head);

        const hat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 0.48), this.woolMat);
        hat.position.set(0, 1.12, 0.6);
        group.add(hat);

        const legGeo = new THREE.BoxGeometry(0.18, 0.4, 0.18);
        const legOffsets = [
            [-0.22, 0.2, 0.34],
            [0.22, 0.2, 0.34],
            [-0.22, 0.2, -0.34],
            [0.22, 0.2, -0.34]
        ];
        const legs = legOffsets.map(([lx, ly, lz]) => {
            const leg = new THREE.Mesh(legGeo, this.legMat);
            leg.position.set(lx, ly, lz);
            group.add(leg);
            return leg;
        });

        this.scene.add(group);
        this.entities.push({
            mesh: group,
            legs,
            yaw: Math.random() * Math.PI * 2,
            moveTimer: Math.random() * 2 + 1,
            isWalking: Math.random() > 0.4,
            walkPhase: 0,
            speed: 1.3
        });
    }

    update(deltaTime, playerPos = null, selectedBlockId = null) {
        const holdingFood =
            selectedBlockId === BLOCK_IDS.GRASS ||
            selectedBlockId === BLOCK_IDS.LEAVES;

        for (const e of this.entities) {
            let followingPlayer = false;

            // 若玩家手持草地或樹葉且距離小於 10 格，綿羊會被吸引靠近
            if (playerPos && holdingFood) {
                const dx = playerPos.x - e.mesh.position.x;
                const dz = playerPos.z - e.mesh.position.z;
                const dist = Math.hypot(dx, dz);

                if (dist < 10) {
                    e.yaw = Math.atan2(dx, dz);
                    followingPlayer = true;
                    e.isWalking = dist > 2.2; // 走到玩家面前就停下來
                }
            }

            if (!followingPlayer) {
                e.moveTimer -= deltaTime;
                if (e.moveTimer <= 0) {
                    e.isWalking = Math.random() > 0.35;
                    e.yaw += (Math.random() - 0.5) * 2.2;
                    e.moveTimer = e.isWalking ? (1.5 + Math.random() * 2.5) : (1.0 + Math.random() * 2.0);
                }
            }

            if (e.isWalking) {
                const moveSpeed = followingPlayer ? e.speed * 1.45 : e.speed;
                const nextX = e.mesh.position.x + Math.sin(e.yaw) * moveSpeed * deltaTime;
                const nextZ = e.mesh.position.z + Math.cos(e.yaw) * moveSpeed * deltaTime;
                const groundY = this._getGroundY(Math.floor(nextX), Math.floor(nextZ));

                if (groundY !== null && Math.abs(groundY - e.mesh.position.y) <= 1.1) {
                    e.mesh.position.x = nextX;
                    e.mesh.position.z = nextZ;
                    e.mesh.position.y += (groundY - e.mesh.position.y) * Math.min(deltaTime * 8, 1);

                    e.walkPhase += deltaTime * (followingPlayer ? 11 : 8);
                    const swing = Math.sin(e.walkPhase) * 0.45;
                    e.legs[0].rotation.x = swing;
                    e.legs[1].rotation.x = -swing;
                    e.legs[2].rotation.x = -swing;
                    e.legs[3].rotation.x = swing;
                } else if (!followingPlayer) {
                    e.yaw += Math.PI * 0.7;
                }
            } else {
                for (const leg of e.legs) {
                    leg.rotation.x *= 0.85;
                }
            }

            e.mesh.rotation.y = e.yaw;
        }
    }
}
