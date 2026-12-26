import * as THREE from 'three';

export class Engine {
    constructor() {
        // 1. 建立場景
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color('#87CEEB'); // 天空藍

        // 2. 建立透視相機
        this.camera = new THREE.PerspectiveCamera(
            70,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );
        this.camera.position.set(2.5, 2.0, 2.5);
        this.camera.lookAt(0, 0, 0);

        // 3. 建立渲染器
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        document.body.appendChild(this.renderer.domElement);

        // 4. 加入光源 (環境光 + 平行光)
        this._setupLights();

        // 5. 監聽視窗縮放
        window.addEventListener('resize', () => this._onResize());
    }

    _setupLights() {
        // 環境光：確保暗面不會全黑
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
        this.scene.add(ambientLight);

        // 平行光：模擬太陽光，產生明暗立體感
        const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
        dirLight.position.set(5, 10, 7);
        this.scene.add(dirLight);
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
