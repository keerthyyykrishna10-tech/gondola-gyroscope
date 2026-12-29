/**
 * Renders the gameplay HUD: platform stability, tilt angle, gyroscope energy,
 * action count, level progress, and animated warning indicators.
 */
export class HUD {
    constructor() {
        this._pulseTime = 0;
    }

    update(dt) {
        this._pulseTime += dt;
    }

    /**
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} width
     * @param {number} height
     * @param {object} data
     */
    render(ctx, width, height, data) {
        const {
            gondola,
            platforms,
            actionCount,
            minWorldX,
            maxWorldX,
            levelId,
            gravityIndex = 0,
            crosswindForce = 0,
            syncHoldTime = 0,
            syncTargetTime = 5.0
        } = data;

        // Find worst platform tilt for warning feedback
        let maxPlatformTilt = 0;
        for (const p of platforms) {
            maxPlatformTilt = Math.max(maxPlatformTilt, Math.abs(p.tiltAngle));
        }

        const isDanger = maxPlatformTilt > 0.35 || gondola.stability < 45;
        const isCaution = !isDanger && (maxPlatformTilt > 0.2 || gondola.stability < 70);

        const stabilityColor = isDanger
            ? "#ef4444"
            : isCaution
                ? "#f59e0b"
                : "#34d399";

        // Top-left telemetry panel
        ctx.save();
        ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
        ctx.strokeStyle = isDanger
            ? `rgba(239, 68, 68, ${(0.55 + 0.45 * Math.sin(this._pulseTime * 8)).toFixed(2)})`
            : "rgba(56, 189, 248, 0.35)";
        ctx.lineWidth = isDanger ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.roundRect(14, 14, 310, 114, 10);
        ctx.fill();
        ctx.stroke();

        // 1. Animated Stability Bar
        ctx.fillStyle = "#e2e8f0";
        ctx.font = "bold 12px system-ui, sans-serif";
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText(`STABILITY: ${gondola.stability}%`, 26, 24);

        const barX = 26;
        const barY = 42;
        const barW = 286;
        const barH = 10;
        ctx.fillStyle = "#1e293b";
        ctx.beginPath();
        ctx.roundRect(barX, barY, barW, barH, 5);
        ctx.fill();

        const stabFrac = Math.max(0, Math.min(1, gondola.stability / 100));
        ctx.fillStyle = stabilityColor;
        ctx.beginPath();
        ctx.roundRect(barX, barY, barW * stabFrac, barH, 5);
        ctx.fill();

        // 2. Gyroscope Energy Bar
        const energyPct = Math.round(((gondola.rotorSpeed - 1.5) / (16 - 1.5)) * 100);
        ctx.fillStyle = "#e2e8f0";
        ctx.fillText(`GYRO ENERGY: ${energyPct}%`, 26, 60);

        ctx.fillStyle = "#1e293b";
        ctx.beginPath();
        ctx.roundRect(barX, 78, barW, 8, 4);
        ctx.fill();

        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.roundRect(barX, 78, barW * (energyPct / 100), 8, 4);
        ctx.fill();

        // 3. Tilt Angle & Action Count
        const tiltDeg = ((gondola.tiltAngle * 180) / Math.PI).toFixed(1);
        const platDeg = ((maxPlatformTilt * 180) / Math.PI).toFixed(1);
        ctx.fillStyle = isDanger ? "#fca5a5" : "#94a3b8";
        ctx.font = "12px system-ui, sans-serif";
        ctx.fillText(`Tilt: ${tiltDeg}° (Max Plat: ${platDeg}°)  |  Actions: ${actionCount}`, 26, 98);

        if (gondola.malfunctionTimer > 0) {
            ctx.fillStyle = "#ef4444";
            ctx.font = "bold 12px system-ui, sans-serif";
            ctx.fillText(`⚠ GYRO MALFUNCTION (${gondola.malfunctionTimer.toFixed(1)}s)`, 26, 136);
        }

        if (gondola.controlDisruptionTimer > 0) {
            ctx.fillStyle = "#f59e0b";
            ctx.font = "bold 12px system-ui, sans-serif";
            ctx.fillText(`⚡ CONTROLS INVERTED (${gondola.controlDisruptionTimer.toFixed(1)}s)`, 26, 154);
        }

        // Top-right Level Progress
        const progress = Math.max(0, Math.min(1, (gondola.worldX - minWorldX) / (maxWorldX - minWorldX)));
        const progW = 200;
        const progX = width - progW - 18;
        ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
        ctx.beginPath();
        ctx.roundRect(progX - 10, 14, progW + 20, 44, 10);
        ctx.fill();

        ctx.fillStyle = "#e2e8f0";
        ctx.font = "bold 12px system-ui, sans-serif";
        ctx.fillText(`LEVEL PROGRESS: ${Math.round(progress * 100)}%`, progX, 22);

        ctx.fillStyle = "#1e293b";
        ctx.beginPath();
        ctx.roundRect(progX, 40, progW, 8, 4);
        ctx.fill();

        ctx.fillStyle = "#f472b6";
        ctx.beginPath();
        ctx.roundRect(progX, 40, progW * progress, 8, 4);
        ctx.fill();

        // Gravity Direction Indicator (Level 2 & 5)
        if (levelId === 2 || levelId === 5) {
            const dirs = ["DOWN ↓", "LEFT ←", "UP ↑", "RIGHT →"];
            const untilShift = 5 - (actionCount % 5);
            ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
            ctx.strokeStyle = "#f472b6";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(progX - 10, 66, progW + 20, 42, 10);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = "#f9a8d4";
            ctx.font = "bold 12px system-ui, sans-serif";
            ctx.fillText(`GRAVITY: ${dirs[gravityIndex % 4]}`, progX, 74);
            ctx.fillStyle = "#cbd5e1";
            ctx.font = "11px system-ui, sans-serif";
            ctx.fillText(`Next 90° CW shift in ${untilShift} action(s)`, progX, 91);

            const windDir = crosswindForce >= 0 ? "→" : "←";
            const windStrength = Math.abs(crosswindForce).toFixed(2);
            ctx.fillStyle = "#7dd3fc";
            ctx.fillText(`Crosswind: ${windDir} ${windStrength}x`, progX, 114);
        }

        // Level 5: Independent Node Stability Meters & Synchronized Hold Timer
        if (levelId === 5) {
            const syncY = 136;
            ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
            ctx.strokeStyle = "#34d399";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(progX - 10, syncY, progW + 20, 62, 10);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = "#e2e8f0";
            ctx.font = "bold 11px system-ui, sans-serif";
            ctx.fillText(`SYNC HOLD: ${syncHoldTime.toFixed(1)}s / ${syncTargetTime.toFixed(1)}s`, progX, syncY + 8);

            // Sync progress bar
            ctx.fillStyle = "#1e293b";
            ctx.beginPath();
            ctx.roundRect(progX, syncY + 24, progW, 7, 3);
            ctx.fill();

            ctx.fillStyle = "#34d399";
            ctx.beginPath();
            ctx.roundRect(progX, syncY + 24, progW * Math.min(1, syncHoldTime / syncTargetTime), 7, 3);
            ctx.fill();

            // 5 independent node mini-meters
            const slotW = (progW - 16) / 5;
            platforms.forEach((p, idx) => {
                const sx = progX + idx * (slotW + 4);
                ctx.fillStyle = p.stability >= 70 ? "#34d399" : p.stability >= 45 ? "#f59e0b" : "#ef4444";
                ctx.fillRect(sx, syncY + 38, slotW, 12);
                ctx.fillStyle = "#0f172a";
                ctx.font = "bold 9px system-ui, sans-serif";
                ctx.textAlign = "center";
                ctx.fillText(`${p.stability}%`, sx + slotW / 2, syncY + 40);
            });
            ctx.textAlign = "left";
        }

        // Bottom control hint
        ctx.fillStyle = "rgba(226, 232, 240, 0.75)";
        ctx.font = "12px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(
            "A/D: Move | W/S: Rotor | Q/E & Z/C or Drag: Gimbals | Space: Jolt | P/Esc: Pause",
            width / 2,
            height - 22
        );
        ctx.restore();
    }
}
