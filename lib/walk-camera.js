import { Vector3 } from 'three';

const KEYS = {
  KeyW: 'forward', ArrowUp: 'forward', KeyS: 'back', ArrowDown: 'back',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
};
const RADIUS = .17;
const SNAP = .0008;
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const inside = ({left, right, near, far}, x, z, margin = 0) =>
  x >= left - margin && x <= right + margin && z >= near - margin && z <= far + margin;
const inLane = ({near, far}, z) => z >= near + RADIUS && z <= far - RADIUS;

function footprint(object) {
  const {x, y, z} = object.getWorldPosition(new Vector3());
  const half = object.getWorldScale(new Vector3());
  return {left:x-half.x,right:x+half.x,near:z-half.z,far:z+half.z,y};
}

export class WalkCamera {
  constructor(canvas, pad, floors, camera, invalidate, pick, floorChanged) {
    Object.assign(this, {canvas, pad, floors, camera, invalidate, pick, floorChanged});
    this.keys = new Set();
    this.pointers = new Map();
    canvas.addEventListener('keydown', event => {
      if (!this.active || !KEYS[event.code] || event.ctrlKey || event.metaKey || event.altKey) return;
      this.keys.add(event.code);
      event.preventDefault();
    });
    window.addEventListener('keyup', event => this.keys.delete(event.code));
    window.addEventListener('blur', () => this.stop());
    canvas.addEventListener('blur', () => this.keys.clear());
    canvas.addEventListener('pointerdown', event => {
      if (!this.active || this.drag || event.button !== 0) return;
      canvas.focus({preventScroll:true});
      canvas.setPointerCapture(event.pointerId);
      this.drag = {id:event.pointerId,x:event.clientX,y:event.clientY,travel:0};
    });
    canvas.addEventListener('pointermove', event => {
      if (this.drag?.id !== event.pointerId) return;
      const dx = event.clientX - this.drag.x;
      const dy = event.clientY - this.drag.y;
      this.drag.travel += Math.hypot(dx,dy);
      this.drag.x = event.clientX;
      this.drag.y = event.clientY;
      if (this.drag.travel <= 6) return;
      this.yaw -= dx*.004;
      this.pitch = clamp(this.pitch-dy*.004,-1.32,1.32);
      this.orient();
    });
    for (const kind of ['pointerup','pointercancel','lostpointercapture']) {
      canvas.addEventListener(kind, event => {
        if (this.drag?.id !== event.pointerId) return;
        const distance = this.drag.travel + Math.hypot(event.clientX-this.drag.x,event.clientY-this.drag.y);
        this.drag = null;
        if (kind === 'pointerup' && distance <= 6) this.pick(event);
      });
    }
    for (const button of pad.querySelectorAll('button[data-walk]')) {
      button.addEventListener('pointerdown', event => {
        if (!this.active || event.button !== 0) return;
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        this.pointers.set(event.pointerId,button.dataset.walk);
        this.step([button.dataset.walk],.075);
      });
      for (const kind of ['pointerup','pointercancel','lostpointercapture']) {
        button.addEventListener(kind,event => this.pointers.delete(event.pointerId));
      }
      button.addEventListener('click', event => {
        if (this.active && event.detail === 0) this.step([button.dataset.walk],.12);
      });
    }
    for (const button of floors.querySelectorAll('[data-floor]')) {
      button.addEventListener('click', () => {
        if (this.active) this.setFloor(Number(button.dataset.floor),true);
      });
    }
  }

