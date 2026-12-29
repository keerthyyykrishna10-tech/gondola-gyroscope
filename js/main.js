import { Game } from "./core/Game.js";
import { ProgressionManager } from "./core/ProgressionManager.js";
import { AudioManager } from "./core/AudioManager.js";
import { MenuState } from "./states/MenuState.js";
import { PlayState } from "./states/PlayState.js";
import { PauseState } from "./states/PauseState.js";

window.addEventListener("DOMContentLoaded", () => {
    const canvas = document.getElementById("game-canvas");
    const game = new Game(canvas);
    game.progression = new ProgressionManager(5);
    game.audio = new AudioManager(game);

    game.stateManager.register("menu", new MenuState(game));
    game.stateManager.register("play", new PlayState(game));
    game.stateManager.register("pause", new PauseState(game));

    game.stateManager.changeState("menu");
    game.start();
});
