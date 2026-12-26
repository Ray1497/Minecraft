import * as THREE from 'three';

export class WeatherSystem {
    constructor(scene, dropCount = 450) {
        this.scene = scene;
        this.dropCount = dropCount;
        this.isRaining = false;

        this.rangeX = 36;
        this.rangeY = 24;
        this.rangeZ = 36;
        this.fallSpeed = 26;

        this.positions = new Float32Array(this.dropCount * 2 * 3); // 每條雨絲 2 個頂點 (頭、尾)
        this.offsets = []; // 儲存每條雨絲相對於玩家的偏移量

        for (let i = 0; i < this.dropCount; i++) {
            this.offsets.push({
                x: (Math.random() - 0.5) * this.rangeX,
                y: Math.random() * this.rangeY,
                z: (Math.random() - 0.5) * this.rangeZ,
                len: 0.6 + Math.random() * 0.5
            });
        }

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));

        const material = new THREE.LineBasicMaterial({
            color: 0xA8D5FF,
            transparent: true,
            opacity: 0.65
        });

        this.rainLines = new THREE.LineSegments(geometry, material);
        this.rainLines.visible = false;
        this.rainLines.frustumCulled = false; // 避免視角轉動時整片雨絲被誤裁切
        this.scene.add(this.rainLines);
    }

    toggleRain() {
        this.isRaining = !this.isRaining;
        this.rainLines.visible = this.isRaining;
        return this.isRaining;
    }

    update(deltaTime, playerPos) {
        if (!this.isRaining) return;

        const posAttr = this.rainLines.geometry.attributes.position;

        for (let i = 0; i < this.dropCount; i++) {
            const d = this.offsets[i];
            d.y -= this.fallSpeed * deltaTime;

            // 落到地面以下就重置到玩家頭頂上方
            if (d.y < -4) {
                d.x = (Math.random() - 0.5) * this.rangeX;
                d.y = this.rangeY;
                d.z = (Math.random() - 0.5) * this.rangeZ;
            }

            const wx = playerPos.x + d.x;
            const wy = playerPos.y + d.y;
            const wz = playerPos.z + d.z;

            const idx = i * 2;
            // 頂點 1 (雨絲上方)
            posAttr.setXYZ(idx, wx, wy + d.len, wz);
            // 頂點 2 (雨絲下方，微幅斜向模擬風吹)
            posAttr.setXYZ(idx + 1, wx + 0.08, wy, wz);
        }

        posAttr.needsUpdate = true;
    }
}
