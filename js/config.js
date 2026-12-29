/* ==========================================================================
   Platform Painter — Game Configuration & Constants
   ========================================================================== */

window.PlatformPainter = window.PlatformPainter || {};

window.PlatformPainter.CONFIG = Object.freeze({
  TITLE: "PLATFORM PAINTER",
  SUBTITLE: "Phase 1 · Single-Screen 2D Canvas Ready",

  // Fixed logical coordinate space (16:9 single-screen arena)
  WIDTH: 1280,
  HEIGHT: 720,

  // Timing
  MAX_DELTA: 0.05, // Clamp dt to 50ms to avoid physics jumps on tab switch

  // Visual grid
  GRID_MINOR: 40,
  GRID_MAJOR: 160,

  // Studio palette (shared across future phases)
  COLORS: Object.freeze({
    bgTop: "#1a2335",
    bgBottom: "#111827",
    gridMinor: "rgba(148, 163, 184, 0.06)",
    gridMajor: "rgba(148, 163, 184, 0.13)",
    frameAccent: "rgba(56, 189, 248, 0.35)",
    textPrimary: "#f1f5f9",
    textSecondary: "#94a3b8",
    textMuted: "#64748b",
    swatches: Object.freeze([
      "#38bdf8", // Sky Cyan
      "#fb7185", // Coral Pink
      "#fbbf24", // Warm Amber
      "#34d399", // Fresh Mint
    ]),
  }),

  // Game state constants (extended in future phases)
  STATES: Object.freeze({
    READY: "ready",
    PLAYING: "playing",
    PAUSED: "paused",
  }),
});
