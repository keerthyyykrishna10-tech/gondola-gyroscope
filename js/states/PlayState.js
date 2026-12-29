import { BaseState } from "./BaseState.js";
import { ParallaxBackground } from "../environment/ParallaxBackground.js";
import { TramwayEnvironment } from "../environment/TramwayEnvironment.js";
import { GyroscopeGondola } from "../entities/GyroscopeGondola.js";
import { PlatformObject } from "../entities/PlatformObject.js";

/**
 * Active gameplay state with the mountain tramway environment,
 * cable-sheave gyroscope gondola, and suspended platforms.
 */
export class PlayState extends BaseState {
    enter(params = {}) {
        if (!params.resume) {
            this.time = 0;
            this.cameraX = 0;
            this.background = new ParallaxBackground();
            this.tramway = new TramwayEnvironment();
            this.gondola = new GyroscopeGondola(230);
            this.platforms = [
                new PlatformObject(230, 145),
                new PlatformObject(690, 145),
                new PlatformObject(1150, 145)
            ];
        }
    }

    update(dt) {
        this.time += dt;
        const { width, height } = this.game;

        const gondolaScreenX = this.gondola.worldX - this.cameraX;
        const cableY = this.tramway.getCableY(gondolaScreenX, height, this.cameraX);

        this.gondola.update(dt, this.game.input, cableY);

        // Smoothly center camera on the gondola
        const targetCameraX = this.gondola.worldX - width * 0.35;
        this.cameraX += (targetCameraX - this.cameraX) * Math.min(1, dt * 6);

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

        for (const platform of this.platforms) {
            const sx = platform.worldX - this.cameraX;
            if (sx > -150 && sx < width + 150) {
                const cy = this.tramway.getCableY(sx, height, this.cameraX);
                platform.render(ctx, sx, cy, this.time);
            }
        }

        const gondolaScreenX = this.gondola.worldX - this.cameraX;
        this.gondola.render(ctx, gondolaScreenX);

        // HUD hint
        ctx.fillStyle = "rgba(226, 232, 240, 0.85)";
        ctx.font = "14px system-ui, sans-serif";
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText(
            "A/D or Left/Right: Move  |  W/S or Up/Down: Rotor Speed  |  P/Esc: Pause",
            16,
            16
        );
    }
}
