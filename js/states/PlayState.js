import { BaseState } from "./BaseState.js";
import { ParallaxBackground } from "../environment/ParallaxBackground.js";
import { TramwayEnvironment } from "../environment/TramwayEnvironment.js";
import { GyroscopeGondola } from "../entities/GyroscopeGondola.js";
import { PlatformObject } from "../entities/PlatformObject.js";
import { CollisionSystem } from "../core/CollisionSystem.js";
import { HUD } from "../ui/HUD.js";
import { AudioManager } from "../audio/AudioManager.js";
import { ParticleSystem } from "../effects/ParticleSystem.js";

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
            this.levelStatus = "playing"; // "playing" | "won" | "lost"
            this.survivalTime = 0;
            this.targetSurvivalTime = 25;
            this.dangerTimer = 0;
            this.syncHoldTime = 0;
            this.syncTargetTime = 5.0;
            this.background = new ParallaxBackground();
            this.tramway = new TramwayEnvironment();
            this.gondola = new GyroscopeGondola(180);

            if (this.level.id === 1) {
                // Level 1: Alpine Balance — one tilting platform with gentle jolts
                const p1 = new PlatformObject(620, 145);
                p1._joltTimer = 2.0;
                this.platforms = [p1];
            } else if (this.level.id === 3) {
                // Level 3: Suspended Junction — 3 connected platforms with independent gyros
                this.platforms = [380, 820, 1260].map((wx, idx) => {
                    const p = new PlatformObject(wx, 145);
                    p.hasIndependentGyro = true;
                    p.nodeIndex = idx;
                    p.locked = idx > 0;
                    p._joltTimer = 1.5 + idx * 0.9;
                    return p;
                });
            } else if (this.level.id === 4) {
                // Level 4: Storm Corridor — 4 platforms with heavy jolts & malfunctions
                this.platforms = [420, 860, 1300, 1740].map((wx) => {
                    const p = new PlatformObject(wx, 145);
                    p._joltTimer = 1.2 + Math.random() * 1.5;
                    return p;
                });
            } else if (this.level.id === 4) {
            // Level 4: Storm Corridor — powerful crosswinds, rapid cable sway & malfunctions
            this.crosswindForce =
                Math.sin(this.time * 2.4) * 1.5 +
                Math.cos(this.time * 5.2) * 0.9;
            swayOffset = this.crosswindForce * 22;
            this.gondola.tiltVel += this.crosswindForce * 0.55 * dt;
            for (const p of this.platforms) {
                p.angularVelocity += this.crosswindForce * 0.75 * dt;
            }
            this._malfunctionCooldown -= dt;
            if (this._malfunctionCooldown <= 0) {
                this.gondola.triggerMalfunction(2.5);
                this._malfunctionCooldown = 8.0 + Math.random() * 3.0;
            }

            // Unpredictable wind bursts & unstable cable connections
            this._windBurstTimer -= dt;
            if (this._windBurstTimer <= 0) {
                const burstDir = Math.random() < 0.5 ? -1 : 1;
                this.crosswindForce += burstDir * 1.8;
                const targetPlat = this.platforms[Math.floor(Math.random() * this.platforms.length)];
                if (targetPlat) targetPlat.applyJolt(burstDir * 1.15);
                this._windBurstTimer = 3.5 + Math.random() * 3.5;
            }

            // Temporary control disruptions
            this._disruptionCooldown -= dt;
            if (this._disruptionCooldown <= 0) {
                this.gondola.triggerControlDisruption(2.0);
                this._disruptionCooldown = 9.5 + Math.random() * 4.0;
            }
        } else if (this.level.id === 5) {
            // Level 5: Combined powerful crosswinds + rotating gravity + heavy jolts
            this.crosswindForce =
                Math.sin(this.time * 2.1) * 1.35 +
                Math.cos(this.time * 4.6) * 0.8;
            swayOffset = this.crosswindForce * 18;
            this.gondola.tiltVel += this.crosswindForce * 0.5 * dt;
            for (const p of this.platforms) {
                p.angularVelocity += this.crosswindForce * 0.65 * dt;
            }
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
            if (!this.game.audio) {
                this.game.audio = new AudioManager(this.game);
            }
            this.game.audio.startAmbient();
            this.particles = new ParticleSystem();
            this.fadeAlpha = 1;
            this.actionCount = 0;
            this.gravityIndex = 0;
            this.crosswindForce = 0;
            this._malfunctionCooldown = 7.0;
            this._windBurstTimer = 4.5;
            this._disruptionCooldown = 9.0;
        }
    }

    update(dt) {
        if (this.levelStatus !== "playing") {
            if (this.levelStatus === "lost" && this.game.input.wasKeyPressed("KeyR")) {
                this.game.stateManager.changeState("play", { level: this.level });
                return;
            }
            if (this.game.input.wasKeyPressed("Enter") || this.game.input.pointerJustPressed) {
                this.game.stateManager.changeState("menu");
            }
            return;
        }

        this.time += dt;
        this.survivalTime += dt;
        if (this.fadeAlpha > 0) {
            this.fadeAlpha = Math.max(0, this.fadeAlpha - dt * 2.5);
        }
        const { width, height } = this.game;

        // Level 2: Dynamic crosswind causing cable sway & stronger platform disturbance
        let swayOffset = 0;
        if (this.level.id === 2) {
            this.crosswindForce =
                Math.sin(this.time * 1.8) * 1.15 +
                Math.sin(this.time * 4.3 + 1.1) * 0.65;
            swayOffset = this.crosswindForce * 16;
            this.gondola.tiltVel += this.crosswindForce * 0.45 * dt;
            for (const p of this.platforms) {
                p.angularVelocity += this.crosswindForce * 0.6 * dt;
            }
        } else if (this.level.id === 4) {
            // Level 4: Storm Corridor — powerful crosswinds, rapid cable sway & malfunctions
            this.crosswindForce =
                Math.sin(this.time * 2.4) * 1.5 +
                Math.cos(this.time * 5.2) * 0.9;
            swayOffset = this.crosswindForce * 22;
            this.gondola.tiltVel += this.crosswindForce * 0.55 * dt;
            for (const p of this.platforms) {
                p.angularVelocity += this.crosswindForce * 0.75 * dt;
            }
            this._malfunctionCooldown -= dt;
            if (this._malfunctionCooldown <= 0) {
                this.gondola.triggerMalfunction(2.5);
                this._malfunctionCooldown = 8.0 + Math.random() * 3.0;
            }

            // Unpredictable wind bursts & unstable cable connections
            this._windBurstTimer -= dt;
            if (this._windBurstTimer <= 0) {
                const burstDir = Math.random() < 0.5 ? -1 : 1;
                this.crosswindForce += burstDir * 1.8;
                const targetPlat = this.platforms[Math.floor(Math.random() * this.platforms.length)];
                if (targetPlat) targetPlat.applyJolt(burstDir * 1.15);
                this._windBurstTimer = 3.5 + Math.random() * 3.5;
            }

            // Temporary control disruptions
            this._disruptionCooldown -= dt;
            if (this._disruptionCooldown <= 0) {
                this.gondola.triggerControlDisruption(2.0);
                this._disruptionCooldown = 9.5 + Math.random() * 4.0;
            }
        } else if (this.level.id === 5) {
            // Level 5: Combined powerful crosswinds + rotating gravity + heavy jolts
            this.crosswindForce =
                Math.sin(this.time * 2.1) * 1.35 +
                Math.cos(this.time * 4.6) * 0.8;
            swayOffset = this.crosswindForce * 18;
            this.gondola.tiltVel += this.crosswindForce * 0.5 * dt;
            for (const p of this.platforms) {
                p.angularVelocity += this.crosswindForce * 0.65 * dt;
            }
        } else {
            this.crosswindForce = 0;
        }

        const gondolaScreenX = this.gondola.worldX - this.cameraX;
        const cableY = this.tramway.getCableY(gondolaScreenX, height, this.cameraX, swayOffset);

        this.gondola.update(dt, this.game.input, cableY);

        for (let i = 0; i < this.platforms.length; i++) {
            const platform = this.platforms[i];
            platform.update(dt, this.gondola, this.gravityIndex);
            // Level 3: Unlock next junction platform in sequence
            if (this.level.id === 3 && platform.stabilized && i + 1 < this.platforms.length) {
                this.platforms[i + 1].locked = false;
            }
        }

        // Level 3: Independent node gyroscope boost with keys 1, 2, 3
        if (this.level.id === 3) {
            ["Digit1", "Digit2", "Digit3"].forEach((code, idx) => {
                const node = this.platforms[idx];
                if (node && !node.locked && this.game.input.wasKeyPressed(code)) {
                    node.angularVelocity *= 0.3;
                    node.tiltAngle *= 0.6;
                    this.actionCount += 1;
                }
            });
        }

        this.collisionSystem.update(this.gondola, this.platforms);

        if (this.gondola.outerActive || this.gondola.innerActive) {
            this.game.audio?.playGyro(this.gondola.rotorSpeed / 6);
            this.particles.emitSpark(gondolaScreenX, cableY + 74, "#7dd3fc");
        }
        this.particles.update(dt);

        // Check lose condition: prolonged critical tilt or stability collapse
        const hasCriticalTilt = this.platforms.some((p) => Math.abs(p.tiltAngle) >= p.maxTilt * 0.92);
        if (hasCriticalTilt || this.gondola.stability <= 15) {
            this.game.audio?.playWarning();
            this.dangerTimer += dt;
            if (this.dangerTimer >= 1.5) {
                this.levelStatus = "lost";
            }
        } else if (this.level.id === 4) {
            // Level 4: Storm Corridor — powerful crosswinds, rapid cable sway & malfunctions
            this.crosswindForce =
                Math.sin(this.time * 2.4) * 1.5 +
                Math.cos(this.time * 5.2) * 0.9;
            swayOffset = this.crosswindForce * 22;
            this.gondola.tiltVel += this.crosswindForce * 0.55 * dt;
            for (const p of this.platforms) {
                p.angularVelocity += this.crosswindForce * 0.75 * dt;
            }
            this._malfunctionCooldown -= dt;
            if (this._malfunctionCooldown <= 0) {
                this.gondola.triggerMalfunction(2.5);
                this._malfunctionCooldown = 8.0 + Math.random() * 3.0;
            }

            // Unpredictable wind bursts & unstable cable connections
            this._windBurstTimer -= dt;
            if (this._windBurstTimer <= 0) {
                const burstDir = Math.random() < 0.5 ? -1 : 1;
                this.crosswindForce += burstDir * 1.8;
                const targetPlat = this.platforms[Math.floor(Math.random() * this.platforms.length)];
                if (targetPlat) targetPlat.applyJolt(burstDir * 1.15);
                this._windBurstTimer = 3.5 + Math.random() * 3.5;
            }

            // Temporary control disruptions
            this._disruptionCooldown -= dt;
            if (this._disruptionCooldown <= 0) {
                this.gondola.triggerControlDisruption(2.0);
                this._disruptionCooldown = 9.5 + Math.random() * 4.0;
            }
        } else if (this.level.id === 5) {
            // Level 5: Combined powerful crosswinds + rotating gravity + heavy jolts
            this.crosswindForce =
                Math.sin(this.time * 2.1) * 1.35 +
                Math.cos(this.time * 4.6) * 0.8;
            swayOffset = this.crosswindForce * 18;
            this.gondola.tiltVel += this.crosswindForce * 0.5 * dt;
            for (const p of this.platforms) {
                p.angularVelocity += this.crosswindForce * 0.65 * dt;
            }
        } else {
            this.dangerTimer = Math.max(0, this.dangerTimer - dt * 0.5);
        }

        // Check win condition: in Level 2+, all platforms must be stabilized
        const allStabilized = this.platforms.every((p) => p.stabilized);
        const reachedEnd = this.gondola.worldX >= this.collisionSystem.maxWorldX - 20;
        const survived = this.survivalTime >= this.targetSurvivalTime && this.gondola.stability >= 40;

        if (this.level.id === 5) {
            const allStableNow = this.platforms.every((p) => p.stability >= 70);
            if (allStableNow) {
                this.syncHoldTime += dt;
            } else {
                this.syncHoldTime = Math.max(0, this.syncHoldTime - dt * 0.6);
            }
            if (this.syncHoldTime >= this.syncTargetTime) {
                this._markLevelWon();
            }
        } else if (this.level.id === 1 ? (reachedEnd || survived) : (allStabilized && (reachedEnd || survived))) {
            this._markLevelWon();
        }
    }

    _markLevelWon() {
        this.levelStatus = "won";
        this.game.audio?.playStabilized();
        const prog = this.game.progression || { unlockedLevel: 1, completed: [] };
        if (!prog.completed.includes(this.level.id)) {
            prog.completed.push(this.level.id);
        }
        prog.unlockedLevel = Math.max(prog.unlockedLevel, Math.min(5, this.level.id + 1));
        this.game.progression = prog;
        try {
            localStorage.setItem("gondola_gyro_progress", JSON.stringify(prog));
        } catch {
            // Ignore storage errors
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

            // Level 2 & 5: 90-degree clockwise gravity shift every 5 actions
            if (this.level.id === 2 || this.level.id === 5) {
                const nextGravity = Math.floor(this.actionCount / 5) % 4;
                if (nextGravity !== this.gravityIndex) {
                    this.gravityIndex = nextGravity;
                    this.gondola.tiltVel += 0.65;
                    for (const p of this.platforms) {
                        p.applyJolt(0.75);
                    }
                }
            }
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
        this.particles.render(ctx);

        this.hud.render(ctx, width, height, {
            gondola: this.gondola,
            platforms: this.platforms,
            actionCount: this.actionCount,
            minWorldX: this.collisionSystem.minWorldX,
            maxWorldX: this.collisionSystem.maxWorldX,
            levelId: this.level.id,
            gravityIndex: this.gravityIndex,
            crosswindForce: this.crosswindForce,
            syncHoldTime: this.syncHoldTime,
            syncTargetTime: this.syncTargetTime
        });

        if (this.level.id === 1 && this.levelStatus === "playing") {
            this._drawTutorial(ctx, width);
        }

        if (this.levelStatus !== "playing") {
            const won = this.levelStatus === "won";
            ctx.save();
            ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
            ctx.strokeStyle = won ? "#34d399" : "#ef4444";
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.roundRect(width / 2 - 220, height / 2 - 70, 440, 140, 12);
            ctx.fill();
            ctx.stroke();

            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillStyle = won ? "#34d399" : "#ef4444";
            ctx.font = "bold 24px system-ui, sans-serif";
            ctx.fillText(
                won ? `${this.level.name} Complete!` : "Stabilization Failed!",
                width / 2,
                height / 2 - 30
            );

            ctx.fillStyle = "#cbd5e1";
            ctx.font = "14px system-ui, sans-serif";
            ctx.fillText(
                `Survival Time: ${this.survivalTime.toFixed(1)}s  |  Stability: ${this.gondola.stability}%`,
                width / 2,
                height / 2 + 2
            );

            ctx.fillStyle = "#94a3b8";
            ctx.font = "13px system-ui, sans-serif";
            ctx.fillText(
                won
                    ? "Press Enter or Click to return to Menu"
                    : "Press R to Retry  |  Enter or Click for Menu",
                width / 2,
                height / 2 + 36
            );
            ctx.restore();
        }

        if (this.fadeAlpha > 0) {
            ctx.fillStyle = `rgba(9, 13, 31, ${this.fadeAlpha.toFixed(2)})`;
            ctx.fillRect(0, 0, width, height);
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
