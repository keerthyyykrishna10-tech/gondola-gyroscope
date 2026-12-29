/**
 * Handles gameplay area boundaries and collision detection between
 * the gyroscope gondola, cable attachments, and suspended platforms.
 */
export class CollisionSystem {
    constructor(minWorldX = 60, maxWorldX = 1360) {
        this.minWorldX = minWorldX;
        this.maxWorldX = maxWorldX;
        this.lastContacts = [];
    }

    /**
     * Enforce tramway boundaries and check collisions between the gondola,
     * cable attachments, and suspended platforms.
     * @param {import('../entities/GyroscopeGondola.js').GyroscopeGondola} gondola
     * @param {import('../entities/PlatformObject.js').PlatformObject[]} platforms
     */
    update(gondola, platforms) {
        this.lastContacts = [];

        // 1. Enforce horizontal gameplay boundaries
        if (gondola.worldX < this.minWorldX) {
            gondola.worldX = this.minWorldX;
            if (gondola.speed < 0) gondola.speed = 0;
        } else if (gondola.worldX > this.maxWorldX) {
            gondola.worldX = this.maxWorldX;
            if (gondola.speed > 0) gondola.speed = 0;
        }

        // 2. Check gondola vs. platform cable attachments & decks
        for (const platform of platforms) {
            const dx = gondola.worldX - platform.worldX;
            const absDx = Math.abs(dx);

            // Cable clamp / sheave contact zone
            if (absDx < 38) {
                this.lastContacts.push({
                    type: "attachment",
                    platform,
                    dx
                });
                // Gentle stabilization transfer on attachment pass
                platform.angularVelocity *= 0.96;
            }

            // Gondola cabin vs. platform deck clearance
            const deckHalfW = platform.width * 0.5;
            const gondolaHalfW = 24;
            if (absDx < deckHalfW + gondolaHalfW && platform.hangerLength < 130) {
                // Prevent gondola cabin from overlapping a high-hung platform deck
                const pushDir = dx >= 0 ? 1 : -1;
                gondola.worldX = platform.worldX + pushDir * (deckHalfW + gondolaHalfW);
                gondola.speed *= -0.25;
                platform.applyJolt(-pushDir * 0.45);
                this.lastContacts.push({
                    type: "deck",
                    platform,
                    dx
                });
            }
        }
    }
}
