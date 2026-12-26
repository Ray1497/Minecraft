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

        this.timeOfDay = 0.2;
        this.daySpeed = 1 / 120;
        this.cloudDrift = 0;

        this._setupLights();
        this._setupSun();
        this._setupClouds();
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

    _setupClouds() {
        this.cloudGroup = new THREE.Group();
        this.cloudMaterial = new THREE.MeshLambertMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.85
        });

        const cloudCount = 18;
        for (let i = 0; i < cloudCount; i++) {
            const w = 6 + Math.random() * 8;
            const d = 4 + Math.random() * 6;
            const geo = new THREE.BoxGeometry(w, 1.4, d);
            const mesh = new THREE.Mesh(geo, this.cloudMaterial);
            mesh.position.set(
                (Math.random() - 0.5) * 120,
                38 + Math.random() * 4,
                (Math.random() - 0.5) * 120
            );
            this.cloudGroup.add(mesh);
        }
        this.scene.add(this.cloudGroup);
    }

    updateDayNight(deltaTime, playerPos) {
        this.timeOfDay = (this.timeOfDay + this.daySpeed * deltaTime) % 1;
        const angle = this.timeOfDay * Math.PI * 2;

        // 更新太陽位置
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

        // 更新雲朵飄動並維持在玩家上方
        this.cloudDrift += deltaTime * 1.2;
        this.cloudGroup.position.set(playerPos.x, 0, playerPos.z);
        for (const cloud of this.cloudGroup.children) {
            cloud.position.x += deltaTime * 1.5;
            if (cloud.position.x > 65) cloud.position.x = -65;
        }

        // 依據太陽高度更新天色
        const sunHeight = Math.sin(angle);
        const daySky = new THREE.Color('#87CEEB');
        const sunsetSky = new THREE.Color('#F28C5A');
        const nightSky = new THREE.Color('#0E162B');

        if (sunHeight > 0.2) {
            this.skyColor.copy(daySky);
            this.ambientLight.intensity = 0.75;
            this.dirLight.intensity = 0.95;
            this.dirLight.color.set('#ffffff');
            this.cloudMaterial.color.set('#ffffff');
        } else if (sunHeight > -0.2) {
            const t = (sunHeight + 0.2) / 0.4;
            if (t > 0.5) {
                this.skyColor.copy(sunsetSky).lerp(daySky, (t - 0.5) * 2);
            } else {
                this.skyColor.copy(nightSky).lerp(sunsetSky, t * 2);
            }
            this.ambientLight.intensity = 0.28 + t * 0.47;
            this.dirLight.intensity = 0.2 + t * 0.75;
            this.dirLight.color.set('#FFD2A1');
            this.cloudMaterial.color.set('#FFD8BE');
        } else {
            this.skyColor.copy(nightSky);
            this.ambientLight.intensity = 0.28;
            this.dirLight.intensity = 0.2;
            this.dirLight.color.set('#8DA9E8');
            this.cloudMaterial.color.set('#3A4A6B');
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
