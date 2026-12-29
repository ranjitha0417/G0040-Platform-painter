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

    this.state = config.STATES.PLAYING;
    this.running = false;
    this.rafId = null;

    this.activeColorIndex = 0;
    this.activeColor = config.COLORS.swatches[0];
    this.ink = config.INK.max;
    this.maxInk = config.INK.max;
    this.inkWarningTimer = 0;
    this.blockedFlashTimer = 0;
    this.tutorialStepIndex = 0;
    this._tutorialStepTimer = 0;
    this.tutorialDismissed = false;
    this.paletteButtons = this._createPaletteButtons();

    this.lastTime = 0;
    this.elapsedTime = 0;
    this.levelTime = 0;
    this._accumulator = 0;
    this.fps = 60;
    this._fpsFrames = 0;
    this._fpsTimer = 0;

    this._onResize = this.resize.bind(this);
    this._loop = this.loop.bind(this);

    this.resize();
    window.addEventListener("resize", this._onResize);
  }

  _createPaletteButtons() {
    const { WIDTH, COLORS } = this.config;
    const { top } = this.level.getBounds();
    const size = 26;
    const gap = 10;
    const count = COLORS.swatches.length;
    const totalW = count * size + (count - 1) * gap;
    const startX = Math.round((WIDTH - totalW) / 2);
    const y = top + 20;

    return COLORS.swatches.map((color, idx) => ({
      index: idx,
      color,
      x: startX + idx * (size + gap),
      y,
      w: size,
      h: size,
    }));
  }

  _setActiveColor(index) {
    const swatches = this.config.COLORS.swatches;
    if (index < 0 || index >= swatches.length) return;
    this.activeColorIndex = index;
    this.activeColor = swatches[index];
    this.player.activeBrushColor = this.activeColor;
  }

  _loadLevel(index) {
    this.level.loadLevel(index);
    this.maxInk = this.level.levelDef.inkMax || this.config.INK.max;
    this._resetLevel();
  }

  _resetLevel() {
    const pCfg = this.config.PLAYER;
    this.level.resetMissingPlatforms();
    this.ink = this.maxInk;
    this.inkWarningTimer = 0;
    this.blockedFlashTimer = 0;

    this.player.x = pCfg.spawnX;
    this.player.y = pCfg.spawnY;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.onGround = false;
    this.player.state = pCfg.STATES.IDLE;
    this.state = this.config.STATES.PLAYING;
    this.levelTime = 0;
    this.tutorialStepIndex = 0;
    this._tutorialStepTimer = 0;
  }

  _updateTutorial(dt) {
    if (this.input.consumePressed("Tab")) {
      this.tutorialDismissed = !this.tutorialDismissed;
    }

    const steps = this.config.TUTORIAL_STEPS;
    if (!steps || this.tutorialStepIndex >= steps.length) return;

    const current = steps[this.tutorialStepIndex];
    const paintedCount = this.level.getPaintedSlotCount();

    if (current.id === "move") {
      if (Math.abs(this.player.vx) > 40) {
        this._tutorialStepTimer += dt;
      }
      if (this._tutorialStepTimer >= 0.25) {
        this.tutorialStepIndex = 1;
        this._tutorialStepTimer = 0;
      }
    } else if (current.id === "jump") {
      if (!this.player.onGround && this.player.vy < -50) {
        this.tutorialStepIndex = 2;
        this._tutorialStepTimer = 0;
      }
    } else if (current.id === "paint") {
      if (paintedCount >= 1) {
        this.tutorialStepIndex = 3;
        this._tutorialStepTimer = 0;
      }
    }
  }

  _advanceOrReplay() {
    const nextIndex = this.level.levelIndex + 1;
    if (nextIndex < this.config.LEVELS.length) {
      this._loadLevel(nextIndex);
    } else {
      this._loadLevel(0);
    }
  }

  _handlePaintingInput() {
    // Press L to cycle between levels anytime
    if (this.input.consumePressed("KeyL")) {
      const next = (this.level.levelIndex + 1) % this.config.LEVELS.length;
      this._loadLevel(next);
      return;
    }

    // Press R to reset current level
    if (this.input.consumePressed("KeyR")) {
      this._resetLevel();
      return;
    }

    if (this.state === this.config.STATES.FAILED) {
      if (this.input.consumePressed("Enter") || this.input.consumePointerPress()) {
        this._resetLevel();
      }
      return;
    }

    if (this.state === this.config.STATES.WON) {
      if (this.input.consumePressed("Enter") || this.input.consumePointerPress()) {
        this._advanceOrReplay();
      }
      return;
    }

    if (this.state !== this.config.STATES.PLAYING) return;

    // Keyboard 1-4 quick color switch
    for (let i = 0; i < this.paletteButtons.length; i++) {
      if (this.input.consumePressed(`Digit${i + 1}`)) {
        this._setActiveColor(i);
      }
    }

    const { pointer } = this.input;
    if (!pointer.inside) return;

    const clicked = this.input.consumePointerPress();

    // Check HUD palette click first
    if (clicked) {
      for (const btn of this.paletteButtons) {
        if (
          pointer.x >= btn.x - 4 &&
          pointer.x <= btn.x + btn.w + 4 &&
          pointer.y >= btn.y - 4 &&
          pointer.y <= btn.y + btn.h + 4
        ) {
          this._setActiveColor(btn.index);
          return;
        }
      }
    }

    // Paint only inside designated unpainted slots when sufficient ink remains
    if (clicked || pointer.down) {
      const slot = this.level.getPaintableSlotAt(pointer.x, pointer.y);
      if (!slot || slot.painted) {
        if (clicked) {
          this.blockedFlashTimer = 0.22;
        }
        return;
      }

      const cost = this.config.INK.costPerPlatform;
      if (this.ink < cost) {
        if (clicked) {
          this.inkWarningTimer = 0.45;
          this.blockedFlashTimer = 0.22;
        }
        return;
      }

      if (this.level.paintSlot(slot, this.activeColor)) {
        this.ink = Math.max(0, this.ink - cost);
        this._resolvePlayerOverlapOnPaint(slot);
      } else if (clicked) {
        this.blockedFlashTimer = 0.22;
      }
    }
  }

  _resolvePlayerOverlapOnPaint(slot) {
    const p = this.player;
    const overlapLeft = p.x + p.width - slot.x;
    const overlapRight = slot.x + slot.w - p.x;
    const overlapTop = p.y + p.height - slot.y;
    const overlapBottom = slot.y + slot.h - p.y;

    if (
      overlapLeft <= 0 ||
      overlapRight <= 0 ||
      overlapTop <= 0 ||
      overlapBottom <= 0
    ) {
      return;
    }

    const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);
    if (minOverlap === overlapTop) {
      p.y = slot.y - p.height;
      if (p.vy > 0) p.vy = 0;
      p.onGround = true;
    } else if (minOverlap === overlapBottom) {
      p.y = slot.y + slot.h;
      if (p.vy < 0) p.vy = 0;
    } else if (minOverlap === overlapLeft) {
      p.x = slot.x - p.width;
      if (p.vx > 0) p.vx = 0;
    } else {
      p.x = slot.x + slot.w;
      if (p.vx < 0) p.vx = 0;
    }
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

    if (this.inkWarningTimer > 0) {
      this.inkWarningTimer = Math.max(0, this.inkWarningTimer - dt);
    }
    if (this.blockedFlashTimer > 0) {
      this.blockedFlashTimer = Math.max(0, this.blockedFlashTimer - dt);
    }

    this._handlePaintingInput();
    if (this.level.levelIndex === 0) {
      this._updateTutorial(dt);
    }
    this.level.update(dt, this.input.pointer);
    this.camera.update(dt);

    // Fixed-timestep physics accumulator for deterministic movement & collisions
    if (this.state === this.config.STATES.PLAYING) {
      this.levelTime += dt;
      const fixedDt = this.config.FIXED_DT;
      this._accumulator += dt;
      while (this._accumulator >= fixedDt) {
        this.player.update(fixedDt, this.input, this.level, this.camera);
        this._accumulator -= fixedDt;

        if (this.level.checkHazardHit(this.player)) {
          this.state = this.config.STATES.FAILED;
          this.player.vx = 0;
          this.player.vy = 0;
          this.level.triggerFailSplash(this.player);
          this.camera.triggerShake(5.5, 0.22);
          break;
        }

        if (this.level.checkExitReached(this.player)) {
          this.state = this.config.STATES.WON;
          this.player.vx = 0;
          this.player.vy = 0;
          this.level.triggerGoalConfetti();
          this.camera.triggerShake(3, 0.12);
          break;
        }
      }
    } else {
      this._accumulator = 0;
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

    const hasEnoughInk = this.ink >= this.config.INK.costPerPlatform;
    this.level.render(ctx, this.elapsedTime, this.activeColor, hasEnoughInk);
    if (this.state !== this.config.STATES.FAILED) {
      this.player.render(ctx);
    }
    this._drawHud(ctx);
    if (this.state === this.config.STATES.WON) {
      this._drawWinOverlay(ctx);
    } else if (this.state === this.config.STATES.FAILED) {
      this._drawFailOverlay(ctx);
    }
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

    // Top-right level name, paintable gaps & FPS pill
    const totalGaps = this.level.getMissingPlatforms().length;
    const paintedGaps = this.level.getPaintedSlotCount();
    const infoW = 385;
    const infoX = WIDTH - left - 16 - infoW;
    ctx.fillStyle = COLORS.hudBg;
    this._roundRect(ctx, infoX, badgeY, infoW, badgeH, 8);
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 13px "Cascadia Mono", "Consolas", monospace';
    ctx.fillStyle = COLORS.hudMuted;
    ctx.textAlign = "center";
    ctx.fillText(
      `${this.level.levelDef.name} · ${paintedGaps}/${totalGaps} · ${this.fps} FPS`,
      infoX + infoW / 2,
      badgeY + badgeH / 2 + 1
    );

    // Top-center brush color palette
    const firstBtn = this.paletteButtons[0];
    const lastBtn = this.paletteButtons[this.paletteButtons.length - 1];
    const barPadX = 12;
    const barX = firstBtn.x - barPadX;
    const barW = lastBtn.x + lastBtn.w - firstBtn.x + barPadX * 2;

    ctx.fillStyle = COLORS.hudBg;
    this._roundRect(ctx, barX, badgeY, barW, badgeH, 8);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = COLORS.ink;
    ctx.stroke();

    for (const btn of this.paletteButtons) {
      const isSelected = btn.index === this.activeColorIndex;
      ctx.fillStyle = btn.color;
      ctx.fillRect(btn.x, btn.y, btn.w, btn.h);

      ctx.lineWidth = isSelected ? 3 : 2;
      ctx.strokeStyle = isSelected ? "#ffffff" : COLORS.ink;
      ctx.strokeRect(btn.x, btn.y, btn.w, btn.h);
    }

    // Ink meter pill below top-left title badge
    this._drawInkHud(ctx, badgeX, badgeY + badgeH + 8, badgeW);

    // Bottom-center tutorial banner on Level 1
    if (
      this.level.levelIndex === 0 &&
      !this.tutorialDismissed &&
      this.state === this.config.STATES.PLAYING
    ) {
      this._drawTutorialBanner(ctx);
    }
  }

  _drawTutorialBanner(ctx) {
    const { WIDTH, COLORS, TUTORIAL_STEPS } = this.config;
    if (!TUTORIAL_STEPS || TUTORIAL_STEPS.length === 0) return;

    const step = TUTORIAL_STEPS[Math.min(this.tutorialStepIndex, TUTORIAL_STEPS.length - 1)];
    const boxW = 730;
    const boxH = 56;
    const boxX = Math.round((WIDTH - boxW) / 2);
    const boxY = 644;

    ctx.fillStyle = COLORS.hudBg;
    this._roundRect(ctx, boxX, boxY, boxW, boxH, 10);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = COLORS.ink;
    ctx.stroke();

    // Left accent bar in active brush color
    ctx.fillStyle = this.activeColor;
    ctx.fillRect(boxX + 10, boxY + 10, 6, boxH - 20);

    // Step title & message
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = '800 12px "Cascadia Mono", "Consolas", monospace';
    ctx.fillStyle = this.activeColor;
    ctx.fillText(step.title, boxX + 26, boxY + 18);

    ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = COLORS.hudText;
    ctx.fillText(step.message, boxX + 26, boxY + 38);

    // Step progress dots on the right
    const dotStartX = boxX + boxW - 76;
    for (let i = 0; i < TUTORIAL_STEPS.length; i++) {
      const done = i < this.tutorialStepIndex;
      const active = i === this.tutorialStepIndex;
      ctx.fillStyle = done
        ? "#34d399"
        : active
          ? this.activeColor
          : "rgba(148, 163, 184, 0.35)";
      ctx.fillRect(dotStartX + i * 14, boxY + 16, 8, 8);
    }

    ctx.textAlign = "right";
    ctx.font = '600 10px "Cascadia Mono", "Consolas", monospace';
    ctx.fillStyle = COLORS.hudMuted;
    ctx.fillText("TAB: HIDE", boxX + boxW - 14, boxY + 42);
  }

  _drawWinOverlay(ctx) {
    const { WIDTH, HEIGHT, COLORS } = this.config;
    const cardW = 500;
    const cardH = 200;
    const cardX = Math.round((WIDTH - cardW) / 2);
    const cardY = Math.round((HEIGHT - cardH) / 2);
    const paintedGaps = this.level.getPaintedSlotCount();
    const totalGaps = this.level.getMissingPlatforms().length;
    const levelNum = this.level.levelDef.id;
    const hasNext = this.level.levelIndex + 1 < this.config.LEVELS.length;

    ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.fillStyle = COLORS.hudBg;
    this._roundRect(ctx, cardX, cardY, cardW, cardH, 14);
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = COLORS.ink;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.font = '800 30px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = hasNext ? "#34d399" : "#fbbf24";
    ctx.fillText(
      hasNext ? `LEVEL ${levelNum} COMPLETE!` : "MASTER PAINTER! ALL CLEAR!",
      WIDTH / 2,
      cardY + 46
    );

    ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = COLORS.hudMuted;
    ctx.fillText(`${this.level.levelDef.name} · Safely Reached the Exit`, WIDTH / 2, cardY + 80);

    ctx.font = '700 13px "Cascadia Mono", "Consolas", monospace';
    ctx.fillStyle = COLORS.hudText;
    ctx.fillText(
      `TIME ${this.levelTime.toFixed(1)}s  ·  PAINTED ${paintedGaps}/${totalGaps}  ·  INK ${this.ink}/${this.maxInk}`,
      WIDTH / 2,
      cardY + 118
    );

    ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = "#fbbf24";
    ctx.fillText(
      hasNext
        ? `Enter / Click: Next Level (Level ${levelNum + 1})  ·  R: Replay`
        : "Enter / Click: New Game (Level 1)  ·  R: Replay",
      WIDTH / 2,
      cardY + 160
    );
  }

  _drawFailOverlay(ctx) {
    const { WIDTH, HEIGHT, COLORS } = this.config;
    const cardW = 500;
    const cardH = 195;
    const cardX = Math.round((WIDTH - cardW) / 2);
    const cardY = Math.round((HEIGHT - cardH) / 2);

    ctx.fillStyle = "rgba(15, 23, 42, 0.58)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.fillStyle = COLORS.hudBg;
    this._roundRect(ctx, cardX, cardY, cardW, cardH, 14);
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#e11d48";
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.font = '800 32px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = "#fb7185";
    ctx.fillText("CAUGHT BY A HAZARD!", WIDTH / 2, cardY + 46);

    ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = COLORS.hudMuted;
    ctx.fillText(
      "Adapt your painting route or time your jump past the drones",
      WIDTH / 2,
      cardY + 84
    );

    ctx.font = '700 13px "Cascadia Mono", "Consolas", monospace';
    ctx.fillStyle = COLORS.hudText;
    ctx.fillText(
      `${this.level.levelDef.name}  ·  TIME ${this.levelTime.toFixed(1)}s`,
      WIDTH / 2,
      cardY + 118
    );

    ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = "#fbbf24";
    ctx.fillText("Press R, Enter, or Click to Retry", WIDTH / 2, cardY + 158);
  }

  _drawInkHud(ctx, x, y, w) {
    const { COLORS, INK } = this.config;
    const h = 32;
    const ratio = Math.max(0, Math.min(1, this.ink / this.maxInk));
    const isLow = this.ink < INK.costPerPlatform;
    const warnFlash = this.inkWarningTimer > 0 && Math.floor(this.inkWarningTimer * 18) % 2 === 0;

    ctx.fillStyle = warnFlash ? "rgba(225, 29, 72, 0.88)" : COLORS.hudBg;
    this._roundRect(ctx, x, y, w, h, 8);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = COLORS.ink;
    ctx.stroke();

    // Ink drop icon
    const dropX = x + 16;
    const dropY = y + h / 2;
    ctx.fillStyle = isLow ? "#fb7185" : this.activeColor;
    ctx.fillRect(dropX - 1, dropY - 7, 2, 3);
    ctx.fillRect(dropX - 3, dropY - 4, 6, 4);
    ctx.fillRect(dropX - 4, dropY, 8, 4);
    ctx.fillRect(dropX - 2, dropY + 4, 4, 2);

    // Ink bar track
    const barX = x + 30;
    const barY = y + 9;
    const barW = 124;
    const barH = 14;

    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.fillRect(barX, barY, barW, barH);

    if (ratio > 0) {
      ctx.fillStyle = isLow ? "#fb7185" : this.activeColor;
      ctx.fillRect(barX + 2, barY + 2, Math.round((barW - 4) * ratio), barH - 4);
    }

    // Segment dividers (each segment = 1 platform cost)
    const segments = Math.floor(this.maxInk / INK.costPerPlatform);
    ctx.fillStyle = COLORS.ink;
    for (let i = 1; i < segments; i++) {
      const sx = Math.round(barX + (barW * i) / segments);
      ctx.fillRect(sx, barY, 2, barH);
    }

    ctx.lineWidth = 2;
    ctx.strokeStyle = COLORS.ink;
    ctx.strokeRect(barX, barY, barW, barH);

    // Numeric remaining ink readout
    ctx.font = '700 12px "Cascadia Mono", "Consolas", monospace';
    ctx.fillStyle = isLow ? "#fda4af" : COLORS.hudText;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(`INK ${this.ink}/${this.maxInk}`, x + w - 12, y + h / 2 + 1);
  }

  _drawPointerReticle(ctx) {
    const { pointer } = this.input;
    const { COLORS } = this.config;
    if (!pointer.inside) return;

    const isBlocked = this.blockedFlashTimer > 0;
    const reticleColor = isBlocked ? "#fb7185" : this.activeColor;
    const r = pointer.down ? 9 : 13;
    ctx.save();
    ctx.translate(pointer.x, pointer.y);

    ctx.lineWidth = 2.5;
    ctx.strokeStyle = COLORS.ink;
    ctx.beginPath();
    ctx.arc(0, 0, r + 1.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 2;
    ctx.strokeStyle = reticleColor;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    if (isBlocked) {
      ctx.beginPath();
      ctx.moveTo(-4, -4);
      ctx.lineTo(4, 4);
      ctx.moveTo(4, -4);
      ctx.lineTo(-4, 4);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fillStyle = reticleColor;
      ctx.fill();
    }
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
