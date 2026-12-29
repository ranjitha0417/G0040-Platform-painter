/* ==========================================================================
   Platform Painter — Core 2D Canvas Engine & Loop
   ========================================================================== */

window.PlatformPainter = window.PlatformPainter || {};

window.PlatformPainter.Game = class Game {
  constructor(canvas, config, input) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.config = config;
    this.input = input;

    this.state = config.STATES.READY;
    this.running = false;
    this.rafId = null;

    this.lastTime = 0;
    this.elapsedTime = 0;
    this.fps = 60;
    this._fpsFrames = 0;
    this._fpsTimer = 0;

    // Subtle ambient paint motes to verify the live render loop
    this.ambientMotes = this._createAmbientMotes(22);

    this._onResize = this.resize.bind(this);
    this._loop = this.loop.bind(this);

    this.resize();
    window.addEventListener("resize", this._onResize);
  }

  _createAmbientMotes(count) {
    const { WIDTH, HEIGHT, COLORS } = this.config;
    const motes = [];

    for (let i = 0; i < count; i++) {
      const color = COLORS.swatches[i % COLORS.swatches.length];
      motes.push({
        x: Math.random() * WIDTH,
        y: Math.random() * HEIGHT,
        radius: 2 + Math.random() * 4.5,
        speedY: 10 + Math.random() * 18,
        driftX: (Math.random() - 0.5) * 14,
        alpha: 0.1 + Math.random() * 0.22,
        phase: Math.random() * Math.PI * 2,
        color,
      });
    }

    return motes;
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

    this.scaleX = this.canvas.width / this.config.WIDTH;
    this.scaleY = this.canvas.height / this.config.HEIGHT;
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

    // Update ambient studio motes
    const { WIDTH, HEIGHT } = this.config;
    for (const mote of this.ambientMotes) {
      mote.y -= mote.speedY * dt;
      mote.x += (mote.driftX + Math.sin(this.elapsedTime + mote.phase) * 8) * dt;

      if (mote.y + mote.radius < 0) {
        mote.y = HEIGHT + mote.radius;
        mote.x = Math.random() * WIDTH;
      }
      if (mote.x < -mote.radius) mote.x = WIDTH + mote.radius;
      if (mote.x > WIDTH + mote.radius) mote.x = -mote.radius;
    }

    // Future phases: player physics, platform painting, collision checks, levels
  }

  render() {
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.scaleX, 0, 0, this.scaleY, 0, 0);

    this._drawBackground(ctx);
    this._drawGrid(ctx);
    this._drawAmbientMotes(ctx);
    this._drawCornerMarks(ctx);
    this._drawCenterBanner(ctx);
    this._drawStatusBar(ctx);
    this._drawPointerReticle(ctx);

    ctx.restore();
  }

  _drawBackground(ctx) {
    const { WIDTH, HEIGHT, COLORS } = this.config;
    const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    gradient.addColorStop(0, COLORS.bgTop);
    gradient.addColorStop(1, COLORS.bgBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Soft center studio glow
    const radial = ctx.createRadialGradient(
      WIDTH * 0.5,
      HEIGHT * 0.48,
      40,
      WIDTH * 0.5,
      HEIGHT * 0.5,
      WIDTH * 0.48
    );
    radial.addColorStop(0, "rgba(56, 189, 248, 0.08)");
    radial.addColorStop(1, "rgba(56, 189, 248, 0)");
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  _drawGrid(ctx) {
    const { WIDTH, HEIGHT, GRID_MINOR, GRID_MAJOR, COLORS } = this.config;

    // Minor lines
    ctx.beginPath();
    ctx.strokeStyle = COLORS.gridMinor;
    ctx.lineWidth = 1;
    for (let x = GRID_MINOR; x < WIDTH; x += GRID_MINOR) {
      if (x % GRID_MAJOR === 0) continue;
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, HEIGHT);
    }
    for (let y = GRID_MINOR; y < HEIGHT; y += GRID_MINOR) {
      if (y % GRID_MAJOR === 0) continue;
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(WIDTH, y + 0.5);
    }
    ctx.stroke();

    // Major lines
    ctx.beginPath();
    ctx.strokeStyle = COLORS.gridMajor;
    ctx.lineWidth = 1;
    for (let x = GRID_MAJOR; x < WIDTH; x += GRID_MAJOR) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, HEIGHT);
    }
    for (let y = GRID_MAJOR; y < HEIGHT; y += GRID_MAJOR) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(WIDTH, y + 0.5);
    }
    ctx.stroke();
  }

  _drawAmbientMotes(ctx) {
    for (const mote of this.ambientMotes) {
      ctx.beginPath();
      ctx.arc(mote.x, mote.y, mote.radius, 0, Math.PI * 2);
      ctx.globalAlpha = mote.alpha;
      ctx.fillStyle = mote.color;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  _drawCornerMarks(ctx) {
    const { WIDTH, HEIGHT, COLORS } = this.config;
    const inset = 28;
    const len = 26;

    ctx.strokeStyle = COLORS.frameAccent;
    ctx.lineWidth = 2;
    ctx.beginPath();

    // Top-left
    ctx.moveTo(inset, inset + len);
    ctx.lineTo(inset, inset);
    ctx.lineTo(inset + len, inset);

    // Top-right
    ctx.moveTo(WIDTH - inset - len, inset);
    ctx.lineTo(WIDTH - inset, inset);
    ctx.lineTo(WIDTH - inset, inset + len);

    // Bottom-left
    ctx.moveTo(inset, HEIGHT - inset - len);
    ctx.lineTo(inset, HEIGHT - inset);
    ctx.lineTo(inset + len, HEIGHT - inset);

    // Bottom-right
    ctx.moveTo(WIDTH - inset - len, HEIGHT - inset);
    ctx.lineTo(WIDTH - inset, HEIGHT - inset);
    ctx.lineTo(WIDTH - inset, HEIGHT - inset - len);

    ctx.stroke();
  }

  _drawCenterBanner(ctx) {
    const { WIDTH, HEIGHT, TITLE, SUBTITLE, COLORS } = this.config;
    const cx = WIDTH / 2;
    const cy = HEIGHT / 2;

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Subtle paint swatch bar above the title
    const swatchW = 36;
    const swatchH = 6;
    const gap = 10;
    const totalW = COLORS.swatches.length * swatchW + (COLORS.swatches.length - 1) * gap;
    const startX = cx - totalW / 2;
    COLORS.swatches.forEach((color, idx) => {
      const pulse = Math.sin(this.elapsedTime * 2.4 + idx * 0.7) * 1.5;
      ctx.fillStyle = color;
      this._roundRect(ctx, startX + idx * (swatchW + gap), cy - 68 + pulse, swatchW, swatchH, 3);
      ctx.fill();
    });

    // Title
    ctx.font = '800 58px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = COLORS.textPrimary;
    ctx.fillText(TITLE, cx, cy - 12);

    // Subtitle
    ctx.font = '500 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = COLORS.textSecondary;
    ctx.fillText(SUBTITLE, cx, cy + 40);

    // Live loop indicator dot + hint
    const dotPulse = 0.55 + Math.sin(this.elapsedTime * 3.5) * 0.45;
    ctx.beginPath();
    ctx.arc(cx - 102, cy + 84, 5, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(52, 211, 153, ${dotPulse.toFixed(2)})`;
    ctx.fill();

    ctx.font = '500 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = COLORS.textMuted;
    ctx.fillText("Canvas loop active · Ready for Phase 2", cx + 10, cy + 84);
  }

  _drawStatusBar(ctx) {
    const { WIDTH, HEIGHT, COLORS } = this.config;
    ctx.font = '500 13px "Cascadia Mono", "Consolas", monospace';
    ctx.textBaseline = "bottom";

    ctx.textAlign = "left";
    ctx.fillStyle = COLORS.textMuted;
    ctx.fillText(`CANVAS ${WIDTH} × ${HEIGHT}`, 40, HEIGHT - 28);

    ctx.textAlign = "right";
    ctx.fillStyle = COLORS.textMuted;
    ctx.fillText(`FPS ${this.fps} · STATE ${this.state.toUpperCase()}`, WIDTH - 40, HEIGHT - 28);
  }

  _drawPointerReticle(ctx) {
    const { pointer } = this.input;
    if (!pointer.inside) return;

    const r = pointer.down ? 10 : 14;
    ctx.save();
    ctx.translate(pointer.x, pointer.y);
    ctx.strokeStyle = pointer.down
      ? "rgba(251, 191, 36, 0.85)"
      : "rgba(56, 189, 248, 0.55)";
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = pointer.down ? "#fbbf24" : "#38bdf8";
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
