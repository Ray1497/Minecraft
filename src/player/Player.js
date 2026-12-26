import * as THREE from 'three';
import { BLOCK_IDS, getBlockData } from '../world/BlockRegistry.js';

export class Player {
    constructor(camera, input, world) {
        this.camera = camera;
        this.input = input;
        this.world = world;

        // 初始位置在地形上方
        this.camera.position.set(16, 20, 16);
        this.camera.rotation.order = 'YXZ'; // 避免萬向鎖

        this.yaw = 0;
        this.pitch = -0.3;
        this.moveSpeed = 10;
        this.mouseSensitivity = 0.0022;

        // 當前手上的方塊
        this.selectedBlockId = BLOCK_IDS.GRASS;

        // 射線檢測工具
        this.raycaster = new THREE.Raycaster();
        this.raycaster.far = 8; // 最大互動距離 8 格
        this.centerNDC = new THREE.Vector2(0, 0);

        // 目標方塊線框高亮
        const wireGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.01, 1.01, 1.01));
        const wireMat = new THREE.LineBasicMaterial({ color: 0x000000 });
        this.highlightBox = new THREE.LineSegments(wireGeo, wireMat);
        this.highlightBox.visible = false;
        this.world.scene.add(this.highlightBox);

        this._bindActions();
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

        // 沿著法線方向往內退一點點，精準取得被擊中的方塊座標
        const target = hit.point.clone().addScaledVector(hit.face.normal, -0.01);
        this.world.setBlock(target.x, target.y, target.z, BLOCK_IDS.AIR);
    }

    _placeBlock() {
        const hit = this._getRaycastHit();
        if (!hit || !hit.face) return;

        // 沿著法線方向往外推一點點，精準取得要放置方塊的鄰近空氣座標
        const target = hit.point.clone().addScaledVector(hit.face.normal, 0.01);
        this.world.setBlock(target.x, target.y, target.z, this.selectedBlockId);
    }

    update(deltaTime) {
        if (!this.input.isLocked) {
            this.highlightBox.visible = false;
            return;
        }

        // 1. 更新視角旋轉
        const { dx, dy } = this.input.consumeMouseDelta();
        this.yaw -= dx * this.mouseSensitivity;
        this.pitch -= dy * this.mouseSensitivity;
        // 限制上下抬頭角度 (-89° ~ +89°)
        this.pitch = Math.max(-Math.PI / 2 + 0.02, Math.min(Math.PI / 2 - 0.02, this.pitch));

        this.camera.rotation.y = this.yaw;
        this.camera.rotation.x = this.pitch;

        // 2. 更新 WASD 水平移動與 Space/Shift 上下飛行
        const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
        const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
        const velocity = new THREE.Vector3();

        if (this.input.isKeyDown('KeyW')) velocity.add(forward);
        if (this.input.isKeyDown('KeyS')) velocity.sub(forward);
        if (this.input.isKeyDown('KeyD')) velocity.add(right);
        if (this.input.isKeyDown('KeyA')) velocity.sub(right);
        if (this.input.isKeyDown('Space')) velocity.y += 1;
        if (this.input.isKeyDown('ShiftLeft') || this.input.isKeyDown('ShiftRight')) velocity.y -= 1;

        if (velocity.lengthSq() > 0) {
            velocity.normalize().multiplyScalar(this.moveSpeed * deltaTime);
            this.camera.position.add(velocity);
        }

        // 3. 更新目標方塊的黑色線框高亮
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
