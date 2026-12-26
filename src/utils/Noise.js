export class Noise {
    constructor(seed = 12345) {
        this.seed = seed;
    }

    // 簡易偽隨機雜湊函數 (回傳 0 ~ 1)
    _hash(x, z) {
        let h = Math.sin(x * 127.1 + z * 311.7 + this.seed * 74.7) * 43758.5453123;
        return h - Math.floor(h);
    }

    // 平滑插值 (Smoothstep)
    _smoothstep(t) {
        return t * t * (3 - 2 * t);
    }

    // 線性插值
    _lerp(a, b, t) {
        return a + (b - a) * t;
    }

    // 單層 2D 雜訊
    noise2D(x, z) {
        const ix = Math.floor(x);
        const iz = Math.floor(z);
        const fx = x - ix;
        const fz = z - iz;

        const u = this._smoothstep(fx);
        const v = this._smoothstep(fz);

        const a = this._hash(ix, iz);
        const b = this._hash(ix + 1, iz);
        const c = this._hash(ix, iz + 1);
        const d = this._hash(ix + 1, iz + 1);

        return this._lerp(this._lerp(a, b, u), this._lerp(c, d, u), v);
    }

    /**
     * 分形布朗運動 (FBM)：疊加多層不同頻率的雜訊，讓地形更自然
     */
    fbm2D(x, z, octaves = 3) {
        let value = 0;
        let amplitude = 0.5;
        let frequency = 1.0;
        let maxAmplitude = 0;

        for (let i = 0; i < octaves; i++) {
            value += this.noise2D(x * frequency, z * frequency) * amplitude;
            maxAmplitude += amplitude;
            amplitude *= 0.5;
            frequency *= 2.0;
        }

        return value / maxAmplitude;
    }
}
