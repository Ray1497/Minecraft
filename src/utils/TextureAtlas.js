import * as THREE from 'three';

export class TextureAtlas {
    /**
     * @param {number} tileSize 單一材質的像素大小 (預設 16x16)
     * @param {number} tilesPerRow 每一列有幾個材質 (預設 4，目前有 4 種材質)
     */
    constructor(tileSize = 16, tilesPerRow = 4) {
        this.tileSize = tileSize;
        this.tilesPerRow = tilesPerRow;
        this.canvasSize = tileSize * tilesPerRow;

        this.canvas = document.createElement('canvas');
        this.canvas.width = this.canvasSize;
        this.canvas.height = this.canvasSize;
        this.ctx = this.canvas.getContext('2d');

        // 繪製所有 16x16 像素材質
        this._generateTextures();

        // 建立 Three.js CanvasTexture
        this.texture = new THREE.CanvasTexture(this.canvas);
        // 設定為像素風格 (關閉模糊濾鏡)
        this.texture.magFilter = THREE.NearestFilter;
        this.texture.minFilter = THREE.NearestFilter;
        // 確保顏色空間正確
        this.texture.colorSpace = THREE.SRGBColorSpace;
        this.texture.needsUpdate = true;
    }

    /**
     * 輔助函數：在指定格子內畫出帶有雜訊的像素塊
     */
    _drawNoiseTile(index, baseColor, noiseColors, probability = 0.3) {
        const col = index % this.tilesPerRow;
        const row = Math.floor(index / this.tilesPerRow);
        const startX = col * this.tileSize;
        const startY = row * this.tileSize;

        for (let y = 0; y < this.tileSize; y++) {
            for (let x = 0; x < this.tileSize; x++) {
                if (Math.random() < probability) {
                    this.ctx.fillStyle = noiseColors[Math.floor(Math.random() * noiseColors.length)];
                } else {
                    this.ctx.fillStyle = baseColor;
                }
                this.ctx.fillRect(startX + x, startY + y, 1, 1);
            }
        }
    }

    /**
     * 程序化繪製 4 種基礎材質：
     * 0: 草地頂面 (Grass Top)
     * 1: 草地側面 (Grass Side)
     * 2: 泥土 (Dirt)
     * 3: 石頭 (Stone)
     */
    _generateTextures() {
        // 0: 草地頂面
        this._drawNoiseTile(0, '#55A847', ['#4A963D', '#62BA52', '#3F8233'], 0.45);

        // 1: 草地側面 (先畫泥土基底，上方加上不規則綠色草皮)
        this._drawNoiseTile(1, '#866043', ['#735036', '#997050', '#63432C'], 0.4);
        const sideCol = 1 % this.tilesPerRow;
        const sideRow = Math.floor(1 / this.tilesPerRow);
        const sideStartX = sideCol * this.tileSize;
        const sideStartY = sideRow * this.tileSize;

        for (let x = 0; x < this.tileSize; x++) {
            const grassDepth = 3 + Math.floor(Math.random() * 3); // 3~5 像素深的草皮
            for (let y = 0; y < grassDepth; y++) {
                const colors = ['#55A847', '#4A963D', '#62BA52'];
                this.ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];
                this.ctx.fillRect(sideStartX + x, sideStartY + y, 1, 1);
            }
        }

        // 2: 泥土
        this._drawNoiseTile(2, '#866043', ['#735036', '#997050', '#63432C'], 0.45);

        // 3: 石頭
        this._drawNoiseTile(3, '#7D7D7D', ['#6B6B6B', '#8F8F8F', '#5E5E5E'], 0.5);
    }

    /**
     * 計算指定材質索引在圖集中的 UV 座標範圍 (u0, v0, u1, v1)
     * 內縮一點點邊界 (epsilon) 可避免貼圖邊緣溢色 (Texture Bleeding)
     */
    getUVs(index) {
        const col = index % this.tilesPerRow;
        const row = Math.floor(index / this.tilesPerRow);

        const tileUVSize = 1 / this.tilesPerRow;
        const epsilon = 0.001; // 防止相鄰材質滲透

        const u0 = col * tileUVSize + epsilon;
        const u1 = (col + 1) * tileUVSize - epsilon;

        // Canvas 的 Y 軸是由上往下，而 WebGL 的 UV V軸是由下往上，因此需要翻轉
        const v1 = 1 - (row * tileUVSize + epsilon);
        const v0 = 1 - ((row + 1) * tileUVSize - epsilon);

        return { u0, v0, u1, v1 };
    }
}
