/**
 * Visually distinct suspended platform object with cable clamp,
 * energy railing, and landing beacon lights.
 */
export class PlatformObject {
    constructor(worldX, hangerLength = 68) {
        this.worldX = worldX;
        this.hangerLength = hangerLength;
        this.width = 116;
        this.height = 18;
    }

    render(ctx, screenX, cableY, time = 0) {
        const py = cableY + this.hangerLength;

        ctx.save();
        // Suspension struts
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(screenX - 16, cableY);
        ctx.lineTo(screenX - 38, py);
        ctx.moveTo(screenX + 16, cableY);
        ctx.lineTo(screenX + 38, py);
        ctx.stroke();

        // Cable clamp
        ctx.fillStyle = "#f472b6";
        ctx.beginPath();
        ctx.roundRect(screenX - 20, cableY - 6, 40, 10, 4);
        ctx.fill();

        // Platform deck
        ctx.fillStyle = "#1e293b";
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(screenX - this.width / 2, py, this.width, this.height, 6);
        ctx.fill();
        ctx.stroke();

        // Energy railing
        ctx.strokeStyle = "rgba(56, 189, 248, 0.5)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(screenX - this.width / 2 + 8, py - 10);
        ctx.lineTo(screenX + this.width / 2 - 8, py - 10);
        ctx.stroke();

        // Pulsing landing lights
        const glow = 0.55 + 0.45 * Math.sin(time * 5 + this.worldX * 0.01);
        ctx.fillStyle = `rgba(52, 211, 153, ${glow.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(screenX - 34, py + this.height + 4, 3.5, 0, Math.PI * 2);
        ctx.arc(screenX + 34, py + this.height + 4, 3.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}
