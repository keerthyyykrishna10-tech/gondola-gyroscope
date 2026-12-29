import { BaseState } from "./BaseState.js";
import { ParallaxBackground } from "../environment/ParallaxBackground.js";
import { TramwayEnvironment } from "../environment/TramwayEnvironment.js";

const LEVELS = [
    { id: 1, name: "Level 1: Alpine Balance", maxWorldX: 1100 },
    { id: 2, name: "Level 2: Gravity Shift", maxWorldX: 1840 },
    { id: 3, name: "Level 3: Suspended Junction", maxWorldX: 1650 },
    { id: 4, name: "Level 4: Storm Corridor", maxWorldX: 2100 },
    { id: 5, name: "Level 5: Summit Synchronization", maxWorldX: 2400 }
];

/**
 * Attractive main menu with animated mountain tramway scenery,
 * Play, Level Selection, Instructions, Sound toggle, and smooth transitions.
 */
export class MenuState extends BaseState {
    enter() {
        this.time = 0;
        this.cameraX = 0;
        this.background = new ParallaxBackground();
        this.tramway = new TramwayEnvironment();

        this.selectedLevelIdx = 0;
        this.showInstructions = false;
        if (this.game.soundEnabled === undefined) {
            this.game.soundEnabled = true;
        }
        if (!this.game.progression) {
            try {
                const saved = JSON.parse(localStorage.getItem("gondola_gyro_progress") || "null");
                this.game.progression = saved || { unlockedLevel: 1, completed: [] };
            } catch {
                this.game.progression = { unlockedLevel: 1, completed: [] };
            }
        }

        // Smooth fade-in / fade-out transition
        this.fadeAlpha = 1;
        this.transitioningOut = false;
        this._buttons = [];
    }

