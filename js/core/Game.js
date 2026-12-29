import { GameStateManager } from "./GameStateManager.js";
import { InputManager } from "./InputManager.js";

/**
 * Core game controller: manages the responsive canvas, animation loop,
 * input manager, and game state machine.
 */
export class Game {
    /**
     * @param {HTMLCanvasElement} canvas
     */
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext("2d");

        // Logical (CSS pixel) dimensions
        this.width = 0;
        this.height = 0;
        this.dpr = 1;

        this.input = new InputManager(this.canvas);
        this.stateManager = new GameStateManager(this);

        this._rafId = null;
        this._lastTime = 0;
        this._isRunning = false;

        this._loop = this._loop.bind(this);
        this._handleResize = this._handleResize.bind(this);

        this._handleResize();
        window.addEventListener("resize", this._handleResize);
    }

    /**
     * Resize the canvas to match its container and devicePixelRatio
     * for crisp rendering on high-DPI displays.
     */
    _handleResize() {
        const parent = this.canvas.parentElement;
        const rect = parent
            ? parent.getBoundingClientRect()
            : { width: window.innerWidth, height: window.innerHeight };

        this.dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.width = Math.max(1, Math.floor(rect.width));
        this.height = Math.max(1, Math.floor(rect.height));

        this.canvas.width = Math.floor(this.width * this.dpr);
        this.canvas.height = Math.floor(this.height * this.dpr);

        this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    /**
     * Start the requestAnimationFrame loop.
     */
    start() {
        if (this._isRunning) return;
        this._isRunning = true;
        this._lastTime = performance.now();
        this._rafId = requestAnimationFrame(this._loop);
    }

    /**
     * Stop the animation loop.
     */
    stop() {
        this._isRunning = false;
        if (this._rafId !== null) {
            cancelAnimationFrame(this._rafId);
            this._rafId = null;
        }
    }

    /**
     * Main animation loop.
     * @param {number} timestamp
     */
    _loop(timestamp) {
        if (!this._isRunning) return;

        // Clamp dt to 0.1s to avoid large simulation jumps when tab is backgrounded
        const dt = Math.min((timestamp - this._lastTime) / 1000, 0.1);
        this._lastTime = timestamp;

        this.update(dt);
        this.render();

        this.input.endFrame();
        this._rafId = requestAnimationFrame(this._loop);
    }

    update(dt) {
        this.stateManager.update(dt);
    }

    render() {
        this.ctx.clearRect(0, 0, this.width, this.height);
        this.stateManager.render(this.ctx);
    }

    destroy() {
        this.stop();
        window.removeEventListener("resize", this._handleResize);
        this.input.destroy();
    }
}
