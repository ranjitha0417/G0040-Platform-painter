/* ==========================================================================
   Platform Painter — Bootstrap Entry Point
   ========================================================================== */

(function () {
  function init() {
    const canvas = document.getElementById("gameCanvas");
    if (!canvas) {
      throw new Error("Could not find #gameCanvas element.");
    }

    const { CONFIG, Input, Level, Game } = window.PlatformPainter;
    const input = new Input(canvas, CONFIG);
    const level = new Level(CONFIG);
    const game = new Game(canvas, CONFIG, input, level);

    // Expose instance for convenient inspection during development
    window.PlatformPainter.instance = game;

    game.start();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
