export class InputController {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.keys = new Set();
    this.mouseSteer = false;
    this.mouseNormX = 0;
    this.mouseThrottle = false;
    this._bind();
  }

  _bind() {
    if (typeof window === 'undefined') return;
    window.addEventListener('keydown', (e) => {
      const c = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(c)) e.preventDefault();
      if (!this.keys.has(c)) {
        if (c === 'KeyR' && this.callbacks.onRestart) this.callbacks.onRestart();
        if ((c === 'KeyP' || c === 'Escape') && this.callbacks.onPause) this.callbacks.onPause();
        if (c === 'KeyM' && this.callbacks.onMute) this.callbacks.onMute();
        if (c === 'Enter' && this.callbacks.onConfirm) this.callbacks.onConfirm();
      }
      this.keys.add(c);
      if (this.callbacks.onAnyInteraction) this.callbacks.onAnyInteraction();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => { this.keys.clear(); this.mouseThrottle = false; });

    if (this.canvas) {
      this.canvas.addEventListener('mousemove', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        if (rect.width <= 0) return;
        this.mouseNormX = Math.max(-1, Math.min(1, (((e.clientX - rect.left) / rect.width) * 2 - 1) * 1.45));
      });
      this.canvas.addEventListener('mousedown', (e) => {
        if (e.button === 0) this.mouseThrottle = true;
        if (this.callbacks.onAnyInteraction) this.callbacks.onAnyInteraction();
      });
      window.addEventListener('mouseup', () => { this.mouseThrottle = false; });
    }
  }

  setMouseSteer(enabled) { this.mouseSteer = !!enabled; }

  getDrivingInput() {
    const k = this.keys;
    let throttle = k.has('KeyW') || k.has('ArrowUp') ? 1 : 0;
    const brake = k.has('KeyS') || k.has('ArrowDown') ? 1 : 0;
    const drift = k.has('Space');
    let steer = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    if (this.mouseSteer && steer === 0) {
      steer = Math.abs(this.mouseNormX) < 0.08 ? 0 : this.mouseNormX;
      if (this.mouseThrottle && brake === 0) throttle = 1;
    }
    return { throttle, brake, steer, drift };
  }
}
