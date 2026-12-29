/**
 * Renders the foreground/midground mountain tramway:
 * support towers with glowing beacons, catenary cables, suspended platforms,
 * and drifting snow particles.
 */
export class TramwayEnvironment {
    constructor() {
        this.towerSpacing = 460;
        this.snowflakes = this._createSnowflakes(55);
        this.time = 0;
    }

    _createSnowflakes(count) {
        const flakes = [];
        for (let i = 0; i < count; i++) {
            flakes.push({
                x: Math.random(),
                y: Math.random(),
                r: 1.2 + Math.random() * 2.2,
                speedY: 18 + Math.random() * 32,
                drift: 10 + Math.random() * 20,
                phase: Math.random() * Math.PI * 2
            });
        }
        return flakes;
    }

    update(dt) {
        this.time += dt;
        for (const f of this.snowflakes) {
            f.y += (f.speedY * dt) / 720;
            f.x += (Math.sin(this.time * 1.5 + f.phase) * f.drift * dt) / 1280;
            if (f.y > 1) f.y -= 1;
            if (f.x > 1) f.x -= 1;
            if (f.x < 0) f.x += 1;
        }
    }

    /**
     * Returns the cable Y position at a given screen X for a given tower span.
     */
    getCableY(screenX, height, cameraX, swayOffset = 0) {
        const worldX = screenX + cameraX;
        const spanIndex = Math.floor(worldX / this.towerSpacing);
        const t = (worldX - spanIndex * this.towerSpacing) / this.towerSpacing;

        const y1 = this._towerTopY(spanIndex, height);
        const y2 = this._towerTopY(spanIndex + 1, height);
        const sag = (38 + swayOffset) * 4 * t * (1 - t); // Parabolic catenary sag + crosswind sway
        return y1 + (y2 - y1) * t + sag;
    }

    _towerTopY(index, height) {
        const wave = Math.sin(index * 1.4) * (height * 0.06);
        return height * 0.34 + wave;
    }

    render(ctx, width, height, cameraX) {
        const firstIndex = Math.floor(cameraX / this.towerSpacing) - 1;
        const lastIndex = Math.ceil((cameraX + width) / this.towerSpacing) + 1;

        this._drawCables(ctx, firstIndex, lastIndex, height, cameraX);

        for (let i = firstIndex; i <= lastIndex; i++) {
            const screenX = i * this.towerSpacing - cameraX;
            const topY = this._towerTopY(i, height);
            this._drawTower(ctx, screenX, topY, height);

            // Place a suspended platform near the midpoint of every other span
            if (i % 2 === 0) {
                const midX = screenX + this.towerSpacing * 0.5;
                const cableY = this.getCableY(midX, height, cameraX);
                this._drawSuspendedPlatform(ctx, midX, cableY);
            }
        }

        this._drawSnow(ctx, width, height);
    }

    _drawCables(ctx, firstIndex, lastIndex, height, cameraX) {
        ctx.save();
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 3;

        for (let i = firstIndex; i < lastIndex; i++) {
            const x1 = i * this.towerSpacing - cameraX;
            const y1 = this._towerTopY(i, height);
            const x2 = (i + 1) * this.towerSpacing - cameraX;
            const y2 = this._towerTopY(i + 1, height);

            const cx = (x1 + x2) / 2;
            const cy = (y1 + y2) / 2 + 76; // Control point for parabolic sag

            // Main haul cable
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.quadraticCurveTo(cx, cy, x2, y2);
            ctx.stroke();

            // Secondary guide cable slightly above
            ctx.strokeStyle = "rgba(148, 163, 184, 0.55)";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(x1, y1 - 10);
            ctx.quadraticCurveTo(cx, cy - 10, x2, y2 - 10);
            ctx.stroke();

            ctx.strokeStyle = "#cbd5e1";
            ctx.lineWidth = 3;
        }
        ctx.restore();
    }

    _drawTower(ctx, x, topY, height) {
        ctx.save();
        // Steel pylon legs
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 7;
        ctx.lineCap = "round";

        ctx.beginPath();
        ctx.moveTo(x - 24, height);
        ctx.lineTo(x - 6, topY + 12);
        ctx.moveTo(x + 24, height);
        ctx.lineTo(x + 6, topY + 12);
        ctx.stroke();

        // Crossbar & pulley housing
        ctx.fillStyle = "#475569";
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(x - 22, topY - 12, 44, 24, 6);
        ctx.fill();
        ctx.stroke();

        // Glowing space-adventure beacon
        const pulse = 0.6 + 0.4 * Math.sin(this.time * 4 + x * 0.01);
        ctx.fillStyle = `rgba(56, 189, 248, ${pulse.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(x, topY - 18, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    _drawSuspendedPlatform(ctx, x, cableY) {
        const hangerLen = 68;
        const py = cableY + hangerLen;
        const w = 110;
        const h = 18;

        ctx.save();
        // Suspension struts
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x - 16, cableY);
        ctx.lineTo(x - 36, py);
        ctx.moveTo(x + 16, cableY);
        ctx.lineTo(x + 36, py);
        ctx.stroke();

        // Cable clamp
        ctx.fillStyle = "#f472b6";
        ctx.beginPath();
        ctx.roundRect(x - 20, cableY - 6, 40, 10, 4);
        ctx.fill();

        // Platform deck
        ctx.fillStyle = "#1e293b";
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(x - w / 2, py, w, h, 6);
        ctx.fill();
        ctx.stroke();

        // Thruster/landing lights underneath
        ctx.fillStyle = "#34d399";
        ctx.beginPath();
        ctx.arc(x - 32, py + h + 4, 3, 0, Math.PI * 2);
        ctx.arc(x + 32, py + h + 4, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    _drawSnow(ctx, width, height) {
        ctx.save();
        ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
        for (const f of this.snowflakes) {
            ctx.beginPath();
            ctx.arc(f.x * width, f.y * height, f.r, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
}
