import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Turntable } from './turntable.js';
import { configureMesh } from './scene-quality.js';

const finalOnly = [0, 0, 0, 0, 0, 1];
const groups = {
  Foundation: [0, 0, 1, 1, 1, 1],
  Rebar:      [0, 0, 1, 0, 0, 0],
  Structure:  [0, 0, 0, 1, 1, 1],
  Roofing:    [0, 0, 0, 1, 0, 0],
  Envelope:   [0, 0, 0, 0, 1, 1],
  Interior:   finalOnly,
  Lighting:   finalOnly,
  Planting:   finalOnly,
  Work:       [0, 0, 0, 1, .32, 0],
  Scaffold:   [0, 0, 0, 0, 1, 0],
};
const volumes = [.105, .062, .115, 0, 0, 0];
const contours = [.81, .95, .53, 0, 0, 0];
const divisions = [.27, .57, .29, 0, 0, 0];
const copper = new THREE.Color(0xf6ac70);
const chalk = new THREE.Color(0xdce6ec);
const url = '/construction/house-stages.glb?v=9';
const yawLimit = THREE.MathUtils.degToRad(55);
const pitchLimit = THREE.MathUtils.degToRad(12);

function stageMesh(group, renderer) {
  const materials = new Map();
  const lamps = [];
  const shadowCasters = [];
  function bind(source) {
    let entry = materials.get(source);
    if (!entry) {
      const material = source.clone();
      if (material.name === 'Warm glazing') {
        material.color.set(0x998474);
        material.roughness = .095;
        material.metalness = .38;
        material.opacity = .34;
        material.envMapIntensity = .92;
      }
      entry = {material, opacity: material.opacity, transparent: material.transparent};
      materials.set(source, entry);
    }
    return entry.material;
  }
  group.traverse(object => {
    if (object.isLight) lamps.push({light: object, intensity: object.intensity});
    if (object.isMesh) {
      object.material = Array.isArray(object.material) ? object.material.map(bind) : bind(object.material);
      configureMesh(object, renderer);
      if (object.castShadow) shadowCasters.push(object);
    }
  });
  const restingHeight = group.position.y;
  let casts = true;
  let shadowLift = 0;
  return (weight, lift) => {
    group.position.y = restingHeight + lift;
    group.visible = weight > .009;
    const active = weight >= .5;
    const castChanged = casts !== active;
    const liftedShadow = active && shadowCasters.length > 0
      && (Math.abs(lift - shadowLift) > .09 || (lift === 0 && shadowLift !== 0));
    if (castChanged || liftedShadow) shadowLift = lift;
    if (castChanged) {
      casts = active;
      for (const mesh of shadowCasters) mesh.castShadow = active;
    }
    if (!group.visible) return castChanged;
    for (const {material, opacity, transparent} of materials.values()) {
      material.opacity = opacity * weight;
      const blends = transparent || weight < .999;
      if (material.transparent !== blends) {
        material.transparent = blends;
        material.needsUpdate = true;
      }
      material.depthWrite = !material.transparent;
    }
    for (const {light, intensity} of lamps) light.intensity = intensity * weight;
    return castChanged || liftedShadow;
  };
}

function study(group, filled) {
  const surface = new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 1,
    side: THREE.DoubleSide, visible: filled, toneMapped: false,
  });
  const ink = new THREE.LineBasicMaterial({transparent: true, depthWrite: false, toneMapped: false});
  group.traverse(object => {
    if (!object.isMesh) return;
    object.material = surface;
    const lines = new THREE.LineSegments(new THREE.EdgesGeometry(object.geometry, 27), ink);
    lines.renderOrder = 2;
    object.add(lines);
  });
  return (fill, stroke, foundation) => {
    group.visible = stroke > .009;
    surface.opacity = fill;
    surface.color.copy(copper).lerp(chalk, foundation).multiplyScalar(.62);
    ink.opacity = stroke;
    ink.color.copy(copper).lerp(chalk, foundation);
  };
}

