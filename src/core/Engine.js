import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export class Engine {
    constructor() {
        // 1. 建立場景與霧效
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color('#87CEEB');
        this.scene.fog = new THREE.Fog('#87CEEB', 25, 80);

        // 2. 建立透視相機
        this.camera = new THREE.PerspectiveCamera(
            65,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );
        this.camera.position.set(28, 26, 28);

        // 3. 建立渲染器
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        document.body.appendChild(this.renderer.domElement);

        // 4. 加入軌道控制器 (滑鼠拖曳與縮放)
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.target.set(8, 8, 8); // 對準 Chunk 中心

        // 5. 加入光源
        this._setupLights();

        // 6. 監聽視窗縮放
        window.addEventListener('resize', () => this._onResize());
    }

    _setupLights() {
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.75);
        this.scene.add(ambientLight);

        const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
        dirLight.position.set(30, 50, 20);
        this.scene.add(dirLight);
    }

    _onResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    render() {
        this.controls.update();
        this.renderer.render(this.scene, this.camera);
    }
}
