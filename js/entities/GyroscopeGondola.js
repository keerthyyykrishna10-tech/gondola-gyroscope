/**
 * Cable-sheave gyroscope gondola with rotating outer/inner gimbal rings,
 * central spinning rotor, cable sheave wheels, and attachment yoke.
 */
export class GyroscopeGondola {
    constructor(worldX = 200) {
        this.worldX = worldX;
        this.y = 0;
        this.speed = 0;
        this.maxSpeed = 260;

        this.outerAngle = 0;
        this.outerVel = 0;
        this.innerAngle = 0;
        this.innerVel = 0;
        this.rotorAngle = 0;
        this.rotorSpeed = 6.0;

        // Platform tilt & gyroscope precession state
        this.tiltAngle = 0;
        this.tiltVel = 0;
        this.precessionPhase = 0;
        this.stabilizingTorque = 0;
        this.stability = 100;
        this._disturbanceTime = 0;

        // Gimbal rotation limits (±135°) and pointer drag tracking
        this.maxGimbalAngle = Math.PI * 0.75;
        this.outerActive = false;
        this.innerActive = false;
        this.outerAtLimit = false;
        this.innerAtLimit = false;
        this._wasPointerDown = false;
        this._lastPointerX = 0;
        this._lastPointerY = 0;
        this.malfunctionTimer = 0;
        this.controlDisruptionTimer = 0;
    }

    triggerMalfunction(duration = 2.5) {
        this.malfunctionTimer = Math.max(this.malfunctionTimer, duration);
    }

    triggerControlDisruption(duration = 2.0) {
        this.controlDisruptionTimer = Math.max(this.controlDisruptionTimer, duration);
    }

