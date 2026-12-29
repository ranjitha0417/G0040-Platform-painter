/* ==========================================================================
   Platform Painter — Game Configuration, Palette & Stage Layout
   ========================================================================== */

window.PlatformPainter = window.PlatformPainter || {};

window.PlatformPainter.CONFIG = Object.freeze({
  TITLE: "PLATFORM PAINTER",

  // Fixed logical coordinate space (16:9 single-screen arena)
  WIDTH: 1280,
  HEIGHT: 720,

  // Timing
  FIXED_DT: 1 / 120,
  MAX_DELTA: 0.05,

  // Playable arena boundaries (inside the decorative side/top walls)
  ARENA: Object.freeze({
    wallThickness: 28,
    ceilingThickness: 24,
    groundY: 624,
    groundHeight: 96,
    left: 28,
    right: 1252,
    top: 24,
    bottom: 624,
  }),

  // Polished 2D Cartoon / Pixel-Art Palette
  COLORS: Object.freeze({
    ink: "#1c1b2e",
    inkSoft: "rgba(28, 27, 46, 0.25)",

    // Sky & atmosphere
    skyTop: "#5ec8ff",
    skyMid: "#9be2ff",
    skyBottom: "#dcf7ff",
    sunCore: "#fff3a1",
    sunGlow: "rgba(255, 243, 161, 0.35)",

    // Clouds & parallax hills
    cloudFill: "#ffffff",
    cloudShade: "#d7eefc",
    hillFar: "#8fd4c4",
    hillFarEdge: "#68b8a6",
    hillNear: "#64bd97",
    hillNearEdge: "#449b77",

    // Boundaries (studio wood/stone border frame)
    wallBase: "#475569",
    wallLight: "#64748b",
    wallDark: "#334155",
    wallTrim: "#f59e0b",

    // Ground
    groundTop: "#7bd959",
    groundTopHighlight: "#a8f07d",
    groundTopShadow: "#4ea83b",
    groundBody: "#8c5a3c",
    groundBodyDark: "#6d4229",
    groundBodyLight: "#a6704e",

    // Floating platforms (unpainted neutral canvas-stone blocks)
    platformBody: "#e2e8f0",
    platformHighlight: "#ffffff",
    platformShade: "#b8c4d4",
    platformUnderside: "#8a99ad",
    platformShadow: "rgba(28, 27, 46, 0.22)",

    // Paint accents (ready for Phase 3+)
    swatches: Object.freeze([
      "#38bdf8", // Sky Cyan
      "#fb7185", // Coral Pink
      "#fbbf24", // Warm Amber
      "#34d399", // Fresh Mint
    ]),

    // Missing / paintable platform blueprint slots
    slotFill: "rgba(255, 255, 255, 0.18)",
    slotHoverFill: "rgba(56, 189, 248, 0.25)",
    slotStroke: "rgba(28, 27, 46, 0.58)",
    slotHoverStroke: "#1c1b2e",
    slotIcon: "rgba(28, 27, 46, 0.45)",

    // HUD
    hudBg: "rgba(28, 27, 46, 0.84)",
    hudText: "#f8fafc",
    hudMuted: "#cbd5e1",
  }),

  // Default Stage 1 solid platform layout (x, y, width, height)
  PLATFORMS: Object.freeze([
    { id: "p1", x: 76, y: 505, w: 175, h: 28 },
    { id: "p2", x: 1029, y: 505, w: 175, h: 28 },
    { id: "p3", x: 490, y: 425, w: 300, h: 28 },
    { id: "p4", x: 135, y: 315, w: 190, h: 28 },
    { id: "p5", x: 955, y: 315, w: 190, h: 28 },
    { id: "p6", x: 525, y: 190, w: 230, h: 28 },
  ]),

  // Intentional platform gaps where missing platforms can be painted into existence
  MISSING_PLATFORMS: Object.freeze([
    { id: "m1", x: 295, y: 465, w: 150, h: 26, label: "Lower-Left Gap" },
    { id: "m2", x: 835, y: 465, w: 150, h: 26, label: "Lower-Right Gap" },
    { id: "m3", x: 365, y: 355, w: 140, h: 26, label: "Mid-Left Gap" },
    { id: "m4", x: 775, y: 355, w: 140, h: 26, label: "Mid-Right Gap" },
    { id: "m5", x: 560, y: 265, w: 160, h: 26, label: "Upper-Center Gap" },
  ]),

  // Player character configuration
  PLAYER: Object.freeze({
    width: 36,
    height: 48,
    spawnX: 64,
    spawnY: 624 - 48,
    moveSpeed: 330,
    groundAccel: 2600,
    groundDecel: 2800,
    turnMultiplier: 1.85,
    airAccel: 1850,
    airDecel: 900,
    jumpForce: 680,
    jumpCutMultiplier: 0.5,
    coyoteTime: 0.09,
    jumpBufferTime: 0.1,
    gravity: 1600,
    apexThreshold: 110,
    apexGravityScale: 0.68,
    maxFallSpeed: 920,
    landSquashDuration: 0.11,
    STATES: Object.freeze({
      IDLE: "idle",
      RUNNING: "running",
      JUMPING: "jumping",
    }),
  }),

  // Ink resource configuration
  INK: Object.freeze({
    max: 100,
    costPerPlatform: 25,
  }),

  STATES: Object.freeze({
    READY: "ready",
    PLAYING: "playing",
    PAUSED: "paused",
  }),
});
