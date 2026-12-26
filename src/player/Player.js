import * as THREE from 'three';
import { BLOCK_IDS } from '../world/BlockRegistry.js';

export class Player {
    constructor(camera, input, world, physics, hud, sound, particles) {
        this.camera = camera;
        this.input = input;
        this.world = world;
        this.physics = physics;
        this.hud = hud;
        this.sound = sound;
        this.particles = particles;

        this.width = 0.6;
        this.height = 1.8;
        this.eyeHeight = 1.62;
        this.position = new THREE.Vector3(16, 22, 16);
        this.velocity = new THREE.Vector3(0, 0, 0);
        this.onGround = false;

        this.moveSpeed = 6.5;
        this.sprintSpeed = 10.5;
        this.flySpeed = 14.0;
        this.jumpForce = 8.5;
        this.mouseSensitivity = 0.0022;
        this.isFlying = false;

        this.baseFov = 70;
        this.sprintFov = 80;

        this.camera.rotation.order = 'YXZ';
        this.yaw = 0;
        this.pitch = -0.25;

        this.selectedBlockId = BLOCK_IDS.GRASS;

        this.raycaster = new THREE.Raycaster();
        this.raycaster.far = 8;
        this.centerNDC = new THREE.Vector2(0, 0);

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
            if (code.startsWith('Digit')) {
                const num = parseInt(code.replace('Digit', ''), 10);
                if (num >= 1 && num <= this.hud.hotbarSlots.length) {
                    this.selectedBlockId = this.hud.selectSlot(num - 1);
                }
            } else if (code === 'KeyF') {
                this.isFlying = !this.isFlying;
                this.velocity.y = 0;
            }
        };
        this.input.onWheel = (dir) => {
            const nextIndex = this.hud.selectedIndex + dir;
            this.selectedBlockId = this.hud.selectSlot(nextIndex);
        };
    }

    _isInWater() {
        const feetBlock = this.world.getBlock(this.position.x, this.position.y + 0.3, this.position.z);
        return feetBlock === BLOCK_IDS.WATER;
    }

    isEyeUnderwater() {
        const eyeBlock = this.world.getBlock(
            this.position.x,
            this.position.y + this.eyeHeight,
            this.position.z
        );
        return eyeBlock === BLOCK_IDS.WATER;
    }

    _getRaycastHit() {
        this.raycaster.setFromCamera(this.centerNDC, this.camera);
        const hits = this.raycaster.intersectObjects(this.world.meshes, true);
        return hits.find((h) => !h.object.material?.transparent) || null;
    }

    _breakBlock() {
        const hit = this._getRaycastHit();
        if (!hit || !hit.face) return;

        const target = hit.point.clone().addScaledVector(hit.face.normal, -0.01);
        const bx = Math.floor(target.x);
        const by = Math.floor(target.y);
        const bz = Math.floor(target.z);

        const oldBlockId = this.world.getBlock(bx, by, bz);
        if (oldBlockId === BLOCK_IDS.AIR) return;

        this.world.setBlock(bx, by, bz, BLOCK_IDS.AIR);
        this.particles?.spawnBlockBurst(bx, by, bz, oldBlockId, 12);
        this.sound?.playBreak();
    }

    _placeBlock() {
        const hit = this._getRaycastHit();
        if (!hit || !hit.face) return;

        const target = hit.point.clone().addScaledVector(hit.face.normal, 0.01);
        const bx = Math.floor(target.x);
        const by = Math.floor(target.y);
        const bz = Math.floor(target.z);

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
        this.particles?.spawnBlockBurst(bx, by, bz, this.selectedBlockId, 5);
        this.sound?.playPlace();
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

        const { dx, dy } = this.input.consumeMouseDelta();
        this.yaw -= dx * this.mouseSensitivity;
        this.pitch -= dy * this.mouseSensitivity;
        this.pitch = Math.max(-Math.PI / 2 + 0.02, Math.min(Math.PI / 2 - 0.02, this.pitch));

        const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
        const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
        const moveDir = new THREE.Vector3();

        if (this.input.isKeyDown('KeyW')) moveDir.add(forward);
        if (this.input.isKeyDown('KeyS')) moveDir.sub(forward);
        if (this.input.isKeyDown('KeyD')) moveDir.add(right);
        if (this.input.isKeyDown('KeyA')) moveDir.sub(right);

        const isMoving = moveDir.lengthSq() > 0;
        const isSprinting = isMoving && !this.isFlying && this.input.isKeyDown('ControlLeft');
        const currentSpeed = this.isFlying
            ? this.flySpeed
            : (isSprinting ? this.sprintSpeed : this.moveSpeed);

        // 平滑更新疾跑時的動態 FOV
        const targetFov = isSprinting ? this.sprintFov : this.baseFov;
        if (Math.abs(this.camera.fov - targetFov) > 0.1) {
            this.camera.fov += (targetFov - this.camera.fov) * Math.min(deltaTime * 10, 1);
            this.camera.updateProjectionMatrix();
        }

        if (isMoving) {
            moveDir.normalize().multiplyScalar(currentSpeed);
            this.velocity.x = moveDir.x;
            this.velocity.z = moveDir.z;
        } else {
            this.velocity.x = 0;
            this.velocity.z = 0;
        }

        if (this.isFlying) {
            let vy = 0;
            if (this.input.isKeyDown('Space')) vy += this.flySpeed * 0.8;
            if (this.input.isKeyDown('ShiftLeft') || this.input.isKeyDown('ShiftRight')) vy -= this.flySpeed * 0.8;
            this.position.x += this.velocity.x * deltaTime;
            this.position.y += vy * deltaTime;
            this.position.z += this.velocity.z * deltaTime;
        } else if (this._isInWater()) {
            if (this.input.isKeyDown('Space')) {
                this.velocity.y = 4.0;
            } else {
                this.velocity.y = Math.max(this.velocity.y - 4.0 * deltaTime, -2.5);
            }
            this.physics.step(this, deltaTime);
        } else {
            if (this.input.isKeyDown('Space') && this.onGround) {
                this.velocity.y = this.jumpForce;
                this.onGround = false;
                this.sound?.playJump();
            }
            this.physics.step(this, deltaTime);
        }

        if (this.position.y < -10) {
            this.position.set(16, 25, 16);
            this.velocity.set(0, 0, 0);
        }

        this._syncCamera();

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
