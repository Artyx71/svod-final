import { Quaternion, Vector3 } from 'three';

const TAU = 2 * Math.PI;
const KEY_STEP = Math.PI / 12;
const KEY_DIRECTIONS = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

export class Turntable {
  constructor(canvas, camera, update, {
    rotateOnWheel = true, horizontalTouch = false, yawLimit = Infinity, pitchLimit = Infinity,
  } = {}) {
    this.canvas = canvas;
    this.camera = camera;
    this.update = update;
    this.yawLimit = yawLimit;
    this.pitchLimit = pitchLimit;
    this.yaw = 0;
    this.pitch = 0;
    this.vertical = new Vector3(0, 1, 0);
    this.screenRight = new Vector3();
    this.yawRotation = new Quaternion();
    this.pitchRotation = new Quaternion();
    this.canvas.addEventListener('pointerdown', event => {
      if (!this.subject || !event.isPrimary || event.button !== 0) return;
      this.drag = { id: event.pointerId, x: event.clientX, y: event.clientY,
        direction: horizontalTouch && event.pointerType === 'touch' ? undefined : 'rotate' };
      this.canvas.setPointerCapture(event.pointerId);
    });
    this.canvas.addEventListener('pointermove', event => {
      if (this.drag?.id !== event.pointerId) return;
      const dx = event.clientX - this.drag.x, dy = event.clientY - this.drag.y;
      if (!this.drag.direction) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
        this.drag.direction = Math.abs(dx) > Math.abs(dy) ? 'rotate' : 'scroll';
      }
      if (this.drag.direction === 'rotate') this.spin(dx * .010, dy * .010);
      this.drag.x = event.clientX;
      this.drag.y = event.clientY;
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      this.canvas.addEventListener(type, event => {
        if (this.drag?.id === event.pointerId) this.drag = null;
      });
    }
    if (rotateOnWheel) {
      this.canvas.addEventListener('wheel', event => {
        if (!this.subject) return;
        event.preventDefault();
        const direction = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
        this.spin(Math.max(-120, Math.min(120, direction)) * .004);
      }, { passive: false });
    }
    this.canvas.addEventListener('keydown', event => {
      if (!this.subject) return;
      const direction = KEY_DIRECTIONS[event.key];
      if (!direction && event.key !== 'Home') return;
      event.preventDefault();
      if (event.key === 'Home') this.reset();
      else this.spin(direction[0] * KEY_STEP, direction[1] * KEY_STEP);
    });
  }

  mount(subject) {
    this.subject = subject;
    this.canvas.tabIndex = 0;
    this.canvas.setAttribute('aria-label', 'Вращение модели. Используйте стрелки влево, вправо, вверх и вниз');
    this.reset();
  }

  unmount() {
    if (!this.subject) return;
    if (this.drag && this.canvas.hasPointerCapture(this.drag.id)) this.canvas.releasePointerCapture(this.drag.id);
    this.drag = null;
    this.subject = null;
    this.canvas.removeAttribute('tabindex');
    this.canvas.setAttribute('aria-label', '3D-модель');
  }

  spin(yawDelta, pitchDelta = 0) {
    const range = (angle, limit) => Number.isFinite(limit) ? Math.min(limit, Math.max(-limit, angle)) : angle % TAU;
    this.yaw = range(this.yaw + yawDelta, this.yawLimit);
    this.pitch = range(this.pitch + pitchDelta, this.pitchLimit);
    this.screenRight.set(1, 0, 0).applyQuaternion(this.camera.quaternion);
    this.yawRotation.setFromAxisAngle(this.vertical, this.yaw);
    this.pitchRotation.setFromAxisAngle(this.screenRight, this.pitch);
    this.subject.quaternion.multiplyQuaternions(this.pitchRotation, this.yawRotation);
    this.update(Math.cos(this.pitch) > .996);
  }

  reset() {
    if (!this.subject) return;
    this.yaw = 0;
    this.pitch = 0;
    this.spin(Number.isFinite(this.yawLimit) ? 0 : .05);
  }
}
