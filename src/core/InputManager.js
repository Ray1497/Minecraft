export class InputManager {
    constructor(domElement) {
        this.domElement = domElement;
        this.isLocked = false;
        this.keys = new Set();

        this.mouseDeltaX = 0;
        this.mouseDeltaY = 0;

        this.onLeftClick = null;
        this.onRightClick = null;
        this.onKeyDown = null;
        this.onWheel = null;

        this._bindEvents();
    }

    _bindEvents() {
        const overlay = document.getElementById('overlay');
        const crosshair = document.getElementById('crosshair');
        const hotbar = document.getElementById('hotbar');

        overlay.addEventListener('click', () => {
            this.domElement.requestPointerLock();
        });

        document.addEventListener('pointerlockchange', () => {
            this.isLocked = document.pointerLockElement === this.domElement;
            overlay.style.display = this.isLocked ? 'none' : 'flex';
            crosshair.style.display = this.isLocked ? 'block' : 'none';
            if (hotbar) {
                hotbar.style.display = this.isLocked ? 'flex' : 'none';
            }
        });

        window.addEventListener('keydown', (e) => {
            this.keys.add(e.code);
            if (this.isLocked && this.onKeyDown) {
                this.onKeyDown(e.code);
            }
        });

        window.addEventListener('keyup', (e) => {
            this.keys.delete(e.code);
        });

        window.addEventListener('mousemove', (e) => {
            if (!this.isLocked) return;
            this.mouseDeltaX += e.movementX;
            this.mouseDeltaY += e.movementY;
        });

        window.addEventListener('mousedown', (e) => {
            if (!this.isLocked) return;
            if (e.button === 0 && this.onLeftClick) this.onLeftClick();
            if (e.button === 2 && this.onRightClick) this.onRightClick();
        });

        // 滑鼠滾輪切換快捷欄
        window.addEventListener('wheel', (e) => {
            if (!this.isLocked || !this.onWheel) return;
            const direction = e.deltaY > 0 ? 1 : -1;
            this.onWheel(direction);
        });

        window.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    isKeyDown(code) {
        return this.keys.has(code);
    }

    consumeMouseDelta() {
        const dx = this.mouseDeltaX;
        const dy = this.mouseDeltaY;
        this.mouseDeltaX = 0;
        this.mouseDeltaY = 0;
        return { dx, dy };
    }
}
