/**
 * Lightweight 2D particle system for gyroscope energy sparks,
 * stabilization bursts, and crosswind streaks.
 */
export class ParticleSystem {
    constructor() {
        this.particles = [];
    }

    emitBurst(x, y, color = "#34d399", count = 16) {
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
            const speed = 50 + Math.random() * 110;
            this.particles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 0.45 + Math.random() * 0.35,
                maxLife: 0.8,
                size: 2.5 + Math.random() * 2.5,
                color
            });
        }
    }

    emitSpark(x, y, color = "#38bdf8") {
        if (this.particles.length > 180) return;
        this.particles.push({
            x: x + (Math.random() - 0.5) * 20,
            y: y + (Math.random() - 0.5) * 20,
            vx: (Math.random() - 0.5) * 40,
            vy: -20 - Math.random() * 35,
            life: 0.35,
            maxLife: 0.35,
            size: 2,
            color
        });
    }

    update(dt) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.life -= dt;
            if (p.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }

    render(ctx) {
        ctx.save();
        for (const p of this.particles) {
            const alpha = Math.max(0, p.life / p.maxLife);
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
}
