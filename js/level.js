/* ==========================================================================
   Platform Painter — Stage Layout & 2D Cartoon/Pixel-Art World Renderer
   ========================================================================== */

window.PlatformPainter = window.PlatformPainter || {};

window.PlatformPainter.Level = class Level {
  constructor(config) {
    this.config = config;
    this.bounds = config.ARENA;

    this.ground = {
      id: "ground",
      x: this.bounds.left,
      y: this.bounds.groundY,
      w: this.bounds.right - this.bounds.left,
      h: this.bounds.groundHeight,
      painted: false,
      paintColor: null,
    };

    // Clone platform definitions so each has mutable state for future painting
    this.platforms = config.PLATFORMS.map((p) => ({
      ...p,
      painted: false,
      paintColor: null,
    }));

    this.clouds = this._createClouds();
  }

  _createClouds() {
    return [
      { x: 140, y: 112, scale: 1.0, speed: 12 },
      { x: 470, y: 78, scale: 0.78, speed: 8 },
      { x: 820, y: 128, scale: 1.15, speed: 14 },
      { x: 1120, y: 92, scale: 0.85, speed: 10 },
    ];
  }

  getBounds() {
    return this.bounds;
  }

  getGroundRect() {
    return this.ground;
  }

  getPlatforms() {
    return this.platforms;
  }

  getSolidRects() {
    return [this.ground, ...this.platforms];
  }

  update(dt) {
    const { WIDTH } = this.config;
    for (const cloud of this.clouds) {
      cloud.x += cloud.speed * dt;
      if (cloud.x - 120 * cloud.scale > WIDTH) {
        cloud.x = -120 * cloud.scale;
      }
    }
  }

  render(ctx, elapsedTime) {
    this._drawBackground(ctx, elapsedTime);
    this._drawGround(ctx);
    this._drawPlatforms(ctx);
    this._drawBoundaries(ctx);
  }

  /* ------------------------------------------------------------------------
     Background: Sky, Sun, Pixel-Cartoon Clouds & Layered Hills
     ------------------------------------------------------------------------ */
  _drawBackground(ctx, elapsedTime) {
    const { WIDTH, HEIGHT, COLORS } = this.config;

    // 1. Sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    skyGrad.addColorStop(0, COLORS.skyTop);
    skyGrad.addColorStop(0.55, COLORS.skyMid);
    skyGrad.addColorStop(1, COLORS.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // 2. Stepped cartoon sun
    const sunX = 1070;
    const sunY = 122;
    const pulse = Math.sin(elapsedTime * 1.8) * 3;

    ctx.fillStyle = COLORS.sunGlow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 64 + pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = COLORS.sunCore;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 40, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 3;
    ctx.strokeStyle = COLORS.ink;
    ctx.stroke();

    // 3. Drifting clouds
    for (const cloud of this.clouds) {
      this._drawPixelCloud(ctx, cloud.x, cloud.y, cloud.scale);
    }

    // 4. Far rolling hills
    this._drawHills(
      ctx,
      this.bounds.groundY,
      [
        { x: 0, y: 470 },
        { x: 220, y: 420 },
        { x: 460, y: 465 },
        { x: 740, y: 405 },
        { x: 1020, y: 450 },
        { x: 1280, y: 415 },
      ],
      COLORS.hillFar,
      COLORS.hillFarEdge
    );

    // 5. Near rolling hills
    this._drawHills(
      ctx,
      this.bounds.groundY,
      [
        { x: 0, y: 525 },
        { x: 180, y: 545 },
        { x: 390, y: 485 },
        { x: 650, y: 535 },
        { x: 910, y: 480 },
        { x: 1140, y: 525 },
        { x: 1280, y: 505 },
      ],
      COLORS.hillNear,
      COLORS.hillNearEdge
    );
  }

  _drawPixelCloud(ctx, x, y, scale) {
    const { COLORS } = this.config;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(scale, scale);

    // Crisp cartoon-pixel cloud silhouette
    ctx.beginPath();
    ctx.moveTo(-54, 16);
    ctx.lineTo(-54, 2);
    ctx.lineTo(-42, 2);
    ctx.lineTo(-42, -12);
    ctx.lineTo(-22, -12);
    ctx.lineTo(-22, -26);
    ctx.lineTo(14, -26);
    ctx.lineTo(14, -14);
    ctx.lineTo(36, -14);
    ctx.lineTo(36, 0);
    ctx.lineTo(52, 0);
    ctx.lineTo(52, 16);
    ctx.closePath();

    ctx.fillStyle = COLORS.cloudFill;
    ctx.fill();

    // Bottom pixel shade band
    ctx.fillStyle = COLORS.cloudShade;
    ctx.fillRect(-51, 8, 100, 7);

    ctx.lineWidth = 3;
    ctx.lineJoin = "miter";
    ctx.strokeStyle = COLORS.ink;
    ctx.stroke();

    ctx.restore();
  }

  _drawHills(ctx, baseY, points, fillColor, edgeColor) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(points[0].x, baseY);
    ctx.lineTo(points[0].x, points[0].y);

    for (let i = 0; i < points.length - 1; i++) {
      const curr = points[i];
      const next = points[i + 1];
      const midX = (curr.x + next.x) / 2;
      const midY = (curr.y + next.y) / 2;
      ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
    }

    const last = points[points.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.lineTo(last.x, baseY);
    ctx.closePath();

    ctx.fillStyle = fillColor;
    ctx.fill();

    // Top ridge highlight/edge
    ctx.lineWidth = 4;
    ctx.strokeStyle = edgeColor;
    ctx.stroke();
    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     Ground: Pixel-Brick Earth + Lush Cartoon Turf Cap
     ------------------------------------------------------------------------ */
  _drawGround(ctx) {
    const { COLORS } = this.config;
    const g = this.ground;
    const turfHeight = 22;

    // 1. Earthy sub-layer
    ctx.fillStyle = COLORS.groundBody;
    ctx.fillRect(g.x, g.y + turfHeight, g.w, g.h - turfHeight);

    // Subtle pixel-art brick/stone blocks inside the ground
    const brickW = 48;
    const brickH = 24;
    const startY = g.y + turfHeight + 8;

    for (let row = 0; row < 3; row++) {
      const y = startY + row * brickH;
      if (y + brickH > g.y + g.h) break;
      const offset = row % 2 === 0 ? 0 : brickW / 2;

      for (let x = g.x - offset; x < g.x + g.w; x += brickW) {
        const bx = Math.max(g.x + 4, x + 3);
        const bw = Math.min(brickW - 6, g.x + g.w - bx - 4);
        if (bw <= 8) continue;

        ctx.fillStyle = COLORS.groundBodyDark;
        ctx.fillRect(bx, y + brickH - 6, bw, 4);

        ctx.fillStyle = COLORS.groundBodyLight;
        ctx.fillRect(bx, y, bw, 3);
      }
    }

    // 2. Top turf cap
    const turfColor = g.painted && g.paintColor ? g.paintColor : COLORS.groundTop;
    ctx.fillStyle = turfColor;
    ctx.fillRect(g.x, g.y, g.w, turfHeight);

    // Highlight strip on top edge
    if (!g.painted) {
      ctx.fillStyle = COLORS.groundTopHighlight;
      ctx.fillRect(g.x, g.y + 3, g.w, 5);

      ctx.fillStyle = COLORS.groundTopShadow;
      ctx.fillRect(g.x, g.y + turfHeight - 5, g.w, 5);
    }

    // Stepped pixel grass overhangs
    const stepW = 24;
    for (let x = g.x + 12; x < g.x + g.w - stepW; x += stepW * 2) {
      ctx.fillStyle = turfColor;
      ctx.fillRect(x, g.y + turfHeight, 12, 6);
      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(x, g.y + turfHeight + 6, 12, 3);
    }

    // Bold cartoon ink outline along ground top and turf divider
    ctx.fillStyle = COLORS.ink;
    ctx.fillRect(g.x, g.y, g.w, 3);
    ctx.fillRect(g.x, g.y + turfHeight, g.w, 3);
  }

  /* ------------------------------------------------------------------------
     Floating Platforms: Crisp Inked Cartoon/Pixel Blocks
     ------------------------------------------------------------------------ */
  _drawPlatforms(ctx) {
    const { COLORS } = this.config;

    for (const p of this.platforms) {
      const fill = p.painted && p.paintColor ? p.paintColor : COLORS.platformBody;

      // Soft drop shadow
      ctx.fillStyle = COLORS.platformShadow;
      ctx.fillRect(p.x + 6, p.y + 8, p.w, p.h);

      // Main block fill
      ctx.fillStyle = fill;
      ctx.fillRect(p.x, p.y, p.w, p.h);

      // Top pixel highlight & underside shadow
      if (!p.painted) {
        ctx.fillStyle = COLORS.platformHighlight;
        ctx.fillRect(p.x + 3, p.y + 3, p.w - 6, 6);

        ctx.fillStyle = COLORS.platformShade;
        ctx.fillRect(p.x + 3, p.y + p.h - 10, p.w - 6, 4);

        ctx.fillStyle = COLORS.platformUnderside;
        ctx.fillRect(p.x + 3, p.y + p.h - 6, p.w - 6, 3);
      }

      // Crisp pixel-art corner rivets / end-cap details
      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(p.x + 10, p.y + Math.floor(p.h / 2) - 2, 4, 4);
      ctx.fillRect(p.x + p.w - 14, p.y + Math.floor(p.h / 2) - 2, 4, 4);

      // Bold cartoon ink border
      ctx.lineWidth = 3;
      ctx.strokeStyle = COLORS.ink;
      ctx.strokeRect(p.x + 1.5, p.y + 1.5, p.w - 3, p.h - 3);
    }
  }

  /* ------------------------------------------------------------------------
     Game Boundaries: Left/Right Studio Walls & Top Ceiling Frame
     ------------------------------------------------------------------------ */
  _drawBoundaries(ctx) {
    const { WIDTH, HEIGHT, COLORS } = this.config;
    const { wallThickness: wt, ceilingThickness: ct } = this.bounds;

    // Left wall
    this._drawWallBeam(ctx, 0, 0, wt, HEIGHT, true);

    // Right wall
    this._drawWallBeam(ctx, WIDTH - wt, 0, wt, HEIGHT, false);

    // Top ceiling beam
    ctx.fillStyle = COLORS.wallBase;
    ctx.fillRect(wt, 0, WIDTH - wt * 2, ct);
    ctx.fillStyle = COLORS.wallLight;
    ctx.fillRect(wt, 3, WIDTH - wt * 2, 5);
    ctx.fillStyle = COLORS.wallDark;
    ctx.fillRect(wt, ct - 6, WIDTH - wt * 2, 6);

    // Top ceiling rivets
    ctx.fillStyle = COLORS.wallTrim;
    for (let x = wt + 44; x < WIDTH - wt - 20; x += 96) {
      ctx.fillRect(x, 9, 8, 5);
    }

    // Inner ceiling ink border
    ctx.fillStyle = COLORS.ink;
    ctx.fillRect(wt, ct - 3, WIDTH - wt * 2, 3);

    // Corner studio cap blocks
    this._drawCornerCap(ctx, 0, 0, wt, ct);
    this._drawCornerCap(ctx, WIDTH - wt, 0, wt, ct);
  }

  _drawWallBeam(ctx, x, y, w, h, isLeft) {
    const { COLORS } = this.config;

    ctx.fillStyle = COLORS.wallBase;
    ctx.fillRect(x, y, w, h);

    // Highlight & shadow strips
    ctx.fillStyle = COLORS.wallLight;
    ctx.fillRect(isLeft ? x + 4 : x + w - 9, y, 5, h);

    ctx.fillStyle = COLORS.wallDark;
    ctx.fillRect(isLeft ? x + w - 8 : x + 3, y, 5, h);

    // Periodic pixel-art rivets along the wall
    ctx.fillStyle = COLORS.wallTrim;
    for (let ry = 56; ry < h - 24; ry += 72) {
      ctx.fillRect(x + Math.floor(w / 2) - 3, ry, 6, 6);
    }

    // Inner ink boundary line
    ctx.fillStyle = COLORS.ink;
    ctx.fillRect(isLeft ? x + w - 3 : x, y, 3, h);
  }

  _drawCornerCap(ctx, x, y, w, h) {
    const { COLORS } = this.config;
    ctx.fillStyle = COLORS.wallTrim;
    ctx.fillRect(x, y, w, h);
    ctx.lineWidth = 3;
    ctx.strokeStyle = COLORS.ink;
    ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
  }
};
