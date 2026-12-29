import { BaseState } from "./BaseState.js";

/**
 * Pause state.
 */
export class PauseState extends BaseState {
    update() {
        if (
            this.game.input.wasKeyPressed("Escape") ||
            this.game.input.wasKeyPressed("KeyP")
        ) {
            this.game.stateManager.changeState("play", { resume: true });
        } else if (this.game.input.wasKeyPressed("KeyM")) {
            this.game.stateManager.changeState("menu");
        }
    }

    render(ctx) {
        const { width, height } = this.game;

        ctx.fillStyle = "#0b0e14";
        ctx.fillRect(0, 0, width, height);

        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        ctx.fillStyle = "#e6edf3";
        ctx.font = "bold 36px system-ui, sans-serif";
        ctx.fillText("Paused", width / 2, height / 2 - 20);

        ctx.fillStyle = "#94a3b8";
        ctx.font = "16px system-ui, sans-serif";
        ctx.fillText("Press P or Esc to Resume  |  Press M for Menu", width / 2, height / 2 + 24);
    }
}
