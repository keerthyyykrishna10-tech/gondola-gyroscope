/**
 * Procedural Web Audio API manager for atmospheric mountain music,
 * gyroscope rotation hum, cable movement, warning alerts, and stabilization chimes.
 */
export class AudioManager {
    constructor(game) {
        this.game = game;
        this.ctx = null;
        this._ambientOsc = null;
        this._ambientGain = null;
        this._lastWarningTime = 0;
        this._lastGyroTime = 0;
    }

    _ensureContext() {
        if (this.game.soundEnabled === false) return null;
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return null;
            this.ctx = new AudioCtx();
        }
        if (this.ctx.state === "suspended") {
            this.ctx.resume().catch(() => {});
        }
        return this.ctx;
    }

    startAmbient() {
        const ctx = this._ensureContext();
        if (!ctx || this._ambientOsc) return;

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = 110; // Calm A2 mountain drone
        gain.gain.value = 0.035;

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();

        this._ambientOsc = osc;
        this._ambientGain = gain;
    }

    stopAmbient() {
        if (this._ambientOsc) {
            try {
                this._ambientOsc.stop();
                this._ambientOsc.disconnect();
            } catch {
                // Ignore
            }
            this._ambientOsc = null;
            this._ambientGain = null;
        }
    }

    playGyro(pitchFactor = 1) {
        const ctx = this._ensureContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        if (now - this._lastGyroTime < 0.12) return;
        this._lastGyroTime = now;

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(180 * pitchFactor, now);
        gain.gain.setValueAtTime(0.03, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.1);
    }

    playWarning() {
        const ctx = this._ensureContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        if (now - this._lastWarningTime < 1.2) return;
        this._lastWarningTime = now;

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.setValueAtTime(380, now + 0.1);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.22);
    }

    playStabilized() {
        const ctx = this._ensureContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        const notes = [440, 554.37, 659.25];
        notes.forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(freq, now + i * 0.08);
            gain.gain.setValueAtTime(0.06, now + i * 0.08);
            gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.25);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + i * 0.08);
            osc.stop(now + i * 0.08 + 0.25);
        });
    }
}
