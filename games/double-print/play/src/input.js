import { PLATE_HEIGHT, PLATE_WIDTH } from './config.js';

export class InputController {
  constructor(canvas, renderer, handlers) {
    this.canvas = canvas;
    this.renderer = renderer;
    this.handlers = handlers;
    this.keysHeld = new Set();

    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerUp = this.onPointerUp.bind(this);
    this.onPointerLeave = this.onPointerLeave.bind(this);
    this.onContextMenu = this.onContextMenu.bind(this);
    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);

    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('pointerleave', this.onPointerLeave);
    canvas.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  onContextMenu(ev) {
    ev.preventDefault();
  }

  onPointerMove(ev) {
    const pt = this.renderer.clientToLogical(ev.clientX, ev.clientY);
    const hit = this.renderer.findHitTarget(pt.x, pt.y);
    this.renderer.hoverTargetId = hit ? hit.id : null;
    this.canvas.style.cursor = hit ? 'pointer' : 'crosshair';

    const platePt = this.renderer.logicalToPlate(pt.x, pt.y);
    if (platePt) {
      this.handlers.onCursorMove(platePt.x, platePt.y, platePt.panel);
    }
  }

  onPointerLeave() {
    this.renderer.hoverTargetId = null;
    this.handlers.onTempLoupe(false);
  }

  onPointerDown(ev) {
    this.handlers.onUserGesture();
    this.canvas.focus();

    if (ev.button === 2) {
      this.handlers.onTempLoupe(true);
      return;
    }
    if (ev.button !== 0) return;

    const pt = this.renderer.clientToLogical(ev.clientX, ev.clientY);
    const target = this.renderer.findHitTarget(pt.x, pt.y);
    if (target) {
      this.handlers.onAction(target.action, target.payload);
      return;
    }

    const platePt = this.renderer.logicalToPlate(pt.x, pt.y);
    if (platePt) {
      this.handlers.onCursorMove(platePt.x, platePt.y, platePt.panel);
      this.handlers.onInspect(platePt.x, platePt.y);
    }
  }

  onPointerUp(ev) {
    if (ev.button === 2) {
      this.handlers.onTempLoupe(false);
    }
  }

  onKeyDown(ev) {
    this.handlers.onUserGesture();
    const key = ev.key.toLowerCase();

    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(key)) {
      ev.preventDefault();
      this.keysHeld.add(key);
      return;
    }

    if (key === ' ' || key === 'enter') {
      ev.preventDefault();
      this.handlers.onConfirmOrInspect();
      return;
    }

    if (key === 'h') {
      this.handlers.onAction('hint');
    } else if (key === 'l') {
      this.handlers.onAction('toggle-loupe');
    } else if (key === 'm') {
      this.handlers.onAction('toggle-mute');
    } else if (key === 'p' || key === 'escape') {
      this.handlers.onAction('toggle-pause');
    } else if (key === 'r') {
      this.handlers.onAction('retry-plate');
    } else if (key === 'g') {
      this.handlers.onAction('open-title');
    } else if (key >= '1' && key <= '5') {
      this.handlers.onAction('select-plate', Number(key) - 1);
    }
  }

  onKeyUp(ev) {
    this.keysHeld.delete(ev.key.toLowerCase());
  }

  updateKeyboardCursor(state, dt) {
    if (state.screen !== 'playing' || this.keysHeld.size === 0) return;
    let dx = 0;
    let dy = 0;
    if (this.keysHeld.has('arrowleft') || this.keysHeld.has('a')) dx -= 1;
    if (this.keysHeld.has('arrowright') || this.keysHeld.has('d')) dx += 1;
    if (this.keysHeld.has('arrowup') || this.keysHeld.has('w')) dy -= 1;
    if (this.keysHeld.has('arrowdown') || this.keysHeld.has('s')) dy += 1;

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      const speed = 290;
      const nx = Math.max(0, Math.min(PLATE_WIDTH, state.cursor.x + (dx / len) * speed * dt));
      const ny = Math.max(0, Math.min(PLATE_HEIGHT, state.cursor.y + (dy / len) * speed * dt));
      this.handlers.onCursorMove(nx, ny, 'left');
    }
  }
}