    /**
     * Update movement along the cable, gimbal/rotor rotations,
     * gyroscopic precession, and stabilizing torque against platform tilt.
     * @param {number} dt
     * @param {import('../core/InputManager.js').InputManager} input
     * @param {number} cableY Current cable Y at gondola's worldX
     */
    update(dt, input, cableY) {
        this._disturbanceTime += dt;

        let targetSpeed = 65; // Gentle cruise by default
        if (input.isKeyDown("ArrowRight") || input.isKeyDown("KeyD")) {
            targetSpeed = this.maxSpeed;
        } else if (input.isKeyDown("ArrowLeft") || input.isKeyDown("KeyA")) {
            targetSpeed = -this.maxSpeed * 0.75;
        }

        // Smooth acceleration
        this.speed += (targetSpeed - this.speed) * Math.min(1, dt * 5);
        this.worldX += this.speed * dt;

        // Spin up/down central rotor with W/S or Up/Down
        if (input.isKeyDown("ArrowUp") || input.isKeyDown("KeyW")) {
            this.rotorSpeed = Math.min(16, this.rotorSpeed + dt * 9);
        } else if (input.isKeyDown("ArrowDown") || input.isKeyDown("KeyS")) {
            this.rotorSpeed = Math.max(1.5, this.rotorSpeed - dt * 9);
        }

        // Mouse / pointer drag deltas for gimbal rotation
        let dragOuter = 0;
        let dragInner = 0;
        if (input.pointer.isDown) {
            if (this._wasPointerDown) {
                dragOuter = (input.pointer.x - this._lastPointerX) * 0.015;
                dragInner = (input.pointer.y - this._lastPointerY) * 0.015;
            }
            this._lastPointerX = input.pointer.x;
            this._lastPointerY = input.pointer.y;
            this._wasPointerDown = true;
        } else {
            this._wasPointerDown = false;
        }

        if (this.controlDisruptionTimer > 0) {
            this.controlDisruptionTimer = Math.max(0, this.controlDisruptionTimer - dt);
        }

        // Player-controlled outer gimbal rotation (Q / E or horizontal mouse drag)
        let outerInput = 0;
        if (input.isKeyDown("KeyQ")) outerInput -= 1;
        if (input.isKeyDown("KeyE")) outerInput += 1;
        if (this.controlDisruptionTimer > 0) outerInput *= -0.7;
        this.outerActive = outerInput !== 0 || Math.abs(dragOuter) > 0.002;
        this.outerVel += (outerInput * 3.2 - this.outerVel) * Math.min(1, dt * 8);
        this.outerAngle += this.outerVel * dt + dragOuter;
        this.outerAtLimit = Math.abs(this.outerAngle) >= this.maxGimbalAngle;
        this.outerAngle = Math.max(-this.maxGimbalAngle, Math.min(this.maxGimbalAngle, this.outerAngle));

        // Player-controlled inner gimbal rotation (Z / C or vertical mouse drag)
        let innerInput = 0;
        if (input.isKeyDown("KeyZ")) innerInput -= 1;
        if (input.isKeyDown("KeyC")) innerInput += 1;
        if (this.controlDisruptionTimer > 0) innerInput *= -0.7;
        this.innerActive = innerInput !== 0 || Math.abs(dragInner) > 0.002;
        this.innerVel += (innerInput * 4.0 - this.innerVel) * Math.min(1, dt * 8);

        // Gyroscopic precession couples rotor spin with outer gimbal motion
        const precessionRate = (this.rotorSpeed * 0.12) * Math.sin(this.outerAngle);
        this.precessionPhase += precessionRate * dt;
        this.innerAngle += (this.innerVel + precessionRate) * dt + dragInner;
        this.innerAtLimit = Math.abs(this.innerAngle) >= this.maxGimbalAngle;
        this.innerAngle = Math.max(-this.maxGimbalAngle, Math.min(this.maxGimbalAngle, this.innerAngle));

        // External wind/cable disturbance torque trying to tilt the platform
        const windTorque =
            Math.sin(this._disturbanceTime * 1.3) * 0.55 +
            Math.cos(this._disturbanceTime * 2.7) * 0.25 +
            (this.speed / this.maxSpeed) * 0.25;

        if (this.malfunctionTimer > 0) {
            this.malfunctionTimer = Math.max(0, this.malfunctionTimer - dt);
        }

        // Stabilizing torque generated by rotor spin + gimbal alignment
        const gimbalAlignment = Math.cos(this.outerAngle) * 0.5 + 0.5;
        const activeGimbalBoost = Math.abs(this.outerVel) + Math.abs(this.innerVel);
        let gyroStrength = this.rotorSpeed * (0.18 + 0.12 * gimbalAlignment + 0.08 * activeGimbalBoost);
        if (this.malfunctionTimer > 0) {
            gyroStrength *= 0.25;
        }

        this.stabilizingTorque = -this.tiltAngle * gyroStrength - this.tiltVel * (0.9 + this.rotorSpeed * 0.12);

        // Integrate platform tilt
        const netTorque = windTorque + this.stabilizingTorque;
        this.tiltVel += netTorque * dt;
        this.tiltAngle += this.tiltVel * dt;
        this.tiltAngle = Math.max(-0.65, Math.min(0.65, this.tiltAngle));

        // Stability percentage (100% when level, drops as tilt grows)
        this.stability = Math.max(0, Math.min(100, Math.round((1 - Math.abs(this.tiltAngle) / 0.65) * 100)));

        this.rotorAngle += dt * this.rotorSpeed;
        this.y = cableY;
    }

    /**
     * Render the cable sheave, attachment yoke, gyroscope rings, rotor, and cabin.
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} screenX
     */
    render(ctx, screenX) {
        ctx.save();
        ctx.translate(screenX, this.y);

        this._drawCableSheave(ctx);

        // Suspension yoke & gyroscope assembly tilts slightly with motion
        ctx.rotate(this.tiltAngle);
        this._drawAttachmentYoke(ctx);

        const gyroY = 74;
        ctx.save();
        ctx.translate(0, gyroY);
        this._drawOuterGimbal(ctx, 42);
        this._drawInnerGimbal(ctx, 30);
        this._drawCentralRotor(ctx, 18);
        ctx.restore();

        this._drawCabinPod(ctx, 0, gyroY + 50);

        ctx.restore();
    }

