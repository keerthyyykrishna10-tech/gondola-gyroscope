import { BaseState } from "./BaseState.js";

/**
 * Title / Menu state.
 */
export class MenuState extends BaseState {
    enter() {
        this.pulseTime = 0;
    }

    update(dt) {
        this.pulseTime += dt;

        if (
            this.game.input.wasKeyPressed("Enter") ||
            this.game.input.wasKeyPressed("Space") ||
            this.game.input.pointerJustPressed
        ) {
            this.game.stateManager.changeState("play");
        }
    }

    render(ctx) {
        const { width, height } = this.game;

        ctx.fillStyle = "#0b0e14";
        ctx.fillRect(0, 0, width, height);

        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        ctx.fillStyle = "#e6edf3";
        ctx.font = "bold 42px system-ui, sans-serif";
        ctx.fillText("Gondola Gyroscope", width / 2, height / 2 - 30);

        const alpha = 0.55 + 0.45 * Math.sin(this.pulseTime * 3);
        ctx.fillStyle = `rgba(139, 148, 158, ${alpha.toFixed(2)})`;
        ctx.font = "18px system-ui, sans-serif";
        ctx.fillText("Press Space, Enter, or Click to Start", width / 2, height / 2 + 28);
    }
}
