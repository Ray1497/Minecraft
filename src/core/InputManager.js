export class InputManager {
    constructor(domElement) {
        this.domElement = domElement;
        this.isLocked = false;
        this.keys = new Set();

        this.mouseDeltaX = 0;
        this.mouseDeltaY = 0;

        // 點擊與按鍵回呼函數
        this.onLeftClick = null;
        this.onRightClick = null;
        this.onKeyDown = null;

        this._bindEvents();
    }

    _bindEvents() {
        const overlay = document.getElementById('overlay');
        const crosshair = document.getElementById('crosshair');
        const hotbar = document.getElementById('hotbar');

        // 點擊遮罩進入 Pointer Lock
        overlay.addEventListener('click', () => {
            this.domElement.requestPointerLock();
        });

        // 監聽 Pointer Lock 狀態切換
        document.addEventListener('pointerlockchange', () => {
            this.isLocked = document.pointerLockElement === this.domElement;
            overlay.style.display = this.isLocked ? 'none' : 'flex';
            crosshair.style.display = this.isLocked ? 'block' : 'none';
            if (hotbar) {
                hotbar.style.display = this.isLocked ? 'flex' : 'none';
            }
        });

        // 鍵盤事件
        window.addEventListener('keydown', (e) => {
            this.keys.add(e.code);
            if (this.isLocked && this.onKeyDown) {
                this.onKeyDown(e.code);
            }
        });

        window.addEventListener('keyup', (e) => {
            this.keys.delete(e.code);
        });

        // 滑鼠移動
        window.addEventListener('mousemove', (e) => {
            if (!this.isLocked) return;
            this.mouseDeltaX += e.movementX;
            this.mouseDeltaY += e.movementY;
        });

        // 滑鼠點擊 (0: 左鍵破壞, 2: 右鍵放置)
        window.addEventListener('mousedown', (e) => {
            if (!this.isLocked) return;
            if (e.button === 0 && this.onLeftClick) this.onLeftClick();
            if (e.button === 2 && this.onRightClick) this.onRightClick();
        });

        // 停用右鍵選單
        window.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    isKeyDown(code) {
        return this.keys.has(code);
    }

    // 讀取並歸零本幀的滑鼠位移
    consumeMouseDelta() {
        const dx = this.mouseDeltaX;
        const dy = this.mouseDeltaY;
        this.mouseDeltaX = 0;
        this.mouseDeltaY = 0;
        return { dx, dy };
    }
}