    _drawCableSheave(ctx) {
        // Dual sheave wheels gripping the cable
        const wheelOffsets = [-16, 16];
        for (const wx of wheelOffsets) {
            ctx.fillStyle = "#475569";
            ctx.strokeStyle = "#cbd5e1";
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(wx, -4, 9, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = "#38bdf8";
            ctx.beginPath();
            ctx.arc(wx, -4, 3, 0, Math.PI * 2);
            ctx.fill();
        }

        // Top trolley bar
        ctx.fillStyle = "#1e293b";
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-26, -12, 52, 10, 4);
        ctx.fill();
        ctx.stroke();
    }

    _drawAttachmentYoke(ctx) {
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 4;
        ctx.lineCap = "round";

        // Struts from trolley to outer gimbal mounts
        ctx.beginPath();
        ctx.moveTo(-14, -2);
        ctx.lineTo(-42, 74);
        ctx.moveTo(14, -2);
        ctx.lineTo(42, 74);
        ctx.stroke();

        // Mount pins
        ctx.fillStyle = "#f472b6";
        ctx.beginPath();
        ctx.arc(-42, 74, 4, 0, Math.PI * 2);
        ctx.arc(42, 74, 4, 0, Math.PI * 2);
        ctx.fill();
    }

    _drawOuterGimbal(ctx, r) {
        ctx.save();
        ctx.rotate(this.outerAngle);

        ctx.strokeStyle = this.outerAtLimit
            ? "#f59e0b"
            : this.outerActive
                ? "#7dd3fc"
                : "#38bdf8";
        ctx.lineWidth = this.outerActive ? 6.5 : 5;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();

        // Gimbal degree ticks
        ctx.strokeStyle = "#e0f2fe";
        ctx.lineWidth = 2;
        for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * (r - 5), Math.sin(a) * (r - 5));
            ctx.lineTo(Math.cos(a) * (r + 3), Math.sin(a) * (r + 3));
            ctx.stroke();
        }
        ctx.restore();
    }

    _drawInnerGimbal(ctx, r) {
        ctx.save();
        ctx.rotate(this.innerAngle);

        ctx.strokeStyle = this.innerAtLimit
            ? "#f59e0b"
            : this.innerActive
                ? "#f9a8d4"
                : "#f472b6";
        ctx.lineWidth = this.innerActive ? 5.5 : 4;
        ctx.beginPath();
        ctx.ellipse(0, 0, r, r * 0.72, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = "#fdf2f8";
        ctx.beginPath();
        ctx.arc(-r, 0, 3, 0, Math.PI * 2);
        ctx.arc(r, 0, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    _drawCentralRotor(ctx, r) {
        ctx.save();
        ctx.rotate(this.rotorAngle);

        // Glowing rotor vanes
        ctx.fillStyle = this.malfunctionTimer > 0 ? "#ef4444" : "#34d399";
        for (let i = 0; i < 3; i++) {
            ctx.save();
            ctx.rotate((i * Math.PI * 2) / 3);
            ctx.beginPath();
            ctx.roundRect(-3, -r, 6, r, 3);
            ctx.fill();
            ctx.restore();
        }

        // Core hub
        ctx.fillStyle = "#0f172a";
        ctx.strokeStyle = "#34d399";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }

    _drawCabinPod(ctx, x, y) {
        ctx.save();
        ctx.translate(x, y);

        // Pod body
        ctx.fillStyle = "#1e293b";
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(-24, -12, 48, 24, 10);
        ctx.fill();
        ctx.stroke();

        // Glowing viewport
        ctx.fillStyle = "#7dd3fc";
        ctx.beginPath();
        ctx.roundRect(-14, -6, 28, 10, 5);
        ctx.fill();
        ctx.restore();
    }
}
