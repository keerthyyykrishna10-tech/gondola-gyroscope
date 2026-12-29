/**
 * Visually distinct suspended platform object with angular tilt physics,
 * external forces/jolts, damping, and gyroscope stabilization.
 */
export class PlatformObject {
    constructor(worldX, hangerLength = 145) {
        this.worldX = worldX;
        this.hangerLength = hangerLength;
        this.width = 116;
        this.height = 18;

        // Angular physics state
        this.tiltAngle = 0;
        this.angularVelocity = 0;
        this.damping = 1.6;
        this.restoringStiffness = 2.4;
        this.maxTilt = 0.55;
        this._joltTimer = 1.5 + Math.random() * 3.0;
        this._joltFlash = 0;
        this.stabilized = false;
        this._stableHoldTime = 0;
        this.locked = false;
        this.hasIndependentGyro = false;
        this.nodeIndex = 0;
        this.stability = 100;
    }

    /**
     * Apply an external angular jolt impulse to the platform.
     * @param {number} impulse
     */
    applyJolt(impulse) {
        this.angularVelocity += impulse;
        this._joltFlash = 0.45;
    }

    /**
     * Update platform tilt physics, external jolts, and gyroscope stabilization.
     * @param {number} dt
     * @param {import('./GyroscopeGondola.js').GyroscopeGondola} gondola
     * @param {number} [gravityIndex=0] 0: Down, 1: Left, 2: Up, 3: Right
     */
    update(dt, gondola, gravityIndex = 0) {
        if (this._joltFlash > 0) {
            this._joltFlash = Math.max(0, this._joltFlash - dt);
        }

        // Periodic external wind/cable jolts
        this._joltTimer -= dt;
        if (this._joltTimer <= 0) {
            const dir = Math.random() < 0.5 ? -1 : 1;
            this.applyJolt(dir * (0.6 + Math.random() * 0.7));
            this._joltTimer = 2.5 + Math.random() * 3.5;
        }

        // Restoring torque from suspension struts + angular damping + gravity direction bias
        const gravityBias = Math.sin((gravityIndex * Math.PI) / 2) * 0.45;
        let netTorque =
            gravityBias -
            this.tiltAngle * this.restoringStiffness -
            this.angularVelocity * this.damping;

        // Gyroscope stabilization when gondola is near this platform
        const dist = Math.abs(gondola.worldX - this.worldX);
        if (dist < 220) {
            const proximity = 1 - dist / 220;
            const gyroGain = (gondola.rotorSpeed * 0.35 + Math.abs(gondola.stabilizingTorque) * 0.8) * proximity;
            netTorque += -this.tiltAngle * gyroGain - this.angularVelocity * (gyroGain * 0.4);

            if (!this.locked && Math.abs(this.tiltAngle) < 0.14) {
                this._stableHoldTime += dt;
                if (this._stableHoldTime >= 1.2) {
                    this.stabilized = true;
                }
            } else {
                this._stableHoldTime = Math.max(0, this._stableHoldTime - dt * 0.5);
            }
        }

        this.angularVelocity += netTorque * dt;
        this.tiltAngle += this.angularVelocity * dt;
        this.tiltAngle = Math.max(-this.maxTilt, Math.min(this.maxTilt, this.tiltAngle));
        this.stability = Math.max(0, Math.min(100, Math.round((1 - Math.abs(this.tiltAngle) / this.maxTilt) * 100)));
    }

    render(ctx, screenX, cableY, time = 0) {
        const py = cableY + this.hangerLength;

        ctx.save();
        // Cable clamp
        ctx.fillStyle = "#f472b6";
        ctx.beginPath();
        ctx.roundRect(screenX - 20, cableY - 6, 40, 10, 4);
        ctx.fill();

        // Pivot around cable clamp and rotate by platform tiltAngle
        ctx.translate(screenX, cableY);
        ctx.rotate(this.tiltAngle);

        const localPy = this.hangerLength;

        // Suspension struts
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-16, 0);
        ctx.lineTo(-38, localPy);
        ctx.moveTo(16, 0);
        ctx.lineTo(38, localPy);
        ctx.stroke();

        // Platform deck
        ctx.fillStyle = "#1e293b";
        ctx.strokeStyle = this.stabilized
            ? "#34d399"
            : this._joltFlash > 0
                ? "#f59e0b"
                : "#38bdf8";
        ctx.lineWidth = this.stabilized ? 3 : 2.5;
        ctx.beginPath();
        ctx.roundRect(-this.width / 2, localPy, this.width, this.height, 6);
        ctx.fill();
        ctx.stroke();

        // Energy railing
        ctx.strokeStyle = "rgba(56, 189, 248, 0.5)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-this.width / 2 + 8, localPy - 10);
        ctx.lineTo(this.width / 2 - 8, localPy - 10);
        ctx.stroke();

        // Pulsing landing lights
        const glow = 0.55 + 0.45 * Math.sin(time * 5 + this.worldX * 0.01);
        ctx.fillStyle = `rgba(52, 211, 153, ${glow.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(-34, localPy + this.height + 4, 3.5, 0, Math.PI * 2);
        ctx.arc(34, localPy + this.height + 4, 3.5, 0, Math.PI * 2);
        ctx.fill();

        // Independent gyroscope ring on Level 3 junction platforms
        if (this.hasIndependentGyro) {
            ctx.save();
            ctx.translate(0, localPy + this.height / 2);
            ctx.rotate(time * (this.locked ? 0.5 : 3.2));
            ctx.strokeStyle = this.locked ? "#64748b" : "#f472b6";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, 12, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        // Stabilization objective badge
        ctx.font = "bold 11px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = this.stabilized ? "#34d399" : this.locked ? "#94a3b8" : "#fbbf24";
        const label = this.hasIndependentGyro
            ? this.stabilized
                ? `✓ NODE ${this.nodeIndex + 1} COMPLETED`
                : this.locked
                    ? `🔒 NODE ${this.nodeIndex + 1} LOCKED`
                    : `● NODE ${this.nodeIndex + 1}: ${this.stability}%`
            : this.stabilized
                ? "✓ STABILIZED"
                : this.locked
                    ? "🔒 LOCKED"
                    : "● STABILIZE";
        ctx.fillText(label, 0, localPy - 20);

        ctx.restore();
    }
}
