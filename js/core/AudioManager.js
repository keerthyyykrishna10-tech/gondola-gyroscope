/**
 * Procedural Web Audio synthesizer for atmospheric mountain music,
 * gyroscope rotation, cable movement, warning alerts, and stabilization chimes.
 */
export class AudioManager {
    constructor(game) {
        this.game = game;
        this.ctx = null;
        this._ambientStarted = false;
        this._ambientGain = null;
        this._lastWarningTime = 0;
        this._lastTickTime = 0;
    }

    _ensureContext() {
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

    isEnabled() {
        return this.game.soundEnabled !== false;
    }

    startAmbientMusic() {
        if (!this.isEnabled() || this._ambientStarted) return;
        const ctx = this._ensureContext();
        if (!ctx) return;

        this._ambientStarted = true;
        this._ambientGain = ctx.createGain();
        this._ambientGain.gain.value = 0.04;
        this._ambientGain.connect(ctx.destination);

        // Warm atmospheric mountain pad (A minor / C major9)
        const freqs = [110, 164.81, 220, 261.63];
        for (const f of freqs) {
            const osc = ctx.createOscillator();
            osc.type = "sine";
            osc.frequency.value = f;
            osc.connect(this._ambientGain);
            osc.start();
        }
    }

    _playTone(freq, duration, type = "sine", volume = 0.08) {
        if (!this.isEnabled()) return;
        const ctx = this._ensureContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(volume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + duration);
    }

    playGyroTick() {
        const now = performance.now();
        if (now - this._lastTickTime < 90) return;
        this._lastTickTime = now;
        this._playTone(340, 0.06, "triangle", 0.05);
    }

    playCableMove() {
        this._playTone(180, 0.05, "sine", 0.03);
    }

    playWarning() {
        const now = performance.now();
        if (now - this._lastWarningTime < 1200) return;
        this._lastWarningTime = now;
        this._playTone(520, 0.12, "square", 0.04);
    }

    playSuccess() {
        this._playTone(523.25, 0.15, "sine", 0.08);
        setTimeout(() => this._playTone(659.25, 0.18, "sine", 0.08), 90);
        setTimeout(() => this._playTone(783.99, 0.25, "sine", 0.08), 180);
    }
}