  mount(model) {
    this.wallsByFloor = [[],[]];
    this.slidingDoors = new Map();
    this.starts = [];
    this.storeys = [];
    this.stairs = null;
    const stairs = {};
    model.updateMatrixWorld(true);
    model.traverse(object => {
      const name = object.userData.name?.split('.')[0];
      if (name?.startsWith('WalkDoorUpper__')) {
        const wall=footprint(object);
        const key=name.slice('WalkDoorUpper__'.length);
        this.wallsByFloor[1].push(wall);
        this.slidingDoors.set(key,{wall,left:wall.left,right:wall.right});
      }
      switch (name) {
        case 'WalkStart': this.starts[0] = object.getWorldPosition(new Vector3()); break;
        case 'WalkStartUpper': this.starts[1] = object.getWorldPosition(new Vector3()); break;
        case 'WalkCurtain':
        case 'WalkWall': this.wallsByFloor[0].push(footprint(object)); break;
        case 'WalkCurtainUpper':
        case 'WalkWallUpper': this.wallsByFloor[1].push(footprint(object)); break;
        case 'WalkBoundsGround': this.storeys[0] = footprint(object); break;
        case 'WalkBoundsUpper': this.storeys[1] = footprint(object); break;
        case 'WalkStairLower': stairs.lower = footprint(object); break;
        case 'WalkStairLanding': stairs.landing = footprint(object); break;
        case 'WalkStairUpper': stairs.upper = footprint(object); break;
      }
    });
    if (!this.starts[0] || !this.wallsByFloor[0].length) throw new Error('В модели отсутствуют границы для прогулки.');
    if (!this.storeys[0]) {
      const {x,z} = model.getWorldPosition(new Vector3());
      this.storeys[0] = {left:x-3.78,right:x+3.73,near:z-2.43,far:z+2.46};
    }
    if (this.starts[1] && this.storeys[1] && stairs.lower && stairs.landing && stairs.upper) {
      this.stairs = {...stairs,shaft:{left:stairs.lower.left,right:stairs.landing.right,
        near:stairs.landing.near,far:stairs.landing.far}};
    }
    this.active = true;
    this.pad.hidden = false;
    this.floors.hidden = !this.stairs;
    this.canvas.tabIndex = 0;
    this.camera.fov = 63;
    this.camera.updateProjectionMatrix();
    this.setFloor(0);
  }

  stop() {
    this.keys.clear();
    this.pointers.clear();
    this.drag = null;
  }

  unmount() {
    if (!this.active) return;
    this.active = false;
    this.stop();
    this.pad.hidden = true;
    this.floors.hidden = true;
    this.canvas.removeAttribute('tabindex');
    this.camera.fov = 34;
    this.camera.updateProjectionMatrix();
  }

  announceFloor(level) {
    this.level = level;
    const {left,right,near,far} = this.storeys[level];
    this.bounds = [left,right,near,far];
    this.walls = this.wallsByFloor[level];
    for (const button of this.floors.querySelectorAll('[data-floor]')) {
      button.setAttribute('aria-pressed',String(Number(button.dataset.floor) === level));
    }
    this.floorChanged(level);
  }

  setFloor(level, focus = false) {
    if (!this.starts[level] || (level === 1 && !this.stairs)) return;
    this.stop();
    this.surface = level === 0 ? 'ground' : 'second';
    this.announceFloor(level);
    this.start = this.starts[level];
    this.camera.position.copy(this.start);
    this.yaw = level === 0 ? -.14 : .02;
    this.pitch = -.055;
    this.orient();
    if (focus) this.canvas.focus({preventScroll:true});
  }

  reset() {
    this.setFloor(this.level);
  }

  visit(level, x, z, targetX, targetZ, pitch = -.055) {
    if (!this.starts[level] || !this.floorSurface(level,x,z)) return false;
    this.setFloor(level,true);
    this.camera.position.x=x;
    this.camera.position.z=z;
    this.yaw=Math.atan2(x-targetX,z-targetZ);
    this.pitch=pitch;
    this.orient();
    return true;
  }

