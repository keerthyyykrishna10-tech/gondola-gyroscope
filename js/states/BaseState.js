/**
 * Base class for all game states.
 */
export class BaseState {
    /**
     * @param {import('../core/Game.js').Game} game
     */
    constructor(game) {
        this.game = game;
    }

    /** Called when transitioning into this state. */
    enter(params = {}) {}

    /** Called when transitioning out of this state. */
    exit() {}

    /**
     * Update state logic.
     * @param {number} dt Delta time in seconds
     */
    update(dt) {}

    /**
     * Render state visuals.
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {}
}
