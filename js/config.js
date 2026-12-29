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

  // Level 1: "The First Brush" — safe platforms, simple gaps, tutorial & exit
  LEVEL_NAME: "LVL 1: THE FIRST BRUSH",

  PLATFORMS: Object.freeze([
    { id: "p1", x: 185, y: 520, w: 190, h: 28 },
    { id: "p2", x: 615, y: 425, w: 210, h: 28 },
    { id: "p3", x: 1025, y: 315, w: 190, h: 28 },
    { id: "p4", x: 520, y: 195, w: 250, h: 28 },
  ]),

  // Simple, structured gaps leading from start to the exit platform
  MISSING_PLATFORMS: Object.freeze([
    { id: "m1", x: 420, y: 470, w: 150, h: 26, label: "First Gap" },
    { id: "m2", x: 855, y: 368, w: 145, h: 26, label: "Second Gap" },
    { id: "m3", x: 815, y: 248, w: 160, h: 26, label: "Final Gap" },
    { id: "m4", x: 565, y: 310, w: 145, h: 26, label: "Shortcut Gap" },
  ]),

  TUTORIAL_SIGNS: Object.freeze([
    { x: 115, y: 624, title: "MOVE & JUMP", body: "A/D + SPACE" },
    { x: 280, y: 520, title: "PAINT GAPS", body: "CLICK DASHED SLOT" },
    { x: 720, y: 425, title: "WATCH INK", body: "-25 INK / BLOCK" },
    { x: 1120, y: 315, title: "REACH GOAL", body: "PRESS R TO RESET" },
  ]),

  TUTORIAL_STEPS: Object.freeze([
    {
      id: "move",
      title: "1/4 · MOVEMENT",
      message: "Press A / D or Left / Right Arrow keys to move across the floor.",
    },
    {
      id: "jump",
      title: "2/4 · JUMPING",
      message: "Press SPACE, W, or Up Arrow to jump onto safe platforms.",
    },
    {
      id: "paint",
      title: "3/4 · PAINTING",
      message: "Click any dashed gap slot with your mouse to paint a solid platform!",
    },
    {
      id: "ink",
      title: "4/4 · INK MANAGEMENT",
      message: "Each platform costs 25 Ink (top-left meter). Reach GOAL — press R to reset!",
    },
  ]),

  EXIT_POINT: Object.freeze({
    x: 623,
    y: 135,
    w: 44,
    h: 60,
  }),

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
    WON: "won",
  }),
});
