import * as THREE from 'three';
import { BLOCK_IDS } from './BlockRegistry.js';
import { CHUNK_SIZE_Y } from './Chunk.js';

export class EntityManager {
    constructor(scene, world, count = 8) {
        this.scene = scene;
        this.world = world;
        this.entities = [];
        this.count = count;

        // 共用材質減少資源消耗
        this.woolMat = new THREE.MeshLambertMaterial({ color: 0xF5F5F0 });
        this.skinMat = new THREE.MeshLambertMaterial({ color: 0x3A3A3A });
        this.legMat = new THREE.MeshLambertMaterial({ color: 0xC8B8A6 });
    }

    /**
     * 在玩家周圍的草地上隨機生成綿羊
     */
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
            if (id === BLOCK_IDS.WATER) return null; // 不生成在水面上
            if (id === BLOCK_IDS.GRASS || id === BLOCK_IDS.DIRT) {
                return y + 1;
            }
        }
        return null;
    }

    _createSheep(x, y, z) {
        const group = new THREE.Group();
        group.position.set(x, y, z);

        // 身體
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.55, 1.05), this.woolMat);
        body.position.set(0, 0.65, 0);
        group.add(body);

        // 頭部
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.42, 0.45), this.skinMat);
        head.position.set(0, 0.9, 0.62);
        group.add(head);

        // 頭頂小羊毛
        const hat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 0.48), this.woolMat);
        hat.position.set(0, 1.12, 0.6);
        group.add(hat);

        // 四隻腳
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
            speed: 1.2
        });
    }

    update(deltaTime) {
        for (const e of this.entities) {
            e.moveTimer -= deltaTime;

            // 每隔幾秒隨機決定「走動」或「發呆」並微調方向
            if (e.moveTimer <= 0) {
                e.isWalking = Math.random() > 0.35;
                e.yaw += (Math.random() - 0.5) * 2.2;
                e.moveTimer = e.isWalking ? (1.5 + Math.random() * 2.5) : (1.0 + Math.random() * 2.0);
            }

            if (e.isWalking) {
                const nextX = e.mesh.position.x + Math.sin(e.yaw) * e.speed * deltaTime;
                const nextZ = e.mesh.position.z + Math.cos(e.yaw) * e.speed * deltaTime;
                const groundY = this._getGroundY(Math.floor(nextX), Math.floor(nextZ));

                // 只能走在高度差 <= 1 的草地/泥土上，避免掉進水裡或瞬間爬懸崖
                if (groundY !== null && Math.abs(groundY - e.mesh.position.y) <= 1.1) {
                    e.mesh.position.x = nextX;
                    e.mesh.position.z = nextZ;
                    // 平滑貼合地形高度
                    e.mesh.position.y += (groundY - e.mesh.position.y) * Math.min(deltaTime * 8, 1);

                    // 腳部擺動動畫
                    e.walkPhase += deltaTime * 8;
                    const swing = Math.sin(e.walkPhase) * 0.45;
                    e.legs[0].rotation.x = swing;
                    e.legs[1].rotation.x = -swing;
                    e.legs[2].rotation.x = -swing;
                    e.legs[3].rotation.x = swing;
                } else {
                    // 遇到水或懸崖就轉頭
                    e.yaw += Math.PI * 0.7;
                }
            } else {
                // 停下來時腳部回正
                for (const leg of e.legs) {
                    leg.rotation.x *= 0.85;
                }
            }

            e.mesh.rotation.y = e.yaw;
        }
    }
}
