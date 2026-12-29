import { BaseState } from "./BaseState.js";

/**
 * Active gameplay state (placeholder gyroscope animation for Phase 01).
 */
export class PlayState extends BaseState {
    enter(params = {}) {
        if (!params.resume) {
            this.angle = 0;
        }
    }

    update(dt) {
        this.angle += dt * 1.5;

        if (
            this.game.input.wasKeyPressed("Escape") ||
            this.game.input.wasKeyPressed("KeyP")
        ) {
            this.game.stateManager.changeState("pause");
        }
    }

    render(ctx) {
        const { width, height } = this.game;
        const cx = width / 2;
        const cy = height / 2;
        const radius = Math.min(width, height) * 0.18;

        ctx.fillStyle = "#0f172a";
        ctx.fillRect(0, 0, width, height);

        // Simple rotating gyroscope rings to verify the animation loop
        ctx.save();
        ctx.translate(cx, cy);

        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.rotate(this.angle);
        ctx.strokeStyle = "#f472b6";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, radius * 0.85, radius * 0.35, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.rotate(Math.PI / 2);
        ctx.strokeStyle = "#34d399";
        ctx.beginPath();
        ctx.ellipse(0, 0, radius * 0.85, radius * 0.35, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();

        ctx.fillStyle = "#94a3b8";
        ctx.font = "14px system-ui, sans-serif";
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText("State: PLAY  |  Press P or Esc to Pause", 16, 16);
    }
}
