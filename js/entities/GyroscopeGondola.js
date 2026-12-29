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
        this.innerAngle = 0;
        this.rotorAngle = 0;
        this.rotorSpeed = 6.0;
        this.tiltAngle = 0;
    }

    /**
     * Update movement along the cable and gimbal/rotor rotations.
     * @param {number} dt
     * @param {import('../core/InputManager.js').InputManager} input
     * @param {number} cableY Current cable Y at gondola's worldX
     */
    update(dt, input, cableY) {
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
            this.rotorSpeed = Math.min(14, this.rotorSpeed + dt * 8);
        } else if (input.isKeyDown("ArrowDown") || input.isKeyDown("KeyS")) {
            this.rotorSpeed = Math.max(1.5, this.rotorSpeed - dt * 8);
        }

        // Slight pendulum tilt based on horizontal speed
        const targetTilt = (this.speed / this.maxSpeed) * 0.16;
        this.tiltAngle += (targetTilt - this.tiltAngle) * Math.min(1, dt * 6);

        this.outerAngle += dt * 1.1;
        this.innerAngle -= dt * 2.2;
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

        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 5;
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

        ctx.strokeStyle = "#f472b6";
        ctx.lineWidth = 4;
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
        ctx.fillStyle = "#34d399";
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
