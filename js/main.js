/* ==========================================================================
   Platform Painter — Bootstrap Entry Point
   ========================================================================== */

(function () {
  function init() {
    const canvas = document.getElementById("gameCanvas");
    if (!canvas) {
      throw new Error("Could not find #gameCanvas element.");
    }

    const { CONFIG, Input, Game } = window.PlatformPainter;
    const input = new Input(canvas, CONFIG);
    const game = new Game(canvas, CONFIG, input);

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
