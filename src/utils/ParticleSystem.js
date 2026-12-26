import * as THREE from 'three';
import { BLOCK_IDS } from '../world/BlockRegistry.js';

// 各方塊對應的粒子代表色
const BLOCK_COLORS = {
    [BLOCK_IDS.GRASS]: 0x55A847,
    [BLOCK_IDS.DIRT]: 0x866043,
    [BLOCK_IDS.STONE]: 0x7D7D7D,
    [BLOCK_IDS.LOG]: 0x6E4B2E,
    [BLOCK_IDS.LEAVES]: 0x3B7A2A,
    [BLOCK_IDS.WATER]: 0x2E8BC0
};

export class ParticleSystem {
    constructor(scene) {
        this.scene = scene;
        this.particles = [];
        this.sharedGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
        this.gravity = 18.0;
    }

    /**
     * 在指定方塊座標噴出碎片粒子
     */
    spawnBlockBurst(x, y, z, blockId, count = 10) {
        const color = BLOCK_COLORS[blockId] ?? 0xCCCCCC;
        const mat = new THREE.MeshLambertMaterial({ color });

        for (let i = 0; i < count; i++) {
            const mesh = new THREE.Mesh(this.sharedGeo, mat);
            mesh.position.set(
                x + 0.5 + (Math.random() - 0.5) * 0.6,
                y + 0.5 + (Math.random() - 0.5) * 0.6,
                z + 0.5 + (Math.random() - 0.5) * 0.6
            );

            const velocity = new THREE.Vector3(
                (Math.random() - 0.5) * 5.0,
                Math.random() * 4.5 + 1.5,
                (Math.random() - 0.5) * 5.0
            );

            this.scene.add(mesh);
            this.particles.push({
                mesh,
                mat,
                velocity,
                life: 0.45 + Math.random() * 0.25
            });
        }
    }

    update(deltaTime) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.life -= deltaTime;

            if (p.life <= 0) {
                this.scene.remove(p.mesh);
                this.particles.splice(i, 1);
                continue;
            }

            p.velocity.y -= this.gravity * deltaTime;
            p.mesh.position.addScaledVector(p.velocity, deltaTime);
            p.mesh.rotation.x += 6 * deltaTime;
            p.mesh.rotation.y += 6 * deltaTime;

            // 最後階段縮小消失
            if (p.life < 0.2) {
                const s = p.life / 0.2;
                p.mesh.scale.set(s, s, s);
            }
        }
    }
}
