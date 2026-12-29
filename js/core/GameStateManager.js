/**
 * Manages game states and transitions between them.
 */
export class GameStateManager {
    constructor(game) {
        this.game = game;
        this.states = new Map();
        this.currentState = null;
        this.currentStateName = null;
    }

    /**
     * Register a named state instance.
     * @param {string} name
     * @param {import('../states/BaseState.js').BaseState} state
     */
    register(name, state) {
        this.states.set(name, state);
    }

    /**
     * Transition to a registered state by name.
     * @param {string} name
     * @param {object} [params] Optional data passed to the next state's enter()
     */
    changeState(name, params = {}) {
        const nextState = this.states.get(name);
        if (!nextState) {
            throw new Error(`GameStateManager: State "${name}" is not registered.`);
        }

        if (this.currentState) {
            this.currentState.exit();
        }

        this.currentState = nextState;
        this.currentStateName = name;
        this.currentState.enter(params);
    }

    /**
     * Update the active state.
     * @param {number} dt Delta time in seconds
     */
    update(dt) {
        if (this.currentState) {
            this.currentState.update(dt);
        }
    }

    /**
     * Render the active state.
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
        if (this.currentState) {
            this.currentState.render(ctx);
        }
    }
}
