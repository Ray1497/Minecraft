import * as THREE from 'three';

export class TextureAtlas {
    constructor(tileSize = 16, tilesPerRow = 4) {
        this.tileSize = tileSize;
        this.tilesPerRow = tilesPerRow;
        this.canvasSize = tileSize * tilesPerRow;

        this.canvas = document.createElement('canvas');
        this.canvas.width = this.canvasSize;
        this.canvas.height = this.canvasSize;
        this.ctx = this.canvas.getContext('2d');

        this._generateTextures();

        this.texture = new THREE.CanvasTexture(this.canvas);
        this.texture.magFilter = THREE.NearestFilter;
        this.texture.minFilter = THREE.NearestFilter;
        this.texture.colorSpace = THREE.SRGBColorSpace;
        this.texture.needsUpdate = true;
    }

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
     * 材質索引：
     * 0: 草地頂面  1: 草地側面  2: 泥土      3: 石頭
     * 4: 原木側面  5: 原木頂面  6: 樹葉      7: 水面
     * 8: 燈籠      9: 木板      10: 玻璃
     */
    _generateTextures() {
        // 0: 草地頂面
        this._drawNoiseTile(0, '#55A847', ['#4A963D', '#62BA52', '#3F8233'], 0.45);

        // 1: 草地側面
        this._drawNoiseTile(1, '#866043', ['#735036', '#997050', '#63432C'], 0.4);
        const sideCol = 1 % this.tilesPerRow;
        const sideRow = Math.floor(1 / this.tilesPerRow);
        for (let x = 0; x < this.tileSize; x++) {
            const grassDepth = 3 + Math.floor(Math.random() * 3);
            for (let y = 0; y < grassDepth; y++) {
                const colors = ['#55A847', '#4A963D', '#62BA52'];
                this.ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];
                this.ctx.fillRect(sideCol * this.tileSize + x, sideRow * this.tileSize + y, 1, 1);
            }
        }

        // 2: 泥土
        this._drawNoiseTile(2, '#866043', ['#735036', '#997050', '#63432C'], 0.45);

        // 3: 石頭
        this._drawNoiseTile(3, '#7D7D7D', ['#6B6B6B', '#8F8F8F', '#5E5E5E'], 0.5);

        // 4: 原木側面
        this._drawNoiseTile(4, '#6E4B2E', ['#593B22', '#7D5838', '#4A301B'], 0.35);
        const logSideCol = 4 % this.tilesPerRow;
        const logSideRow = Math.floor(4 / this.tilesPerRow);
        for (let x = 0; x < this.tileSize; x += 3) {
            this.ctx.fillStyle = '#4A301B';
            for (let y = 0; y < this.tileSize; y++) {
                if (Math.random() < 0.7) {
                    this.ctx.fillRect(logSideCol * this.tileSize + x, logSideRow * this.tileSize + y, 1, 1);
                }
            }
        }

        // 5: 原木頂面
        const logTopCol = 5 % this.tilesPerRow;
        const logTopRow = Math.floor(5 / this.tilesPerRow);
        const tx = logTopCol * this.tileSize;
        const ty = logTopRow * this.tileSize;
        for (let y = 0; y < this.tileSize; y++) {
            for (let x = 0; x < this.tileSize; x++) {
                const dist = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
                if (dist > 6.5) this.ctx.fillStyle = '#593B22';
                else if (dist > 4.5) this.ctx.fillStyle = '#B89162';
                else if (dist > 3.0) this.ctx.fillStyle = '#9C7649';
                else this.ctx.fillStyle = '#C7A070';
                this.ctx.fillRect(tx + x, ty + y, 1, 1);
            }
        }

        // 6: 樹葉
        this._drawNoiseTile(6, '#3B7A2A', ['#2D6120', '#499435', '#234D18'], 0.55);

        // 7: 水面
        this._drawNoiseTile(7, '#2E8BC0', ['#2471A3', '#4AA3DF', '#5DADE2'], 0.45);

        // 8: 燈籠
        this._drawNoiseTile(8, '#FFD966', ['#FFE699', '#F4B942', '#FFF2CC'], 0.5);
        const lanCol = 8 % this.tilesPerRow;
        const lanRow = Math.floor(8 / this.tilesPerRow);
        const lx = lanCol * this.tileSize;
        const ly = lanRow * this.tileSize;
        this.ctx.fillStyle = '#4A301B';
        this.ctx.fillRect(lx, ly, this.tileSize, 2);
        this.ctx.fillRect(lx, ly + this.tileSize - 2, this.tileSize, 2);
        this.ctx.fillRect(lx, ly, 2, this.tileSize);
        this.ctx.fillRect(lx + this.tileSize - 2, ly, 2, this.tileSize);

        // 9: 木板 (橫向木紋與接縫)
        this._drawNoiseTile(9, '#B88B58', ['#A67A48', '#C79B69', '#996D3E'], 0.35);
        const pCol = 9 % this.tilesPerRow;
        const pRow = Math.floor(9 / this.tilesPerRow);
        const px = pCol * this.tileSize;
        const py = pRow * this.tileSize;
        this.ctx.fillStyle = '#6E4B2E';
        for (let y = 0; y < this.tileSize; y += 4) {
            this.ctx.fillRect(px, py + y, this.tileSize, 1);
        }

        // 10: 玻璃 (淺藍框 + 斜向高光，中間半透明感)
        const gCol = 10 % this.tilesPerRow;
        const gRow = Math.floor(10 / this.tilesPerRow);
        const gx = gCol * this.tileSize;
        const gy = gRow * this.tileSize;
        this.ctx.fillStyle = '#CFEFFF';
        this.ctx.fillRect(gx, gy, this.tileSize, this.tileSize);
        this.ctx.fillStyle = '#A0D8EF';
        this.ctx.fillRect(gx + 1, gy + 1, this.tileSize - 2, this.tileSize - 2);
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.fillRect(gx + 3, gy + 3, 2, 1);
        this.ctx.fillRect(gx + 4, gy + 4, 1, 2);
        this.ctx.fillRect(gx + 10, gy + 11, 2, 1);
    }

    getUVs(index) {
        const col = index % this.tilesPerRow;
        const row = Math.floor(index / this.tilesPerRow);
        const tileUVSize = 1 / this.tilesPerRow;
        const epsilon = 0.001;

        const u0 = col * tileUVSize + epsilon;
        const u1 = (col + 1) * tileUVSize - epsilon;
        const v1 = 1 - (row * tileUVSize + epsilon);
        const v0 = 1 - ((row + 1) * tileUVSize - epsilon);

        return { u0, v0, u1, v1 };
    }
}
