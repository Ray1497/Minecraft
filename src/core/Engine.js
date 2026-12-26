import * as THREE from 'three';

export class Engine {
    constructor() {
        this.scene = new THREE.Scene();
        this.skyColor = new THREE.Color('#87CEEB');
        this.scene.background = this.skyColor.clone();
        this.scene.fog = new THREE.Fog(this.skyColor.clone(), 25, 80);

        this.camera = new THREE.PerspectiveCamera(
            70,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );

        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        document.body.appendChild(this.renderer.domElement);

        // 日夜循環參數 (一天約 120 秒，0.25 為正午)
        this.timeOfDay = 0.2;
        this.daySpeed = 1 / 120;

        this._setupLights();
        this._setupSun();
        window.addEventListener('resize', () => this._onResize());
    }

    _setupLights() {
        this.ambientLight = new THREE.AmbientLight(0xffffff, 0.75);
        this.scene.add(this.ambientLight);

        this.dirLight = new THREE.DirectionalLight(0xffffff, 0.95);
        this.dirLight.position.set(30, 50, 20);
        this.scene.add(this.dirLight);
    }

    _setupSun() {
        const sunGeo = new THREE.BoxGeometry(6, 6, 6);
        const sunMat = new THREE.MeshBasicMaterial({ color: 0xFFF2A6, fog: false });
        this.sunMesh = new THREE.Mesh(sunGeo, sunMat);
        this.scene.add(this.sunMesh);
    }

    /**
     * 更新日夜循環、太陽位置與天光顏色
     */
    updateDayNight(deltaTime, playerPos) {
        this.timeOfDay = (this.timeOfDay + this.daySpeed * deltaTime) % 1;
        const angle = this.timeOfDay * Math.PI * 2;

        // 計算太陽在天空的軌道 (以玩家為中心)
        const dist = 70;
        const sunX = Math.cos(angle) * dist;
        const sunY = Math.sin(angle) * dist;
        const sunZ = 20;

        this.sunMesh.position.set(
            playerPos.x + sunX,
            playerPos.y + sunY,
            playerPos.z + sunZ
        );
        this.dirLight.position.set(sunX, Math.max(sunY, 10), sunZ);

        // 依據太陽高度 (sunFactor: -1 ~ +1) 決定天色
        const sunHeight = Math.sin(angle);

        const daySky = new THREE.Color('#87CEEB');    // 白天藍天
        const sunsetSky = new THREE.Color('#F28C5A'); // 黃昏橘紅
        const nightSky = new THREE.Color('#0E162B');  // 夜晚深藍

        if (sunHeight > 0.2) {
            // 白天
            this.skyColor.copy(daySky);
            this.ambientLight.intensity = 0.75;
            this.dirLight.intensity = 0.95;
            this.dirLight.color.set('#ffffff');
        } else if (sunHeight > -0.2) {
            // 黃昏 / 清晨過渡
            const t = (sunHeight + 0.2) / 0.4; // 0(夜) -> 1(日)
            if (t > 0.5) {
                this.skyColor.copy(sunsetSky).lerp(daySky, (t - 0.5) * 2);
            } else {
                this.skyColor.copy(nightSky).lerp(sunsetSky, t * 2);
            }
            this.ambientLight.intensity = 0.28 + t * 0.47;
            this.dirLight.intensity = 0.2 + t * 0.75;
            this.dirLight.color.set('#FFD2A1');
        } else {
            // 夜晚 (保留淡淡月光，不至於全黑)
            this.skyColor.copy(nightSky);
            this.ambientLight.intensity = 0.28;
            this.dirLight.intensity = 0.2;
            this.dirLight.color.set('#8DA9E8');
        }

        this.scene.background.copy(this.skyColor);
        this.scene.fog.color.copy(this.skyColor);
    }

    _onResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    render() {
        this.renderer.render(this.scene, this.camera);
    }
}