  slideDoor(key,offset) {
    const door=this.slidingDoors.get(key);
    if (!door) return false;
    const {wall}=door;
    const left=door.left+offset;
    const right=door.right+offset;
    const sweep={...wall,left:Math.min(wall.left,left),right:Math.max(wall.right,right)};
    const {x,z}=this.camera.position;
    if (this.level===1 && inside(sweep,x,z,RADIUS)) return false;
    Object.assign(wall,{left,right});
    return true;
  }

  orient() {
    this.camera.rotation.set(this.pitch,this.yaw,0,'YXZ');
    this.invalidate();
  }

  floorSurface(level,x,z) {
    const floor = this.storeys[level];
    if (!inside(floor,x,z,-RADIUS) || this.wallsByFloor[level].some(wall => inside(wall,x,z,RADIUS))) return null;
    const stairs = this.stairs;
    if (stairs && inside(stairs.shaft,x,z,RADIUS)) {
      const lane = level === 0 ? stairs.lower : stairs.upper;
      if (x > lane.left + SNAP || !inLane(lane,z)) return null;
    }
    return level === 0 ? 'ground' : 'second';
  }

  nextSurface(x,z) {
    const {surface,stairs} = this;
    if (!stairs) return this.floorSurface(0,x,z);
    const {lower,landing,upper} = stairs;
    const entersFlight = lane => x >= lane.left - SNAP && x <= lane.right + SNAP && inLane(lane,z);
    if (surface === 'ground' || surface === 'second') {
      const lane = surface === 'ground' ? lower : upper;
      if (this.camera.position.x <= lane.left + SNAP && entersFlight(lane)) {
        return surface === 'ground' ? 'lower' : 'upper';
      }
      return this.floorSurface(surface === 'ground' ? 0 : 1,x,z);
    }
    if (surface === 'landing') {
      if (x < landing.left && entersFlight(lower)) return 'lower';
      if (x < landing.left && entersFlight(upper)) return 'upper';
      return x >= landing.left - SNAP && x <= landing.right - RADIUS && inLane(landing,z) ? 'landing' : null;
    }
    const lane = surface === 'lower' ? lower : upper;
    if (x < lane.left - SNAP) return this.floorSurface(surface === 'lower' ? 0 : 1,x,z);
    if (x > lane.right && x <= landing.right-RADIUS && inLane(landing,z)) return 'landing';
    return entersFlight(lane) ? surface : null;
  }

  canStand(x,z) {
    return Boolean(this.nextSurface(x,z));
  }

  move(x,z) {
    const surface = this.nextSurface(x,z);
    if (!surface) return;
    this.surface = surface;
    const p = this.camera.position;
    p.x = x;
    p.z = z;
    if (surface === 'ground' || surface === 'second') {
      const level = Number(surface === 'second');
      p.y = this.starts[level].y;
      if (level !== this.level) this.announceFloor(level);
    } else if (surface === 'landing') {
      p.y = this.stairs.landing.y;
    } else {
      const lane = this.stairs[surface];
      const progress = clamp((x-lane.left)/(lane.right-lane.left),0,1);
      p.y = lane.y + (this.stairs.landing.y-lane.y)*progress;
    }
  }

  step(directions,elapsed) {
    const set = new Set(directions);
    const forward = Number(set.has('forward')) - Number(set.has('back'));
    const strafe = Number(set.has('right')) - Number(set.has('left'));
    const length = Math.hypot(forward,strafe);
    if (!length || !elapsed) return;
    const distance = Math.min(elapsed,.12) * 2.32 / length;
    const dx = (strafe*Math.cos(this.yaw)-forward*Math.sin(this.yaw))*distance;
    const dz = (-forward*Math.cos(this.yaw)-strafe*Math.sin(this.yaw))*distance;
    const p = this.camera.position;
    this.move(p.x+dx,p.z);
    this.move(p.x,p.z+dz);
    this.invalidate();
  }

  update(elapsed) {
    if (this.keys.size || this.pointers.size) {
      this.step([...Array.from(this.keys,key => KEYS[key]),...this.pointers.values()],elapsed);
    }
  }
}
