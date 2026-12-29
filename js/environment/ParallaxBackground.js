/**
 * Layered parallax background with a cartoon space-adventure mountain aesthetic:
 * twilight space sky, twinkling stars, ringed planet, and multi-layered snowy peaks.
 */
export class ParallaxBackground {
    constructor() {
        this.stars = this._generateStars(75);
        this.time = 0;
    }

    _generateStars(count) {
        const stars = [];
        for (let i = 0; i < count; i++) {
            stars.push({
                x: Math.random(),
                y: Math.random() * 0.58,
                radius: 0.8 + Math.random() * 1.8,
                phase: Math.random() * Math.PI * 2,
                speed: 1.2 + Math.random() * 2.2
            });
        }
        return stars;
    }

    update(dt) {
        this.time += dt;
    }

    /**
     * Render all parallax layers from back to front.
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} width
     * @param {number} height
     * @param {number} cameraX Horizontal camera offset in pixels
     */
    render(ctx, width, height, cameraX) {
        this._drawSky(ctx, width, height);
        this._drawStars(ctx, width, height);
        this._drawPlanet(ctx, width, height, cameraX);
        this._drawMountainLayer(ctx, width, height, cameraX * 0.12, {
            baseY: height * 0.72,
            amplitude: height * 0.22,
            wavelength: 420,
            fill: "#1e294b",
            snowCap: "#c7d8f8",
            snowLine: 0.36
        });
        this._drawMountainLayer(ctx, width, height, cameraX * 0.28, {
            baseY: height * 0.8,
            amplitude: height * 0.2,
            wavelength: 310,
            fill: "#28355c",
            snowCap: "#e2eeff",
            snowLine: 0.42
        });
        this._drawCliffs(ctx, width, height, cameraX * 0.5);
    }

    _drawSky(ctx, width, height) {
        const grad = ctx.createLinearGradient(0, 0, 0, height);
        grad.addColorStop(0, "#090d1f");
        grad.addColorStop(0.45, "#191c42");
        grad.addColorStop(0.8, "#2b2b63");
        grad.addColorStop(1, "#4c3b75");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
    }

    _drawStars(ctx, width, height) {
        for (const s of this.stars) {
            const twinkle = 0.45 + 0.55 * Math.sin(this.time * s.speed + s.phase);
            ctx.fillStyle = `rgba(235, 245, 255, ${twinkle.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(s.x * width, s.y * height, s.radius, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    _drawPlanet(ctx, width, height, cameraX) {
        const px = width * 0.76 - (cameraX * 0.03) % (width * 0.5);
        const py = height * 0.2;
        const r = Math.min(width, height) * 0.075;

        ctx.save();
        // Soft atmospheric glow
        const glow = ctx.createRadialGradient(px, py, r * 0.8, px, py, r * 2.2);
        glow.addColorStop(0, "rgba(125, 211, 252, 0.22)");
        glow.addColorStop(1, "rgba(125, 211, 252, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(px, py, r * 2.2, 0, Math.PI * 2);
        ctx.fill();

        // Planet body
        const bodyGrad = ctx.createLinearGradient(px - r, py - r, px + r, py + r);
        bodyGrad.addColorStop(0, "#7dd3fc");
        bodyGrad.addColorStop(0.6, "#38bdf8");
        bodyGrad.addColorStop(1, "#1e3a8a");
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();

        // Cartoon ring
        ctx.strokeStyle = "rgba(244, 114, 182, 0.75)";
        ctx.lineWidth = Math.max(3, r * 0.14);
        ctx.beginPath();
        ctx.ellipse(px, py, r * 1.75, r * 0.36, -0.22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    _drawMountainLayer(ctx, width, height, offset, cfg) {
        const step = 40;
        const startX = -step;
        const endX = width + step * 2;

        ctx.save();
        // Mountain body
        ctx.beginPath();
        ctx.moveTo(startX, height);
        for (let x = startX; x <= endX; x += step) {
            const worldX = x + offset;
            const peak =
                Math.sin(worldX / cfg.wavelength) * 0.6 +
                Math.sin(worldX / (cfg.wavelength * 0.47) + 1.3) * 0.4;
            const y = cfg.baseY - Math.abs(peak) * cfg.amplitude;
            ctx.lineTo(x, y);
        }
        ctx.lineTo(endX, height);
        ctx.closePath();
        ctx.fillStyle = cfg.fill;
        ctx.fill();

        // Stylized snow caps along the upper ridge
        ctx.beginPath();
        for (let x = startX; x <= endX; x += step) {
            const worldX = x + offset;
            const peak =
                Math.sin(worldX / cfg.wavelength) * 0.6 +
                Math.sin(worldX / (cfg.wavelength * 0.47) + 1.3) * 0.4;
            const y = cfg.baseY - Math.abs(peak) * cfg.amplitude;
            if (x === startX) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = cfg.snowCap;
        ctx.lineWidth = 6;
        ctx.lineJoin = "round";
        ctx.stroke();
        ctx.restore();
    }

    _drawCliffs(ctx, width, height, offset) {
        const step = 70;
        const baseY = height * 0.88;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(-step, height);
        for (let x = -step; x <= width + step * 2; x += step) {
            const wx = x + offset;
            const ridge = Math.sin(wx / 180) * 28 + Math.cos(wx / 85) * 16;
            ctx.lineTo(x, baseY + ridge);
        }
        ctx.lineTo(width + step * 2, height);
        ctx.closePath();
        ctx.fillStyle = "#161b33";
        ctx.fill();

        ctx.strokeStyle = "#93c5fd";
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
    }
}
