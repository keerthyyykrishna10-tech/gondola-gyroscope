import { BaseState } from "./BaseState.js";
import { ParallaxBackground } from "../environment/ParallaxBackground.js";
import { TramwayEnvironment } from "../environment/TramwayEnvironment.js";
import { GyroscopeGondola } from "../entities/GyroscopeGondola.js";
import { PlatformObject } from "../entities/PlatformObject.js";
import { CollisionSystem } from "../core/CollisionSystem.js";
import { HUD } from "../ui/HUD.js";

/**
 * Active gameplay state with the mountain tramway environment,
 * cable-sheave gyroscope gondola, and suspended platforms.
 */
export class PlayState extends BaseState {
    enter(params = {}) {
        if (!params.resume) {
            this.time = 0;
            this.cameraX = 0;
            this.level = params.level || { id: 1, name: "Level 1: Alpine Balance", maxWorldX: 1100 };
            this.levelComplete = false;
            this.background = new ParallaxBackground();
            this.tramway = new TramwayEnvironment();
            this.gondola = new GyroscopeGondola(180);

            if (this.level.id === 1) {
                // Level 1: Alpine Balance — one tilting platform with gentle jolts
                const p1 = new PlatformObject(620, 145);
                p1._joltTimer = 2.0;
                this.platforms = [p1];
            } else {
                this.platforms = [
                    new PlatformObject(230, 145),
                    new PlatformObject(690, 145),
                    new PlatformObject(1150, 145)
                ];
                if (this.level.maxWorldX > 1500) this.platforms.push(new PlatformObject(1610, 145));
                if (this.level.maxWorldX > 2000) this.platforms.push(new PlatformObject(2070, 145));
            }
            this.collisionSystem = new CollisionSystem(60, this.level.maxWorldX);
            this.hud = new HUD();
            this.actionCount = 0;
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

        if (this.gondola.worldX >= this.collisionSystem.maxWorldX - 20) {
            this.levelComplete = true;
            if (this.game.input.wasKeyPressed("Enter") || this.game.input.pointerJustPressed) {
                this.game.stateManager.changeState("menu");
            }
        }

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
        this.hud.update(dt);

        // Count discrete player actions (gimbal/rotor/jolt inputs)
        if (
            this.game.input.wasKeyPressed("KeyQ") ||
            this.game.input.wasKeyPressed("KeyE") ||
            this.game.input.wasKeyPressed("KeyZ") ||
            this.game.input.wasKeyPressed("KeyC") ||
            this.game.input.wasKeyPressed("KeyW") ||
            this.game.input.wasKeyPressed("KeyS") ||
            this.game.input.wasKeyPressed("Space") ||
            this.game.input.pointerJustPressed
        ) {
            this.actionCount += 1;
        }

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

        this.hud.render(ctx, width, height, {
            gondola: this.gondola,
            platforms: this.platforms,
            actionCount: this.actionCount,
            minWorldX: this.collisionSystem.minWorldX,
            maxWorldX: this.collisionSystem.maxWorldX
        });

        if (this.level.id === 1 && !this.levelComplete) {
            this._drawTutorial(ctx, width);
        }

        if (this.levelComplete) {
            ctx.save();
            ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
            ctx.strokeStyle = "#34d399";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(width / 2 - 210, height / 2 - 55, 420, 110, 12);
            ctx.fill();
            ctx.stroke();

            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillStyle = "#34d399";
            ctx.font = "bold 24px system-ui, sans-serif";
            ctx.fillText(`${this.level.name} Complete!`, width / 2, height / 2 - 14);
            ctx.fillStyle = "#e2e8f0";
            ctx.font = "14px system-ui, sans-serif";
            ctx.fillText("Press Enter or Click to return to Menu", width / 2, height / 2 + 22);
            ctx.restore();
        }
    }

    _drawTutorial(ctx, width) {
        let msg = "Tutorial: Use A / D or Left / Right to glide toward the suspended platform.";
        if (this.gondola.worldX > 420 && this.gondola.worldX < 820) {
            msg = "Tutorial: Rotate gimbals (Q/E & Z/C or Mouse Drag) to stabilize the tilting platform!";
        } else if (this.gondola.worldX >= 820) {
            msg = "Tutorial: Great! Keep the gondola balanced to the end of the cable.";
        }

        ctx.save();
        ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(width / 2 - 290, 72, 580, 34, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#e0f2fe";
        ctx.font = "13px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(msg, width / 2, 89);
        ctx.restore();
    }
}