export async function makeConstructionView(host, onLost) {
  const renderer = new THREE.WebGLRenderer({alpha: true, antialias: true, powerPreference: 'high-performance'});
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.07;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  let observer;
  let renderFrame = 0;
  let stopped = false;
  let environment;
  let outdoor;
  const windows = new Set();
  let lifecycle;

  function dispose() {
    stopped = true;
    lifecycle?.unmount();
    observer?.disconnect();
    cancelAnimationFrame(renderFrame);
    environment?.dispose();
    outdoor?.dispose();
    renderer.dispose();
    canvas.remove();
  }
  canvas.addEventListener('webglcontextlost', () => { dispose(); onLost(); }, {once: true});

  try {
    const {scene: model} = await new GLTFLoader().loadAsync(url);
    if (stopped) throw new Error('WebGL context lost');
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-6, 6, 4, -4, .1, 100);
    camera.position.set(-11.3, 3.45, 20.5);
    camera.lookAt(0, -.075, 0);

    const studio = new RoomEnvironment();
    const generator = new THREE.PMREMGenerator(renderer);
    environment = generator.fromScene(studio, .04);
    scene.environment = environment.texture;
    scene.environmentIntensity = .61;
    studio.dispose();
    generator.dispose();

    const key = new THREE.DirectionalLight(0xffd9b2, 2.19);
    key.position.set(-6, 10, 7);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, {left:-9, right:9, top:9, bottom:-9, near: .5, far: 33});
    key.shadow.bias = -.00025;
    key.shadow.normalBias = .022;
    scene.add(key, key.target);
    const bounce = new THREE.DirectionalLight(0xb9c9e6, .88);
    bounce.position.set(1, 6, -8);
    scene.add(bounce, new THREE.HemisphereLight(0xffead5, 0x594232, .59));

    const subject = new THREE.Group();
    const bounds = new THREE.Box3().setFromObject(model, true);
    const size = bounds.getSize(new THREE.Vector3());
    model.position.sub(bounds.getCenter(new THREE.Vector3()));
    subject.add(model);
    scene.add(subject);
    for (const [x,y,z,energy] of [[-2.65,2.08,1.58,5.6],[-2.65,4.78,1.58,6.1],
      [-1.40,1.69,2.83,1.7],[1.00,1.69,2.83,1.7],[.67,.33,3.10,1.35]]) {
      const lamp = new THREE.PointLight(0xffb56e, energy, 3.0, 2);
      lamp.position.set(x,y,z);
      model.getObjectByName('Lighting').add(lamp);
    }
    const lifts = {Rebar:.16, Structure:.22, Roofing:.38, Envelope:.24, Interior:.10, Planting:.09, Scaffold:.22};
    const parts = Object.entries(groups).map(([name, weights]) => [stageMesh(model.getObjectByName(name), renderer), weights, lifts[name] ?? 0]);
    const outline = study(model.getObjectByName('Outline'), true);
    const details = study(model.getObjectByName('Drawing'), false);

    let updateShadows = false;
    function invalidate(shadows = false) {
      updateShadows ||= shadows;
      if (!renderFrame && !stopped) {
        renderFrame = requestAnimationFrame(() => {
          renderFrame = 0;
          renderer.shadowMap.needsUpdate = updateShadows;
          updateShadows = false;
          renderer.render(scene, camera);
        });
      }
    }

    model.getObjectByName('Envelope').traverse(object => {
      if (!object.isMesh) return;
      for (const material of [object.material].flat()) {
        if (material.name === 'Warm glazing') windows.add(material);
      }
    });
    let furnished = false;
    function updateWindowReflections() {
      for (const glass of windows) {
        const reflection = furnished && outdoor ? outdoor.texture : null;
        if (glass.envMap === reflection) continue;
        glass.envMap = reflection;
        glass.needsUpdate = true;
      }
    }

    (async () => {
      try {
        const sky = await new HDRLoader().loadAsync('/environment/sunset-forest.hdr');
        if (!stopped) {
          const filter = new THREE.PMREMGenerator(renderer);
          outdoor = filter.fromEquirectangular(sky);
          filter.dispose();
          updateWindowReflections();
          invalidate();
        }
        sky.dispose();
      } catch {
        // The studio environment still supplies reflections when the outdoor map is unavailable.
      }
    })();

    const corners = [];
    for (const x of [-1,1]) for (const y of [-1,1]) for (const z of [-1,1]) {
      corners.push(new THREE.Vector3(x * size.x / 2, y * size.y / 2, z * size.z / 2));
    }
    const cameraAxes = camera.quaternion.clone().invert();
    const screenRight = new THREE.Vector3(1,0,0).applyQuaternion(camera.quaternion);
    const vertical = new THREE.Vector3(0,1,0);
    const yaw = new THREE.Quaternion(), pitch = new THREE.Quaternion();
    const point = new THREE.Vector3();
    let halfW = 0, halfH = 0;
    for (let i=0;i<=12;i++) {
      yaw.setFromAxisAngle(vertical, yawLimit * (i / 6 - 1));
      for (const tilt of [-pitchLimit, 0, pitchLimit]) {
        pitch.setFromAxisAngle(screenRight, tilt);
        for (const corner of corners) {
          point.copy(corner).applyQuaternion(yaw).applyQuaternion(pitch).applyQuaternion(cameraAxes);
          halfW = Math.max(halfW, Math.abs(point.x));
          halfH = Math.max(halfH, Math.abs(point.y));
        }
      }
    }
    lifecycle = new Turntable(canvas, camera, () => invalidate(true), {
      rotateOnWheel: false, horizontalTouch: true, yawLimit, pitchLimit,
    });
    lifecycle.mount(subject);
    host.append(canvas);
    function resize() {
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      const aspect = width / height;
      const span = Math.max(halfW / aspect, halfH) * 1.002;
      camera.left = -span * aspect;
      camera.right = span * aspect;
      camera.top = span;
      camera.bottom = -span;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      invalidate(true);
    }
    observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    let lastStart, lastEnd, lastBlend;
    return {
      draw(start, end, phase) {
        const blend = phase * phase * (3 - 2 * phase);
        if (start === lastStart && end === lastEnd && blend === lastBlend) return;
        lastStart = start;
        lastEnd = end;
        lastBlend = blend;
        const get = weights => THREE.MathUtils.lerp(weights[start], weights[end], blend);
        let shadowsChanged = false;
        for (const [applyWeight, weights, lift] of parts) {
          const weight = get(weights);
          const entering = weights[end] > weights[start] && phase > 0 && phase < 1;
          const movement = entering ? lift * (1 - blend) ** 2 : 0;
          shadowsChanged = applyWeight(weight, movement) || shadowsChanged;
        }
        const showGardenReflection = get(finalOnly) >= .5;
        if (showGardenReflection !== furnished) {
          furnished = showGardenReflection;
          updateWindowReflections();
        }
        const foundation = get([0,.1,1,1,1,1]);
        outline(get(volumes), get(contours), foundation);
        details(0, get(divisions), foundation);
        invalidate(shadowsChanged);
      },
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
