import * as THREE from 'three';
import { BLOCK_IDS, getBlockData } from '../world/BlockRegistry.js';

export class Player {
    constructor(camera, input, world, physics) {
        this.camera = camera;
        this.input = input;
        this.world = world;
        this.physics = physics;

        // 玩家物理屬性 (腳底中心為原點)
        this.width = 0.6;
        this.height = 1.8;
        this.eyeHeight = 1.62;
        this.position = new THREE.Vector3(16, 22, 16);
        this.velocity = new THREE.Vector3(0, 0, 0);
        this.onGround = false;

        this.moveSpeed = 6.5;
        this.jumpForce = 8.5; // 約可跳起 1.5 格高，輕鬆爬上 1 格台階
        this.mouseSensitivity = 0.0022;

        this.camera.rotation.order = 'YXZ';
        this.yaw = 0;
        this.pitch = -0.25;

        this.selectedBlockId = BLOCK_IDS.GRASS;

        // 射線檢測
        this.raycaster = new THREE.Raycaster();
        this.raycaster.far = 8;
        this.centerNDC = new THREE.Vector2(0, 0);

        // 目標方塊線框高亮
        const wireGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.01, 1.01, 1.01));
        const wireMat = new THREE.LineBasicMaterial({ color: 0x000000 });
        this.highlightBox = new THREE.LineSegments(wireGeo, wireMat);
        this.highlightBox.visible = false;
        this.world.scene.add(this.highlightBox);

        this._bindActions();
        this._syncCamera();
    }

    _bindActions() {
        this.input.onLeftClick = () => this._breakBlock();
        this.input.onRightClick = () => this._placeBlock();
        this.input.onKeyDown = (code) => {
            if (code === 'Digit1') this._selectBlock(BLOCK_IDS.GRASS);
            if (code === 'Digit2') this._selectBlock(BLOCK_IDS.DIRT);
            if (code === 'Digit3') this._selectBlock(BLOCK_IDS.STONE);
        };
    }

    _selectBlock(blockId) {
        this.selectedBlockId = blockId;
        const label = document.getElementById('selected-block');
        if (label) label.textContent = getBlockData(blockId).name;
    }

    _getRaycastHit() {
        this.raycaster.setFromCamera(this.centerNDC, this.camera);
        const hits = this.raycaster.intersectObjects(this.world.meshes, false);
        return hits.length > 0 ? hits[0] : null;
    }

    _breakBlock() {
        const hit = this._getRaycastHit();
        if (!hit || !hit.face) return;

        const target = hit.point.clone().addScaledVector(hit.face.normal, -0.01);
        this.world.setBlock(target.x, target.y, target.z, BLOCK_IDS.AIR);
    }

    _placeBlock() {
        const hit = this._getRaycastHit();
        if (!hit || !hit.face) return;

        const target = hit.point.clone().addScaledVector(hit.face.normal, 0.01);
        const bx = Math.floor(target.x);
        const by = Math.floor(target.y);
        const bz = Math.floor(target.z);

        // 防止把方塊直接放在玩家身體裡面造成卡死
        const halfW = this.width / 2;
        const overlapsPlayer =
            bx < this.position.x + halfW &&
            bx + 1 > this.position.x - halfW &&
            by < this.position.y + this.height &&
            by + 1 > this.position.y &&
            bz < this.position.z + halfW &&
            bz + 1 > this.position.z - halfW;

        if (overlapsPlayer) return;

        this.world.setBlock(bx, by, bz, this.selectedBlockId);
    }

    _syncCamera() {
        this.camera.position.set(
            this.position.x,
            this.position.y + this.eyeHeight,
            this.position.z
        );
        this.camera.rotation.y = this.yaw;
        this.camera.rotation.x = this.pitch;
    }

    update(deltaTime) {
        if (!this.input.isLocked) {
            this.highlightBox.visible = false;
            return;
        }

        // 1. 視角旋轉
        const { dx, dy } = this.input.consumeMouseDelta();
        this.yaw -= dx * this.mouseSensitivity;
        this.pitch -= dy * this.mouseSensitivity;
        this.pitch = Math.max(-Math.PI / 2 + 0.02, Math.min(Math.PI / 2 - 0.02, this.pitch));

        // 2. 計算水平移動意圖 (WASD)
        const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
        const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
        const moveDir = new THREE.Vector3();

        if (this.input.isKeyDown('KeyW')) moveDir.add(forward);
        if (this.input.isKeyDown('KeyS')) moveDir.sub(forward);
        if (this.input.isKeyDown('KeyD')) moveDir.add(right);
        if (this.input.isKeyDown('KeyA')) moveDir.sub(right);

        if (moveDir.lengthSq() > 0) {
            moveDir.normalize().multiplyScalar(this.moveSpeed);
            this.velocity.x = moveDir.x;
            this.velocity.z = moveDir.z;
        } else {
            this.velocity.x = 0;
            this.velocity.z = 0;
        }

        // 3. 跳躍 (只有在踩到地板時才能起跳)
        if (this.input.isKeyDown('Space') && this.onGround) {
            this.velocity.y = this.jumpForce;
            this.onGround = false;
        }

        // 4. 交給物理引擎更新座標與碰撞
        this.physics.step(this, deltaTime);

        // 防掉落虛空：如果掉出世界底部，自動傳送回上方重生
        if (this.position.y < -10) {
            this.position.set(16, 25, 16);
            this.velocity.set(0, 0, 0);
        }

        // 5. 同步相機位置與視角
        this._syncCamera();

        // 6. 更新目標方塊線框高亮
        const hit = this._getRaycastHit();
        if (hit && hit.face) {
            const target = hit.point.clone().addScaledVector(hit.face.normal, -0.01);
            this.highlightBox.position.set(
                Math.floor(target.x) + 0.5,
                Math.floor(target.y) + 0.5,
                Math.floor(target.z) + 0.5
            );
            this.highlightBox.visible = true;
        } else {
            this.highlightBox.visible = false;
        }
    }
}
