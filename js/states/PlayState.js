import { BaseState } from "./BaseState.js";
import { ParallaxBackground } from "../environment/ParallaxBackground.js";
import { TramwayEnvironment } from "../environment/TramwayEnvironment.js";

/**
 * Active gameplay state with the mountain tramway parallax environment.
 */
export class PlayState extends BaseState {
    enter(params = {}) {
        if (!params.resume) {
            this.cameraX = 0;
            this.angle = 0;
            this.background = new ParallaxBackground();
            this.tramway = new TramwayEnvironment();
        }
    }

    update(dt) {
        this.angle += dt * 1.5;

        // Gentle automatic tramway scroll + optional A/D or Arrow key pan
        let panSpeed = 65;
        if (this.game.input.isKeyDown("ArrowRight") || this.game.input.isKeyDown("KeyD")) {
            panSpeed = 240;
        } else if (this.game.input.isKeyDown("ArrowLeft") || this.game.input.isKeyDown("KeyA")) {
            panSpeed = -180;
        }
        this.cameraX += panSpeed * dt;

        this.background.update(dt);
        this.tramway.update(dt);

        if (
            this.game.input.wasKeyPressed("Escape") ||
            this.game.input.wasKeyPressed("KeyP")
        ) {
            this.game.stateManager.changeState("pause");
        }
    }

    render(ctx) {
        const { width, height } = this.game;

        this.background.render(ctx, width, height, this.cameraX);
        this.tramway.render(ctx, width, height, this.cameraX);

        // HUD hint
        ctx.fillStyle = "rgba(226, 232, 240, 0.85)";
        ctx.font = "14px system-ui, sans-serif";
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText("State: PLAY  |  A/D or Arrows: Pan  |  P/Esc: Pause", 16, 16);
    }
}
