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

    // HUD
    hudBg: "rgba(28, 27, 46, 0.84)",
    hudText: "#f8fafc",
    hudMuted: "#cbd5e1",
  }),

  // Default Stage 1 floating platform layout (x, y, width, height)
  PLATFORMS: Object.freeze([
    { id: "p1", x: 110, y: 500, w: 220, h: 28 },
    { id: "p2", x: 950, y: 500, w: 220, h: 28 },
    { id: "p3", x: 470, y: 425, w: 340, h: 28 },
    { id: "p4", x: 170, y: 315, w: 240, h: 28 },
    { id: "p5", x: 870, y: 315, w: 240, h: 28 },
    { id: "p6", x: 495, y: 205, w: 290, h: 28 },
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

  STATES: Object.freeze({
    READY: "ready",
    PLAYING: "playing",
    PAUSED: "paused",
  }),
});
