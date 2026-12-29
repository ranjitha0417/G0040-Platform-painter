/* ==========================================================================
   Platform Painter — Keyboard & Pointer Input Manager
   ========================================================================== */

window.PlatformPainter = window.PlatformPainter || {};

window.PlatformPainter.Input = class Input {
  constructor(canvas, config) {
    this.canvas = canvas;
    this.config = config;

    this.keys = new Set();
    this.justPressed = new Set();

    // Pointer position in logical canvas coordinates (0..WIDTH, 0..HEIGHT)
    this.pointer = {
      x: config.WIDTH / 2,
      y: config.HEIGHT / 2,
      inside: false,
      down: false,
      justPressed: false,
    };

    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onKeyUp = this._handleKeyUp.bind(this);
    this._onBlur = this._handleBlur.bind(this);
    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onPointerDown = this._handlePointerDown.bind(this);
    this._onPointerUp = this._handlePointerUp.bind(this);
    this._onPointerLeave = this._handlePointerLeave.bind(this);

    this.attach();
  }

  attach() {
    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("keyup", this._onKeyUp);
    window.addEventListener("blur", this._onBlur);

    this.canvas.addEventListener("pointermove", this._onPointerMove);
    this.canvas.addEventListener("pointerdown", this._onPointerDown);
    window.addEventListener("pointerup", this._onPointerUp);
    this.canvas.addEventListener("pointerleave", this._onPointerLeave);
  }

  destroy() {
    window.removeEventListener("keydown", this._onKeyDown);
    window.removeEventListener("keyup", this._onKeyUp);
    window.removeEventListener("blur", this._onBlur);

    this.canvas.removeEventListener("pointermove", this._onPointerMove);
    this.canvas.removeEventListener("pointerdown", this._onPointerDown);
    window.removeEventListener("pointerup", this._onPointerUp);
    this.canvas.removeEventListener("pointerleave", this._onPointerLeave);
  }

  isDown(code) {
    return this.keys.has(code);
  }

  wasPressed(code) {
    return this.justPressed.has(code);
  }

  consumePressed(code) {
    if (!this.justPressed.has(code)) return false;
    this.justPressed.delete(code);
    return true;
  }

  consumePointerPress() {
    if (!this.pointer.justPressed) return false;
    this.pointer.justPressed = false;
    return true;
  }

  endFrame() {
    this.justPressed.clear();
    this.pointer.justPressed = false;
  }

  _handleKeyDown(event) {
    const blockedKeys = new Set([
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "Space",
      "Tab",
    ]);

    if (blockedKeys.has(event.code)) {
      event.preventDefault();
    }

    if (!this.keys.has(event.code)) {
      this.justPressed.add(event.code);
    }
    this.keys.add(event.code);
  }

  _handleKeyUp(event) {
    this.keys.delete(event.code);
  }

  _handleBlur() {
    this.keys.clear();
    this.justPressed.clear();
    this.pointer.down = false;
    this.pointer.justPressed = false;
  }

  _updatePointerCoords(event) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const scaleX = this.config.WIDTH / rect.width;
    const scaleY = this.config.HEIGHT / rect.height;

    this.pointer.x = (event.clientX - rect.left) * scaleX;
    this.pointer.y = (event.clientY - rect.top) * scaleY;
  }

  _handlePointerMove(event) {
    this._updatePointerCoords(event);
    this.pointer.inside = true;
  }

  _handlePointerDown(event) {
    if (event.button !== 0) return;
    this._updatePointerCoords(event);
    this.pointer.inside = true;
    this.pointer.down = true;
    this.pointer.justPressed = true;
  }

  _handlePointerUp() {
    this.pointer.down = false;
  }

  _handlePointerLeave() {
    this.pointer.inside = false;
  }
};
