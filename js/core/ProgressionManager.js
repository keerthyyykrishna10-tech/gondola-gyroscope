const STORAGE_KEY = "gondola_gyroscope_progress";

/**
 * Manages 5-level progression, completion tracking, and unlocking.
 */
export class ProgressionManager {
    constructor(totalLevels = 5) {
        this.totalLevels = totalLevels;
        this.unlockedLevel = 1;
        this.completedLevels = new Set();
        this._load();
    }

    _load() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return;
            const data = JSON.parse(raw);
            if (typeof data.unlockedLevel === "number") {
                this.unlockedLevel = Math.max(1, Math.min(this.totalLevels, data.unlockedLevel));
            }
            if (Array.isArray(data.completedLevels)) {
                this.completedLevels = new Set(data.completedLevels);
            }
        } catch {
            // Ignore storage errors
        }
    }

    _save() {
        try {
            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify({
                    unlockedLevel: this.unlockedLevel,
                    completedLevels: Array.from(this.completedLevels)
                })
            );
        } catch {
            // Ignore storage errors
        }
    }

    isUnlocked(levelId) {
        return levelId <= this.unlockedLevel;
    }

    isCompleted(levelId) {
        return this.completedLevels.has(levelId);
    }

    completeLevel(levelId) {
        this.completedLevels.add(levelId);
        if (levelId >= this.unlockedLevel && levelId < this.totalLevels) {
            this.unlockedLevel = levelId + 1;
        }
        this._save();
    }
}
