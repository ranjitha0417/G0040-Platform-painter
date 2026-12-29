/* ==========================================================================
   Platform Painter — Single-Screen Camera
   Keeps the entire 1280x720 level visible on one screen at all times.
   ========================================================================== */

window.PlatformPainter = window.PlatformPainter || {};

window.PlatformPainter.Camera = class Camera {
  constructor(config) {
    this.config = config;
    this.worldWidth = config.WIDTH;
    this.worldHeight = config.HEIGHT;

    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;

    // Optional subtle micro-shake for heavy landings (bounded to stay on-screen)
    this.shakeTime = 0;
    this.shakeIntensity = 0;
  }

  updateViewport(canvasWidth, canvasHeight) {
    const scaleX = canvasWidth / this.worldWidth;
    const scaleY = canvasHeight / this.worldHeight;

    // Uniform scale ensures the entire level fits on one screen without cropping
    this.scale = Math.min(scaleX, scaleY);
    this.offsetX = (canvasWidth - this.worldWidth * this.scale) * 0.5;
    this.offsetY = (canvasHeight - this.worldHeight * this.scale) * 0.5;
  }

  triggerShake(intensity = 3, duration = 0.09) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  update(dt) {
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.shakeTime === 0) {
        this.shakeIntensity = 0;
      }
    }
  }

  apply(ctx) {
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTime > 0 && this.shakeIntensity > 0) {
      shakeX = (Math.random() - 0.5) * 2 * this.shakeIntensity * this.scale;
      shakeY = (Math.random() - 0.5) * 2 * this.shakeIntensity * this.scale;
    }

    ctx.setTransform(
      this.scale,
      0,
      0,
      this.scale,
      this.offsetX + shakeX,
      this.offsetY + shakeY
    );
  }
};
