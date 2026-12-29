/* ==========================================================================
   Platform Painter — Core 2D Canvas Engine & Loop
   ========================================================================== */

window.PlatformPainter = window.PlatformPainter || {};

window.PlatformPainter.Game = class Game {
  constructor(canvas, config, input, camera, level, player) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.config = config;
    this.input = input;
    this.camera = camera;
    this.level = level;
    this.player = player;

    this.state = config.STATES.READY;
    this.running = false;
    this.rafId = null;

    this.lastTime = 0;
    this.elapsedTime = 0;
    this._accumulator = 0;
    this.fps = 60;
    this._fpsFrames = 0;
    this._fpsTimer = 0;

    this._onResize = this.resize.bind(this);
    this._loop = this.loop.bind(this);

    this.resize();
    window.addEventListener("resize", this._onResize);
  }

  /**
   * Scales the canvas backing store for sharp HiDPI rendering while keeping
   * all game drawing in fixed logical coordinates (WIDTH x HEIGHT).
   */
  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const targetWidth = Math.max(
      this.config.WIDTH,
      Math.round((rect.width || this.config.WIDTH) * dpr)
    );
    const targetHeight = Math.max(
      this.config.HEIGHT,
      Math.round((rect.height || this.config.HEIGHT) * dpr)
    );

    if (this.canvas.width !== targetWidth || this.canvas.height !== targetHeight) {
      this.canvas.width = targetWidth;
      this.canvas.height = targetHeight;
    }

    this.camera.updateViewport(this.canvas.width, this.canvas.height);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this._loop);
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener("resize", this._onResize);
  }

  loop(timestamp) {
    if (!this.running) return;

    const rawDelta = (timestamp - this.lastTime) / 1000;
    this.lastTime = timestamp;
    const dt = Math.min(Math.max(rawDelta, 0), this.config.MAX_DELTA);

    this.update(dt);
    this.render();
    this.input.endFrame();

    this.rafId = requestAnimationFrame(this._loop);
  }

  update(dt) {
    this.elapsedTime += dt;

    // Smoothed FPS readout (updates ~twice per second)
    this._fpsFrames += 1;
    this._fpsTimer += dt;
    if (this._fpsTimer >= 0.5) {
      this.fps = Math.round(this._fpsFrames / this._fpsTimer);
      this._fpsFrames = 0;
      this._fpsTimer = 0;
    }

    this.level.update(dt, this.input.pointer);
    this.camera.update(dt);

    // Fixed-timestep physics accumulator for deterministic movement & collisions
    const fixedDt = this.config.FIXED_DT;
    this._accumulator += dt;
    while (this._accumulator >= fixedDt) {
      this.player.update(fixedDt, this.input, this.level, this.camera);
      this._accumulator -= fixedDt;
    }

    // Future phases: platform painting, scoring
  }

  render() {
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Keep the entire 1280x720 level framed on one screen
    this.camera.apply(ctx);

    // Disable smoothing for crisp pixel/cartoon edges
    ctx.imageSmoothingEnabled = false;

    this.level.render(ctx, this.elapsedTime);
    this.player.render(ctx);
    this._drawHud(ctx);
    this._drawPointerReticle(ctx);

    ctx.restore();
  }

  _drawHud(ctx) {
    const { WIDTH, TITLE, COLORS } = this.config;
    const { left, top } = this.level.getBounds();

    // Top-left stage badge
    const badgeX = left + 16;
    const badgeY = top + 14;
    const badgeW = 246;
    const badgeH = 38;

    ctx.fillStyle = COLORS.hudBg;
    this._roundRect(ctx, badgeX, badgeY, badgeW, badgeH, 8);
    ctx.fill();

    ctx.lineWidth = 2.5;
    ctx.strokeStyle = COLORS.ink;
    ctx.stroke();

    // Mini paint swatches inside badge
    COLORS.swatches.forEach((color, idx) => {
      ctx.fillStyle = color;
      ctx.fillRect(badgeX + 12 + idx * 12, badgeY + 13, 8, 12);
    });

    ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = COLORS.hudText;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(TITLE, badgeX + 68, badgeY + badgeH / 2 + 1);

    // Top-right player state, paintable gaps & FPS pill
    const totalGaps = this.level.getMissingPlatforms().length;
    const paintedGaps = this.level.getPaintedSlotCount();
    const infoW = 320;
    const infoX = WIDTH - left - 16 - infoW;
    ctx.fillStyle = COLORS.hudBg;
    this._roundRect(ctx, infoX, badgeY, infoW, badgeH, 8);
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 13px "Cascadia Mono", "Consolas", monospace';
    ctx.fillStyle = COLORS.hudMuted;
    ctx.textAlign = "center";
    ctx.fillText(
      `GAPS ${paintedGaps}/${totalGaps} · ${this.player.state.toUpperCase()} · ${this.fps} FPS`,
      infoX + infoW / 2,
      badgeY + badgeH / 2 + 1
    );
  }

  _drawPointerReticle(ctx) {
    const { pointer } = this.input;
    const { COLORS } = this.config;
    if (!pointer.inside) return;

    const r = pointer.down ? 9 : 13;
    ctx.save();
    ctx.translate(pointer.x, pointer.y);

    ctx.lineWidth = 2.5;
    ctx.strokeStyle = COLORS.ink;
    ctx.beginPath();
    ctx.arc(0, 0, r + 1.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 2;
    ctx.strokeStyle = pointer.down ? COLORS.swatches[2] : COLORS.swatches[0];
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fillStyle = pointer.down ? COLORS.swatches[2] : COLORS.swatches[0];
    ctx.fill();
    ctx.restore();
  }

  _roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }
};
