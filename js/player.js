/* ==========================================================================
   Platform Painter — Player Character (Physics, States & 2D Sprite Renderer)
   ========================================================================== */

window.PlatformPainter = window.PlatformPainter || {};

window.PlatformPainter.Player = class Player {
  constructor(config) {
    this.config = config;
    const pCfg = config.PLAYER;

    this.width = pCfg.width;
    this.height = pCfg.height;
    this.x = pCfg.spawnX;
    this.y = pCfg.spawnY;

    this.vx = 0;
    this.vy = 0;
    this.facing = 1; // 1 = right, -1 = left
    this.onGround = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;

    this.state = pCfg.STATES.IDLE;
    this.animTimer = 0;
    this.landSquashTimer = 0;
    this.lastLandedId = null;
    this.activeBrushColor = config.COLORS.swatches[0];

    // Lightweight footstep & landing dust particles
    this.dustPuffs = [];
    this._dustCooldown = 0;
  }

  update(dt, input, level, camera) {
    const pCfg = this.config.PLAYER;
    const bounds = level.getBounds();
    const solids = level.getSolidRects();
    const wasOnGround = this.onGround;
    const impactVy = this.vy;

    // 1. Horizontal acceleration, deceleration & snappy turn-around traction
    const moveLeft = input.isDown("ArrowLeft") || input.isDown("KeyA");
    const moveRight = input.isDown("ArrowRight") || input.isDown("KeyD");
    const dir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);

    let accel = this.onGround ? pCfg.groundAccel : pCfg.airAccel;
    const decel = this.onGround ? pCfg.groundDecel : pCfg.airDecel;

    if (dir !== 0) {
      if (this.vx !== 0 && Math.sign(this.vx) !== dir) {
        accel *= pCfg.turnMultiplier;
      }
      this.facing = dir;
      this.vx = this._moveToward(this.vx, dir * pCfg.moveSpeed, accel * dt);
    } else {
      this.vx = this._moveToward(this.vx, 0, decel * dt);
    }

    // 2. Coyote time & jump buffering
    if (this.onGround) {
      this.coyoteTimer = pCfg.coyoteTime;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    const jumpPressed =
      input.consumePressed("Space") ||
      input.consumePressed("ArrowUp") ||
      input.consumePressed("KeyW");

    if (jumpPressed) {
      this.jumpBufferTimer = pCfg.jumpBufferTime;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.vy = -pCfg.jumpForce;
      this.onGround = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.landSquashTimer = 0;
      this._spawnDust(this.x + this.width / 2, this.y + this.height, 4);
    }

    // Variable jump height when releasing jump key early
    const jumpHeld =
      input.isDown("Space") ||
      input.isDown("ArrowUp") ||
      input.isDown("KeyW");
    if (!jumpHeld && this.vy < -pCfg.jumpForce * pCfg.jumpCutMultiplier) {
      this.vy = -pCfg.jumpForce * pCfg.jumpCutMultiplier;
    }

    // 3. Gravity with subtle apex hang-time near jump peak
    const nearApex = !this.onGround && Math.abs(this.vy) < pCfg.apexThreshold;
    const gravityScale = nearApex ? pCfg.apexGravityScale : 1;
    this.vy = Math.min(this.vy + pCfg.gravity * gravityScale * dt, pCfg.maxFallSpeed);

    // 4. Horizontal movement & solid AABB collision resolution
    this.x += this.vx * dt;
    this._resolveHorizontalCollisions(solids, bounds);

    // 5. Vertical movement & improved landing detection
    const prevBottom = this.y + this.height;
    this.y += this.vy * dt;
    this.onGround = false;
    const landedSolid = this._resolveVerticalCollisions(solids, bounds, prevBottom);

    // Enforce strict arena containment
    this._enforceBoundaries(bounds);

    if (!wasOnGround && this.onGround) {
      this.landSquashTimer = pCfg.landSquashDuration;
      this.lastLandedId = landedSolid ? landedSolid.id : "ground";
      this._spawnDust(this.x + this.width / 2, this.y + this.height, 4);
      if (camera && impactVy > 650) {
        camera.triggerShake(2.5, 0.08);
      }
    }

    if (this.landSquashTimer > 0) {
      this.landSquashTimer = Math.max(0, this.landSquashTimer - dt);
    }

    // 6. Update animation state
    const nextState = !this.onGround
      ? pCfg.STATES.JUMPING
      : Math.abs(this.vx) > 15
      ? pCfg.STATES.RUNNING
      : pCfg.STATES.IDLE;

    if (nextState !== this.state) {
      this.state = nextState;
      this.animTimer = 0;
    } else {
      this.animTimer += dt;
    }

    // 7. Update running dust puffs
    if (this.state === pCfg.STATES.RUNNING) {
      this._dustCooldown -= dt;
      if (this._dustCooldown <= 0) {
        this._spawnDust(this.x + this.width / 2 - this.facing * 8, this.y + this.height, 1);
        this._dustCooldown = 0.14;
      }
    } else {
      this._dustCooldown = 0;
    }

    this._updateDust(dt);
  }

  _moveToward(current, target, maxDelta) {
    if (Math.abs(target - current) <= maxDelta) return target;
    return current + Math.sign(target - current) * maxDelta;
  }

  _aabbOverlaps(rect) {
    return (
      this.x < rect.x + rect.w &&
      this.x + this.width > rect.x &&
      this.y < rect.y + rect.h &&
      this.y + this.height > rect.y
    );
  }

  _resolveHorizontalCollisions(solids, bounds) {
    if (this.x < bounds.left) {
      this.x = bounds.left;
      this.vx = 0;
    } else if (this.x + this.width > bounds.right) {
      this.x = bounds.right - this.width;
      this.vx = 0;
    }

    for (const solid of solids) {
      if (!this._aabbOverlaps(solid)) continue;

      if (this.vx > 0) {
        this.x = solid.x - this.width;
        this.vx = 0;
      } else if (this.vx < 0) {
        this.x = solid.x + solid.w;
        this.vx = 0;
      }
    }
  }

  _resolveVerticalCollisions(solids, bounds, prevBottom) {
    let landedSolid = null;

    if (this.y < bounds.top) {
      this.y = bounds.top;
      if (this.vy < 0) this.vy = 0;
    }

    for (const solid of solids) {
      if (!this._aabbOverlaps(solid)) continue;

      if (this.vy >= 0) {
        this.y = solid.y - this.height;
        this.vy = 0;
        this.onGround = true;
        landedSolid = solid;
      } else {
        this.y = solid.y + solid.h;
        this.vy = 0;
      }
    }

    return landedSolid;
  }

  _enforceBoundaries(bounds) {
    if (this.x < bounds.left) {
      this.x = bounds.left;
      if (this.vx < 0) this.vx = 0;
    } else if (this.x + this.width > bounds.right) {
      this.x = bounds.right - this.width;
      if (this.vx > 0) this.vx = 0;
    }

    if (this.y < bounds.top) {
      this.y = bounds.top;
      if (this.vy < 0) this.vy = 0;
    } else if (this.y + this.height > bounds.bottom) {
      this.y = bounds.bottom - this.height;
      if (this.vy > 0) this.vy = 0;
      this.onGround = true;
    }
  }

  _spawnDust(x, y, count) {
    for (let i = 0; i < count; i++) {
      this.dustPuffs.push({
        x: x + (Math.random() - 0.5) * 12,
        y: y - 2,
        vx: (Math.random() - 0.5) * 45 - this.facing * 20,
        vy: -15 - Math.random() * 25,
        radius: 3 + Math.random() * 3,
        life: 0.28 + Math.random() * 0.12,
        maxLife: 0.4,
      });
    }
  }

  _updateDust(dt) {
    for (let i = this.dustPuffs.length - 1; i >= 0; i--) {
      const p = this.dustPuffs[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) {
        this.dustPuffs.splice(i, 1);
      }
    }
  }

  render(ctx) {
    const { COLORS, PLAYER } = this.config;

    // 1. Dust puffs behind player
    for (const p of this.dustPuffs) {
      const alpha = Math.max(0, p.life / p.maxLife) * 0.65;
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
      ctx.fillRect(Math.round(p.x - p.radius / 2), Math.round(p.y - p.radius / 2), Math.round(p.radius), Math.round(p.radius));
    }

    // 2. Ground contact shadow
    if (this.onGround) {
      ctx.fillStyle = COLORS.inkSoft;
      ctx.beginPath();
      ctx.ellipse(
        Math.round(this.x + this.width / 2),
        Math.round(this.y + this.height),
        15,
        4,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    // 3. Pose transforms & sprite drawing
    const centerX = Math.round(this.x + this.width / 2);
    const footY = Math.round(this.y + this.height);

    let bobY = 0;
    let bodyTilt = 0;
    let legSwing = 0;
    let armSwing = 0;
    let stretchX = 1;
    let stretchY = 1;

    if (this.state === PLAYER.STATES.IDLE) {
      bobY = Math.sin(this.animTimer * 4.2) * 1.5;
    } else if (this.state === PLAYER.STATES.RUNNING) {
      const cycle = this.animTimer * 14;
      bobY = Math.abs(Math.sin(cycle)) * -3;
      bodyTilt = 0.08;
      legSwing = Math.sin(cycle) * 7;
      armSwing = Math.cos(cycle) * 6;
    } else if (this.state === PLAYER.STATES.JUMPING) {
      if (this.vy < 0) {
        // Rising stretch
        stretchX = 0.92;
        stretchY = 1.08;
        armSwing = -8;
      } else {
        // Falling pose
        stretchX = 1.04;
        stretchY = 0.96;
        armSwing = -5;
      }
    }

    if (this.landSquashTimer > 0) {
      const t = this.landSquashTimer / PLAYER.landSquashDuration;
      stretchX = 1 + 0.14 * t;
      stretchY = 1 - 0.14 * t;
    }

    ctx.save();
    ctx.translate(centerX, footY + bobY);
    ctx.scale(this.facing * stretchX, stretchY);
    ctx.rotate(bodyTilt);

    this._drawCharacterSprite(ctx, legSwing, armSwing);

    ctx.restore();
  }

  _drawCharacterSprite(ctx, legSwing, armSwing) {
    const { COLORS, PLAYER } = this.config;
    const ink = COLORS.ink;
    const isJumping = this.state === PLAYER.STATES.JUMPING;

    // -- Back Arm --
    ctx.fillStyle = "#fde68a";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    if (this.landSquashTimer > 0) {
      const t = this.landSquashTimer / PLAYER.landSquashDuration;
      stretchX = 1 + 0.14 * t;
      stretchY = 1 - 0.14 * t;
    }

    ctx.save();
    ctx.translate(-8, -26);
    ctx.rotate((-armSwing * 0.06));
    ctx.fillRect(-3, 0, 6, 11);
    ctx.strokeRect(-3, 0, 6, 11);
    ctx.restore();

    // -- Legs & Boots --
    const leftLegY = isJumping ? -12 : -11 + Math.max(0, -legSwing * 0.45);
    const rightLegY = isJumping ? -10 : -11 + Math.max(0, legSwing * 0.45);
    const leftLegX = isJumping ? -9 : -9 + legSwing * 0.55;
    const rightLegX = isJumping ? 2 : 2 - legSwing * 0.55;

    // Back leg
    ctx.fillStyle = "#1e3a8a";
    ctx.fillRect(Math.round(leftLegX), Math.round(leftLegY), 7, 11);
    ctx.strokeRect(Math.round(leftLegX), Math.round(leftLegY), 7, 11);

    // Front leg
    ctx.fillStyle = "#2563eb";
    ctx.fillRect(Math.round(rightLegX), Math.round(rightLegY), 7, 11);
    ctx.strokeRect(Math.round(rightLegX), Math.round(rightLegY), 7, 11);

    // -- Torso (Painter Overalls + Shirt) --
    // White shirt base
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(-11, -30, 22, 20);
    ctx.strokeRect(-11, -30, 22, 20);

    // Blue painter overalls
    ctx.fillStyle = "#2563eb";
    ctx.fillRect(-11, -22, 22, 12);
    ctx.fillRect(-9, -29, 4, 8);
    ctx.fillRect(5, -29, 4, 8);
    ctx.strokeRect(-11, -22, 22, 12);

    // Overall pocket & paint splat accent
    ctx.fillStyle = this.activeBrushColor;
    ctx.fillRect(-5, -19, 10, 5);
    ctx.fillStyle = "#fb7185";
    ctx.fillRect(5, -16, 4, 3);

    // -- Head --
    ctx.fillStyle = "#fed7aa";
    ctx.fillRect(-11, -44, 22, 16);
    ctx.strokeRect(-11, -44, 22, 16);

    // Expressive Eye (blinks briefly in idle)
    const isBlinking =
      this.state === PLAYER.STATES.IDLE &&
      this.animTimer % 3.6 > 3.46;

    ctx.fillStyle = ink;
    if (isBlinking) {
      ctx.fillRect(2, -37, 5, 2);
    } else {
      ctx.fillRect(3, -39, 4, 5);
      // Tiny eye shine
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(5, -39, 2, 2);
    }

    // -- Painter Beret --
    ctx.fillStyle = "#fb7185";
    ctx.beginPath();
    ctx.moveTo(-14, -43);
    ctx.lineTo(-10, -51);
    ctx.lineTo(8, -51);
    ctx.lineTo(13, -43);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Beret stem
    ctx.fillStyle = ink;
    ctx.fillRect(-2, -54, 4, 3);

    // -- Front Arm & Paintbrush --
    if (this.landSquashTimer > 0) {
      const t = this.landSquashTimer / PLAYER.landSquashDuration;
      stretchX = 1 + 0.14 * t;
      stretchY = 1 - 0.14 * t;
    }

    ctx.save();
    ctx.translate(9, -26);
    ctx.rotate(armSwing * 0.06);

    // Arm
    ctx.fillStyle = "#fed7aa";
    ctx.fillRect(-3, 0, 6, 11);
    ctx.strokeRect(-3, 0, 6, 11);

    // Paintbrush handle
    ctx.fillStyle = "#b45309";
    ctx.fillRect(2, 4, 12, 4);
    ctx.strokeRect(2, 4, 12, 4);

    // Ferrule (metal band)
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(13, 4, 3, 4);

    // Paint-dipped brush tip
    ctx.fillStyle = this.activeBrushColor;
    ctx.fillRect(16, 3, 6, 6);
    ctx.strokeRect(16, 3, 6, 6);

    ctx.restore();
  }
};
