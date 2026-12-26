import { BLOCK_IDS } from '../world/BlockRegistry.js';

export class PhysicsEngine {
    constructor(world) {
        this.world = world;
        this.gravity = 24.0;      // 重力加速度 (單位/秒²)
        this.maxFallSpeed = 40.0; // 最大終端速度，避免穿模
    }

    /**
     * 檢查一個 AABB 碰撞箱是否與世界中的實體方塊重疊
     * position 代表玩家腳底中心點 (x, y, z)
     */
    _collides(pos, width, height) {
        const halfW = width / 2;

        // 計算碰撞箱涵蓋的整數方塊座標範圍 (加上微小內縮避免邊界誤判)
        const epsilon = 0.001;
        const minX = Math.floor(pos.x - halfW + epsilon);
        const maxX = Math.floor(pos.x + halfW - epsilon);
        const minY = Math.floor(pos.y + epsilon);
        const maxY = Math.floor(pos.y + height - epsilon);
        const minZ = Math.floor(pos.z - halfW + epsilon);
        const maxZ = Math.floor(pos.z + halfW - epsilon);

        for (let y = minY; y <= maxY; y++) {
            for (let z = minZ; z <= maxZ; z++) {
                for (let x = minX; x <= maxX; x++) {
                    const blockId = this.world.getBlock(x, y, z);
                    // 忽略空氣與水，只有實體方塊才會阻擋玩家
                    if (blockId !== BLOCK_IDS.AIR && blockId !== BLOCK_IDS.WATER) {
                        return { x, y, z };
                    }
                }
            }
        }
        return null;
    }

    /**
     * 更新單一實體的物理位置、重力與碰撞
     * entity 需具備: position (THREE.Vector3), velocity (THREE.Vector3), width, height, onGround
     */
    step(entity, deltaTime) {
        // 1. 套用重力 (限制最大下墜速度)
        entity.velocity.y -= this.gravity * deltaTime;
        if (entity.velocity.y < -this.maxFallSpeed) {
            entity.velocity.y = -this.maxFallSpeed;
        }

        entity.onGround = false;

        // 2. 分軸移動：X 軸 (撞牆滑動)
        entity.position.x += entity.velocity.x * deltaTime;
        const hitX = this._collides(entity.position, entity.width, entity.height);
        if (hitX) {
            const halfW = entity.width / 2;
            if (entity.velocity.x > 0) {
                entity.position.x = hitX.x - halfW;
            } else if (entity.velocity.x < 0) {
                entity.position.x = hitX.x + 1 + halfW;
            }
            entity.velocity.x = 0;
        }

        // 3. 分軸移動：Z 軸 (撞牆滑動)
        entity.position.z += entity.velocity.z * deltaTime;
        const hitZ = this._collides(entity.position, entity.width, entity.height);
        if (hitZ) {
            const halfW = entity.width / 2;
            if (entity.velocity.z > 0) {
                entity.position.z = hitZ.z - halfW;
            } else if (entity.velocity.z < 0) {
                entity.position.z = hitZ.z + 1 + halfW;
            }
            entity.velocity.z = 0;
        }

        // 4. 分軸移動：Y 軸 (地板著地 / 天花板撞頭)
        entity.position.y += entity.velocity.y * deltaTime;
        const hitY = this._collides(entity.position, entity.width, entity.height);
        if (hitY) {
            if (entity.velocity.y > 0) {
                // 向上跳時撞到頭
                entity.position.y = hitY.y - entity.height;
            } else if (entity.velocity.y < 0) {
                // 向下掉落時踩到方塊表面
                entity.position.y = hitY.y + 1;
                entity.onGround = true;
            }
            entity.velocity.y = 0;
        }
    }
}