    update(dt) {
        this.time += dt;
        this.cameraX += 40 * dt;
        this.background.update(dt);
        this.tramway.update(dt);

        if (this.transitioningOut) {
            this.fadeAlpha = Math.min(1, this.fadeAlpha + dt * 2.5);
            if (this.fadeAlpha >= 1) {
                this.game.stateManager.changeState("play", {
                    level: LEVELS[this.selectedLevelIdx]
                });
            }
            return;
        }

        if (this.fadeAlpha > 0) {
            this.fadeAlpha = Math.max(0, this.fadeAlpha - dt * 2.5);
        }

        const input = this.game.input;

        if (input.wasKeyPressed("Enter") || input.wasKeyPressed("Space")) {
            if (this.showInstructions) {
                this.showInstructions = false;
            } else {
                this.transitioningOut = true;
            }
        }

        if (input.pointerJustPressed) {
            const { x, y } = input.pointer;
            if (this.showInstructions) {
                this.showInstructions = false;
                return;
            }
            for (const btn of this._buttons) {
                if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
                    btn.onClick();
                    break;
                }
            }
        }
    }

    render(ctx) {
        const { width, height } = this.game;

        this.background.render(ctx, width, height, this.cameraX);
        this.tramway.render(ctx, width, height, this.cameraX);

        // Subtle dark vignette for menu readability
        ctx.fillStyle = "rgba(9, 13, 31, 0.45)";
        ctx.fillRect(0, 0, width, height);

        const cx = width / 2;
        const cy = height / 2;

        // Title
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#e0f2fe";
        ctx.font = "bold 44px system-ui, sans-serif";
        ctx.fillText("GONDOLA GYROSCOPE", cx, cy - 135);

        ctx.fillStyle = "#7dd3fc";
        ctx.font = "16px system-ui, sans-serif";
        ctx.fillText("Space-Mountain Tramway Stabilizer", cx, cy - 95);

        // Build interactive buttons
        const btnW = 270;
        const btnH = 44;
        const gap = 14;
        const startY = cy - 45;

        const selectedLvl = LEVELS[this.selectedLevelIdx];
        const isUnlocked = selectedLvl.id <= this.game.progression.unlockedLevel;
        const isCompleted = this.game.progression.completed.includes(selectedLvl.id);
        const levelLabel = isCompleted
            ? `✓ ${selectedLvl.name}`
            : isUnlocked
                ? selectedLvl.name
                : `🔒 ${selectedLvl.name}`;

        this._buttons = [
            {
                label: isUnlocked ? "PLAY" : "LOCKED",
                x: cx - btnW / 2,
                y: startY,
                w: btnW,
                h: btnH,
                primary: isUnlocked,
                onClick: () => {
                    if (isUnlocked) {
                        this.transitioningOut = true;
                    }
                }
            },
            {
                label: levelLabel,
                x: cx - btnW / 2,
                y: startY + (btnH + gap),
                w: btnW,
                h: btnH,
                onClick: () => {
                    this.selectedLevelIdx = (this.selectedLevelIdx + 1) % LEVELS.length;
                }
            },
            {
                label: "INSTRUCTIONS",
                x: cx - btnW / 2,
                y: startY + (btnH + gap) * 2,
                w: btnW,
                h: btnH,
                onClick: () => {
                    this.showInstructions = true;
                }
            },
            {
                label: `SOUND: ${this.game.soundEnabled ? "ON" : "OFF"}`,
                x: cx - btnW / 2,
                y: startY + (btnH + gap) * 3,
                w: btnW,
                h: btnH,
                onClick: () => {
                    this.game.soundEnabled = !this.game.soundEnabled;
                }
            }
        ];

        const { x: mx, y: my } = this.game.input.pointer;
        for (const btn of this._buttons) {
            const hovered = mx >= btn.x && mx <= btn.x + btn.w && my >= btn.y && my <= btn.y + btn.h;
            ctx.fillStyle = btn.primary
                ? hovered ? "#0284c7" : "#0ea5e9"
                : hovered ? "rgba(51, 65, 85, 0.9)" : "rgba(15, 23, 42, 0.82)";
            ctx.strokeStyle = btn.primary ? "#7dd3fc" : "rgba(148, 163, 184, 0.5)";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 10);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = "#f8fafc";
            ctx.font = "bold 15px system-ui, sans-serif";
            ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2);
        }

        if (this.showInstructions) {
            this._drawInstructionsModal(ctx, width, height);
        }

        if (this.fadeAlpha > 0) {
            ctx.fillStyle = `rgba(9, 13, 31, ${this.fadeAlpha.toFixed(2)})`;
            ctx.fillRect(0, 0, width, height);
        }
    }

    _drawInstructionsModal(ctx, width, height) {
        ctx.fillStyle = "rgba(9, 13, 31, 0.78)";
        ctx.fillRect(0, 0, width, height);

        const mw = Math.min(460, width - 40);
        const mh = 250;
        const mx = (width - mw) / 2;
        const my = (height - mh) / 2;

        ctx.fillStyle = "#0f172a";
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(mx, my, mw, mh, 12);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = "center";
        ctx.fillStyle = "#e0f2fe";
        ctx.font = "bold 20px system-ui, sans-serif";
        ctx.fillText("HOW TO PLAY", width / 2, my + 32);

        ctx.textAlign = "left";
        ctx.fillStyle = "#cbd5e1";
        ctx.font = "14px system-ui, sans-serif";
        const lines = [
            "• A / D or Left / Right: Move gondola along the cable",
            "• W / S or Up / Down: Adjust central rotor energy",
            "• Q / E & Z / C (or Mouse Drag): Rotate gimbal rings",
            "• Space: Trigger test jolt on platforms",
            "• Keep platforms stabilized as you reach the end!"
        ];
        lines.forEach((line, i) => {
            ctx.fillText(line, mx + 26, my + 74 + i * 28);
        });

        ctx.textAlign = "center";
        ctx.fillStyle = "#7dd3fc";
        ctx.font = "bold 13px system-ui, sans-serif";
        ctx.fillText("Click anywhere or press Space to close", width / 2, my + mh - 24);
    }
}
