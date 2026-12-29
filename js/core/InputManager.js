/**
 * Tracks keyboard and pointer input for the current frame.
 */
export class InputManager {
    constructor(canvas) {
        this.canvas = canvas;
        this.keysDown = new Set();
        this.keysPressed = new Set();
        this.pointerJustPressed = false;
        this.pointer = { x: 0, y: 0, isDown: false };

        this._onKeyDown = this._onKeyDown.bind(this);
        this._onKeyUp = this._onKeyUp.bind(this);
        this._onPointerDown = this._onPointerDown.bind(this);
        this._onPointerMove = this._onPointerMove.bind(this);
        this._onPointerUp = this._onPointerUp.bind(this);

        window.addEventListener("keydown", this._onKeyDown);
        window.addEventListener("keyup", this._onKeyUp);
        canvas.addEventListener("pointerdown", this._onPointerDown);
        canvas.addEventListener("pointermove", this._onPointerMove);
        window.addEventListener("pointerup", this._onPointerUp);
    }

    _onKeyDown(e) {
        if (!this.keysDown.has(e.code)) {
            this.keysPressed.add(e.code);
        }
        this.keysDown.add(e.code);
    }

    _onKeyUp(e) {
        this.keysDown.delete(e.code);
    }

    _updatePointerPos(e) {
        const rect = this.canvas.getBoundingClientRect();
        this.pointer.x = e.clientX - rect.left;
        this.pointer.y = e.clientY - rect.top;
    }

    _onPointerDown(e) {
        this._updatePointerPos(e);
        this.pointer.isDown = true;
        this.pointerJustPressed = true;
    }

    _onPointerMove(e) {
        this._updatePointerPos(e);
    }

    _onPointerUp() {
        this.pointer.isDown = false;
    }

    /**
     * Returns true only on the frame the key was initially pressed.
     * @param {string} code KeyboardEvent.code
     */
    wasKeyPressed(code) {
        return this.keysPressed.has(code);
    }

    /**
     * Returns true while the key is held down.
     * @param {string} code KeyboardEvent.code
     */
    isKeyDown(code) {
        return this.keysDown.has(code);
    }

    /**
     * Clear per-frame input flags at the end of each update.
     */
    endFrame() {
        this.keysPressed.clear();
        this.pointerJustPressed = false;
    }

    destroy() {
        window.removeEventListener("keydown", this._onKeyDown);
        window.removeEventListener("keyup", this._onKeyUp);
        this.canvas.removeEventListener("pointerdown", this._onPointerDown);
        this.canvas.removeEventListener("pointermove", this._onPointerMove);
        window.removeEventListener("pointerup", this._onPointerUp);
    }
}
