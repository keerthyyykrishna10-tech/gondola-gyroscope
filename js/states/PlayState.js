import { BaseState } from "./BaseState.js";
import { ParallaxBackground } from "../environment/ParallaxBackground.js";
import { TramwayEnvironment } from "../environment/TramwayEnvironment.js";
import { GyroscopeGondola } from "../entities/GyroscopeGondola.js";
import { PlatformObject } from "../entities/PlatformObject.js";
import { CollisionSystem } from "../core/CollisionSystem.js";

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
            this.collisionSystem = new CollisionSystem(60, 1360);
        }
    }

    update(dt) {
        this.time += dt;
        const { width, height } = this.game;

        const gondolaScreenX = this.gondola.worldX - this.cameraX;
        const cableY = this.tramway.getCableY(gondolaScreenX, height, this.cameraX);

        this.gondola.update(dt, this.game.input, cableY);

        for (const platform of this.platforms) {
            platform.update(dt, this.gondola);
        }

        this.collisionSystem.update(this.gondola, this.platforms);

        // Press Space to trigger an external jolt on nearby platforms
        if (this.game.input.wasKeyPressed("Space")) {
            const dir = Math.random() < 0.5 ? -1 : 1;
            this.gondola.tiltVel += dir * 0.9;
            for (const platform of this.platforms) {
                platform.applyJolt(dir * 1.1);
            }
        }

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

        // HUD & Gyroscope telemetry
        ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
        ctx.beginPath();
        ctx.roundRect(12, 12, 470, 52, 8);
        ctx.fill();

        ctx.fillStyle = "rgba(226, 232, 240, 0.92)";
        ctx.font = "13px system-ui, sans-serif";
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        const tiltDeg = ((this.gondola.tiltAngle * 180) / Math.PI).toFixed(1);
        const rpm = Math.round(this.gondola.rotorSpeed * 60);
        ctx.fillText(
            `Stability: ${this.gondola.stability}%   |   Rotor: ${rpm} RPM   |   Tilt: ${tiltDeg}°`,
            22,
            20
        );
        ctx.fillStyle = "rgba(148, 163, 184, 0.9)";
        ctx.font = "12px system-ui, sans-serif";
        ctx.fillText(
            "A/D: Move | W/S: Rotor | Q/E & Z/C or Mouse Drag: Gimbals | P/Esc: Pause",
            22,
            40
        );
    }
}
