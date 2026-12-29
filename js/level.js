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

    this.levelIndex = 0;
    this.paintSplashes = [];
    this.clouds = this._createClouds();

    this.loadLevel(0);
  }

  loadLevel(index) {
    const levels = this.config.LEVELS;
    const safeIndex = Math.max(0, Math.min(index, levels.length - 1));
    const def = levels[safeIndex];

    this.levelIndex = safeIndex;
    this.levelDef = def;

    this.platforms = def.platforms.map((p) => ({
      ...p,
      painted: false,
      paintColor: null,
    }));

    this.missingPlatforms = def.missingPlatforms.map((m) => ({
      ...m,
      painted: false,
      paintColor: null,
      paintAnim: 0,
      hovered: false,
    }));

    this.hazards = (def.hazards || []).map((h) => ({
      ...h,
      dir: 1,
      angle: 0,
    }));

    this.tutorialSigns = def.tutorialSigns || [];
    this.exitPoint = { ...def.exitPoint };
    this.paintSplashes = [];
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

  getMissingPlatforms() {
    return this.missingPlatforms;
  }

  getPaintableSlotAt(x, y) {
    return (
      this.missingPlatforms.find(
        (m) => x >= m.x && x <= m.x + m.w && y >= m.y && y <= m.y + m.h
      ) || null
    );
  }

  _rectsOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  _overlapsAnySolid(candidate) {
    return this.getSolidRects().some(
      (solid) => solid.id !== candidate.id && this._rectsOverlap(candidate, solid)
    );
  }

  getPaintedSlotCount() {
    return this.missingPlatforms.filter((m) => m.painted).length;
  }

  paintSlot(slot, color) {
    if (!slot || slot.painted || this._overlapsAnySolid(slot)) {
      return false;
    }

    slot.painted = true;
    slot.paintColor = color;
    slot.paintAnim = 1;
    this._spawnPaintSplash(slot, color);
    return true;
  }

  resetMissingPlatforms() {
    for (const m of this.missingPlatforms) {
      m.painted = false;
      m.paintColor = null;
      m.paintAnim = 0;
    }
    this.paintSplashes = [];
  }

  _spawnPaintSplash(slot, color) {
    const count = 16;
    for (let i = 0; i < count; i++) {
      const px = slot.x + Math.random() * slot.w;
      const py = slot.y + Math.random() * slot.h;
      this.paintSplashes.push({
        x: px,
        y: py,
        vx: (Math.random() - 0.5) * 190,
        vy: -50 - Math.random() * 140,
        size: 4 + Math.floor(Math.random() * 5),
        color,
        life: 0.35 + Math.random() * 0.2,
        maxLife: 0.55,
      });
    }
  }

  getExitPoint() {
    return this.exitPoint;
  }

  checkExitReached(player) {
    if (!player.onGround) return false;
    return this._rectsOverlap(
      { x: player.x, y: player.y, w: player.width, h: player.height },
      this.exitPoint
    );
  }

  checkHazardHit(player) {
    const pad = 4;
    const playerBox = {
      x: player.x + pad,
      y: player.y + pad,
      w: player.width - pad * 2,
      h: player.height - pad * 2,
    };

    return this.hazards.some((h) =>
      this._rectsOverlap(playerBox, {
        x: h.x + 3,
        y: h.y + 3,
        w: h.w - 6,
        h: h.h - 6,
      })
    );
  }

  triggerFailSplash(player) {
    const colors = ["#e11d48", "#fb7185", "#fbbf24", "#ffffff"];
    const cx = player.x + player.width / 2;
    const cy = player.y + player.height / 2;
    for (let i = 0; i < 26; i++) {
      this.paintSplashes.push({
        x: cx,
        y: cy,
        vx: (Math.random() - 0.5) * 260,
        vy: -90 - Math.random() * 190,
        size: 4 + Math.floor(Math.random() * 5),
        color: colors[i % colors.length],
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
      });
    }
  }

  triggerGoalConfetti() {
    const { COLORS } = this.config;
    const ex = this.exitPoint;
    for (let i = 0; i < 36; i++) {
      const color = COLORS.swatches[i % COLORS.swatches.length];
      this.paintSplashes.push({
        x: ex.x + ex.w / 2,
        y: ex.y + ex.h / 2,
        vx: (Math.random() - 0.5) * 320,
        vy: -120 - Math.random() * 220,
        size: 5 + Math.floor(Math.random() * 5),
        color,
        life: 0.7 + Math.random() * 0.45,
        maxLife: 1.15,
      });
    }
  }

  getSolidRects() {
    const paintedSlots = this.missingPlatforms.filter((m) => m.painted);
    return [this.ground, ...this.platforms, ...paintedSlots];
  }

  update(dt, pointer) {
    const { WIDTH } = this.config;
    for (const cloud of this.clouds) {
      cloud.x += cloud.speed * dt;
      if (cloud.x - 120 * cloud.scale > WIDTH) {
        cloud.x = -120 * cloud.scale;
      }
    }

    for (const slot of this.missingPlatforms) {
      if (slot.paintAnim > 0) {
        slot.paintAnim = Math.max(0, slot.paintAnim - dt * 5.5);
      }
    }

    for (let i = this.paintSplashes.length - 1; i >= 0; i--) {
      const s = this.paintSplashes[i];
      s.vy += 420 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (s.life <= 0) {
        this.paintSplashes.splice(i, 1);
      }
    }

    for (const h of this.hazards) {
      if (h.axis === "y") {
        h.y += h.speed * h.dir * dt;
        if (h.y <= h.minY) {
          h.y = h.minY;
          h.dir = 1;
        } else if (h.y + h.h >= h.maxY) {
          h.y = h.maxY - h.h;
          h.dir = -1;
        }
      } else {
        h.x += h.speed * h.dir * dt;
        if (h.x <= h.minX) {
          h.x = h.minX;
          h.dir = 1;
        } else if (h.x + h.w >= h.maxX) {
          h.x = h.maxX - h.w;
          h.dir = -1;
        }
      }
      h.angle += h.dir * dt * 6;
    }

    if (pointer) {
      const hoveredSlot = pointer.inside
        ? this.getPaintableSlotAt(pointer.x, pointer.y)
        : null;
      for (const slot of this.missingPlatforms) {
        slot.hovered = slot === hoveredSlot;
      }
    }
  }

  render(ctx, elapsedTime, activeColor, hasEnoughInk = true) {
    this._drawBackground(ctx, elapsedTime);
    this._drawGround(ctx);
    this._drawTutorialSigns(ctx);
    this._drawPlatforms(ctx);
    this._drawMissingPlatforms(ctx, elapsedTime, activeColor, hasEnoughInk);
    this._drawHazards(ctx);
    this._drawExitPoint(ctx, elapsedTime);
    this._drawPaintSplashes(ctx);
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
     Missing Platforms: Paintable Blueprint Slots in Level Gaps
     ------------------------------------------------------------------------ */
  _drawMissingPlatforms(ctx, elapsedTime, activeColor, hasEnoughInk) {
    const { COLORS, INK } = this.config;
    const previewColor = activeColor || COLORS.swatches[0];

    for (const m of this.missingPlatforms) {
      if (m.painted) {
        if (m.paintAnim > 0) {
          const cx = m.x + m.w / 2;
          const cy = m.y + m.h / 2;
          const scale = 1 + Math.sin(m.paintAnim * Math.PI) * 0.1;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(scale, scale);
          ctx.translate(-cx, -cy);
          this._drawSolidPlatformBlock(ctx, m, m.paintColor || previewColor);
          ctx.restore();
        } else {
          this._drawSolidPlatformBlock(ctx, m, m.paintColor || previewColor);
        }
        continue;
      }

      const pulse = 0.75 + Math.sin(elapsedTime * 3.2) * 0.25;

      // Translucent blueprint fill
      if (m.hovered) {
        ctx.fillStyle = previewColor;
        ctx.globalAlpha = 0.28;
        ctx.fillRect(m.x, m.y, m.w, m.h);
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = COLORS.slotFill;
        ctx.fillRect(m.x, m.y, m.w, m.h);
      }

      // Animated dashed cartoon outline
      ctx.save();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = m.hovered ? COLORS.slotHoverStroke : COLORS.slotStroke;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -elapsedTime * 18;
      ctx.strokeRect(m.x + 1.5, m.y + 1.5, m.w - 3, m.h - 3);
      ctx.restore();

      // Corner pixel bracket accents
      const b = 6;
      ctx.fillStyle = m.hovered ? previewColor : COLORS.ink;
      ctx.globalAlpha = m.hovered ? 0.95 : 0.45 * pulse;
      ctx.fillRect(m.x - 1, m.y - 1, b, 3);
      ctx.fillRect(m.x - 1, m.y - 1, 3, b);
      ctx.fillRect(m.x + m.w - b + 1, m.y - 1, b, 3);
      ctx.fillRect(m.x + m.w - 2, m.y - 1, 3, b);
      ctx.fillRect(m.x - 1, m.y + m.h - 2, b, 3);
      ctx.fillRect(m.x - 1, m.y + m.h - b + 1, 3, b);
      ctx.fillRect(m.x + m.w - b + 1, m.y + m.h - 2, b, 3);
      ctx.fillRect(m.x + m.w - 2, m.y + m.h - b + 1, 3, b);

      // Centered pixel paint-drop icon indicating paintable location
      const cx = Math.round(m.x + m.w / 2);
      const cy = Math.round(m.y + m.h / 2);
      ctx.fillStyle = m.hovered ? previewColor : COLORS.slotIcon;
      ctx.globalAlpha = m.hovered ? 1 : 0.65 * pulse;
      ctx.fillRect(cx - 1, cy - 6, 2, 3);
      ctx.fillRect(cx - 3, cy - 3, 6, 4);
      ctx.fillRect(cx - 4, cy + 1, 8, 4);
      ctx.fillRect(cx - 2, cy + 5, 4, 2);

      ctx.globalAlpha = 1;

      if (m.hovered) {
        ctx.font = '700 11px "Cascadia Mono", "Consolas", monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.fillStyle = hasEnoughInk ? COLORS.ink : "#e11d48";
        ctx.fillText(
          hasEnoughInk ? `CLICK TO PAINT (-${INK.costPerPlatform} INK)` : "OUT OF INK!",
          cx,
          m.y - 6
        );
      }
    }
  }

  _drawPaintSplashes(ctx) {
    for (const s of this.paintSplashes) {
      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), s.size, s.size);
    }
    ctx.globalAlpha = 1;
  }

  _drawSolidPlatformBlock(ctx, p, fill) {
    const { COLORS } = this.config;

    // Soft drop shadow
    ctx.fillStyle = COLORS.platformShadow;
    ctx.fillRect(p.x + 6, p.y + 8, p.w, p.h);

    // Main block fill
    ctx.fillStyle = fill;
    ctx.fillRect(p.x, p.y, p.w, p.h);

    // Top highlight & underside shadow
    ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
    ctx.fillRect(p.x + 3, p.y + 3, p.w - 6, 5);
    ctx.fillStyle = "rgba(28, 27, 46, 0.18)";
    ctx.fillRect(p.x + 3, p.y + p.h - 7, p.w - 6, 4);

    // Corner rivets
    ctx.fillStyle = COLORS.ink;
    ctx.fillRect(p.x + 10, p.y + Math.floor(p.h / 2) - 2, 4, 4);
    ctx.fillRect(p.x + p.w - 14, p.y + Math.floor(p.h / 2) - 2, 4, 4);

    // Bold cartoon ink border
    ctx.lineWidth = 3;
    ctx.strokeStyle = COLORS.ink;
    ctx.strokeRect(p.x + 1.5, p.y + 1.5, p.w - 3, p.h - 3);
  }

  _drawHazards(ctx) {
    const { COLORS } = this.config;

    for (const h of this.hazards) {
      const cx = h.x + h.w / 2;
      const cy = h.y + h.h / 2;

      // Dotted patrol track so the player can read the hazard's path
      ctx.save();
      ctx.strokeStyle = "rgba(28, 27, 46, 0.25)";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      if (h.axis === "y") {
        ctx.moveTo(cx, h.minY + h.h / 2);
        ctx.lineTo(cx, h.maxY - h.h / 2);
      } else {
        ctx.moveTo(h.minX + h.w / 2, cy);
        ctx.lineTo(h.maxX - h.w / 2, cy);
      }
      ctx.stroke();
      ctx.restore();

      // Spinning spike drone
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(h.angle);

      const r = h.w / 2;
      ctx.fillStyle = "#e11d48";
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 2.5;

      // Outer 4-point saw spikes
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? r + 3 : r - 4;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner core
      ctx.fillStyle = "#1c1b2e";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
      ctx.fill();

      // Angry glowing eyes
      ctx.fillStyle = "#fde047";
      ctx.fillRect(-5, -2, 3, 3);
      ctx.fillRect(2, -2, 3, 3);

      ctx.restore();
    }
  }

  /* ------------------------------------------------------------------------
     Tutorial Signposts & Level Exit Portal
     ------------------------------------------------------------------------ */
  _drawTutorialSigns(ctx) {
    const { COLORS } = this.config;

    for (const sign of this.tutorialSigns) {
      const boardW = 148;
      const boardH = 40;
      const boardX = Math.round(sign.x - boardW / 2);
      const boardY = Math.round(sign.y - boardH - 14);

      // Wooden post
      ctx.fillStyle = "#78350f";
      ctx.fillRect(sign.x - 4, boardY + boardH, 8, 14);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = COLORS.ink;
      ctx.strokeRect(sign.x - 4, boardY + boardH, 8, 14);

      // Signboard
      ctx.fillStyle = "#fef3c7";
      ctx.fillRect(boardX, boardY, boardW, boardH);
      ctx.fillStyle = "#fde68a";
      ctx.fillRect(boardX + 2, boardY + boardH - 8, boardW - 4, 6);
      ctx.strokeRect(boardX, boardY, boardW, boardH);

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = COLORS.ink;
      ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(sign.title, sign.x, boardY + 13);

      ctx.fillStyle = "#475569";
      ctx.font = '700 10px "Cascadia Mono", "Consolas", monospace';
      ctx.fillText(sign.body, sign.x, boardY + 28);
    }
  }

  _drawExitPoint(ctx, elapsedTime) {
    const { COLORS } = this.config;
    const ex = this.exitPoint;
    const cx = ex.x + ex.w / 2;
    const cy = ex.y + ex.h / 2;
    const bob = Math.sin(elapsedTime * 3.5) * 3;

    // Soft glowing aura behind exit arch
    ctx.fillStyle = "rgba(52, 211, 153, 0.25)";
    ctx.beginPath();
    ctx.arc(cx, cy, 38 + Math.sin(elapsedTime * 4) * 3, 0, Math.PI * 2);
    ctx.fill();

    // Outer wooden/inked arch frame
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(ex.x, ex.y + 12, ex.w, ex.h - 12);
    ctx.beginPath();
    ctx.arc(cx, ex.y + 14, ex.w / 2, Math.PI, 0);
    ctx.fill();

    ctx.lineWidth = 3;
    ctx.strokeStyle = COLORS.ink;
    ctx.strokeRect(ex.x + 1.5, ex.y + 12, ex.w - 3, ex.h - 13.5);

    // Swirling paint portal core
    const innerPad = 7;
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(ex.x + innerPad, ex.y + 16, ex.w - innerPad * 2, ex.h - 18);

    const swirlColor =
      COLORS.swatches[Math.floor(elapsedTime * 2) % COLORS.swatches.length];
    ctx.fillStyle = swirlColor;
    ctx.beginPath();
    ctx.arc(cx, cy + 5, 10 + Math.sin(elapsedTime * 6) * 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(cx - 2, cy + 3, 4, 0, Math.PI * 2);
    ctx.fill();

    // Floating GOAL badge above the arch
    ctx.font = '800 12px "Cascadia Mono", "Consolas", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillStyle = COLORS.ink;
    ctx.fillText("GOAL", cx + 1, ex.y - 7 + bob);
    ctx.fillStyle = "#34d399";
    ctx.fillText("GOAL", cx, ex.y - 8 + bob);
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
