import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Turntable } from './turntable.js';
import { configureMesh, versionedModel } from './scene-quality.js';

export function makeHeroRenderer(onLoss) {
  const renderer = new THREE.WebGLRenderer({alpha: true, antialias: true});
  renderer.setClearColor(0, 0);
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pivot = new THREE.Group();
  scene.add(pivot);

  const environment = new RoomEnvironment();
  const generator = new THREE.PMREMGenerator(renderer);
  const studio = generator.fromScene(environment, .045);
  scene.environment = studio.texture;
  scene.environmentIntensity = .48;
  generator.dispose();
  environment.dispose();

  const key = new THREE.DirectionalLight(0xffd2a4, 2.07);
  key.position.set(-5, 6, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, {left: -5, right: 5, top: 5, bottom: -5, near: .1, far: 24});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = .026;
  key.shadow.bias = -.00012;
  const fill = new THREE.DirectionalLight(0xc5d7ee, .76);
  fill.position.set(6, 4, -5);
  scene.add(key, fill);

  const models = new Map();
  const loader = new GLTFLoader();
  const views = [];
  let available = true;

  function load(draft) {
    if (!models.has(draft.file)) {
      const job = loader.loadAsync(versionedModel(draft.file)).then(({scene: model}) => {
        model.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(model, true);
        model.position.sub(bounds.getCenter(new THREE.Vector3()));
        model.updateMatrixWorld(true);
        const samples = [];
        model.traverse(object => {
          if (!object.isMesh) return;
          configureMesh(object, renderer);
          object.geometry.computeBoundingBox();
          const {min, max} = object.geometry.boundingBox;
          if (!Number.isFinite(min.x) || !Number.isFinite(max.x)) return;
          for (const x of [min.x, max.x]) {
            for (const y of [min.y, max.y]) {
              for (const z of [min.z, max.z]) {
                samples.push(new THREE.Vector3(x, y, z).applyMatrix4(object.matrixWorld));
              }
            }
          }
        });
        return {model, samples, draft};
      }).catch(error => {
        models.delete(draft.file);
        throw error;
      });
      models.set(draft.file, job);
    }
    return models.get(draft.file);
  }

  // Share the WebGL renderer and model cache among all hero views. The small
  // canvases update on demand and keep their last frame as the user scrolls.
  function createView(host, {thumbnail = false, onDraw} = {}) {
    const canvas = document.createElement('canvas');
    const output = canvas.getContext('2d');
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .05, 100);
    const rightOnScreen = new THREE.Vector3();
    const upOnScreen = new THREE.Vector3();
    const transformed = new THREE.Vector3();
    const direction = new THREE.Vector3();
    const spin = new THREE.Quaternion();
    const tilt = new THREE.Quaternion();
    const rotation = new THREE.Quaternion();
    const vertical = new THREE.Vector3(0, 1, 0);
    const limit = Math.PI / 4;
    const pose = new THREE.Group();
    let selected;
    let frame = 0;
    let framedPitch;
    let aspect = 1;
    let firstDraw = true;

    canvas.setAttribute('role', 'img');
    const turntable = new Turntable(canvas, camera, queueDraw, {
      rotateOnWheel: false, horizontalTouch: true, yawLimit: limit, pitchLimit: limit,
    });

    function fit() {
      const {samples, draft} = selected;
      const {azimuth, height} = draft;
      direction.set(Math.sin(azimuth) * Math.cos(height), Math.sin(height), Math.cos(azimuth) * Math.cos(height));
      camera.position.copy(direction).multiplyScalar(15);
      camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld();
      rightOnScreen.setFromMatrixColumn(camera.matrixWorld, 0);
      upOnScreen.setFromMatrixColumn(camera.matrixWorld, 1);
      let halfWidth = 0;
      let halfHeight = 0;
      framedPitch = turntable.pitch;
      for (const pitch of new Set([0, framedPitch])) {
        tilt.setFromAxisAngle(rightOnScreen, pitch);
        for (let step = -6; step <= 6; step++) {
          spin.setFromAxisAngle(vertical, limit * step / 6);
          rotation.multiplyQuaternions(tilt, spin);
          for (const point of samples) {
            transformed.copy(point).applyQuaternion(rotation);
            halfWidth = Math.max(halfWidth, Math.abs(transformed.dot(rightOnScreen)));
            halfHeight = Math.max(halfHeight, Math.abs(transformed.dot(upOnScreen)));
          }
        }
      }
      const span = Math.max(halfHeight, halfWidth / aspect) * (thumbnail ? 1.015 : 1.045);
      camera.top = span;
      camera.bottom = -span;
      camera.left = -span * aspect;
      camera.right = span * aspect;
      camera.updateProjectionMatrix();
    }

    function queueDraw() {
      if (frame || !selected || !available) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (!host.clientWidth || !host.clientHeight) return;
        if (turntable.pitch !== framedPitch) fit();
        pivot.clear();
        pivot.add(selected.model);
        pivot.quaternion.copy(pose.quaternion);
        pivot.updateMatrixWorld(true);
        const {width, height} = canvas;
        if (renderer.domElement.width !== width || renderer.domElement.height !== height) {
          renderer.setSize(width, height, false);
        }
        renderer.shadowMap.needsUpdate = true;
        renderer.render(scene, camera);
        output.clearRect(0, 0, width, height);
        output.drawImage(renderer.domElement, 0, 0);
        if (firstDraw) {
          firstDraw = false;
          onDraw?.(canvas);
        }
      });
    }

    const observer = new ResizeObserver(() => {
      const {clientWidth: width, clientHeight: height} = host;
      if (!width || !height || !available) return;
      const ratio = Math.min(devicePixelRatio || 1, thumbnail ? 1.25 : 1.5);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      aspect = width / height;
      if (selected) fit();
      queueDraw();
    });
    host.append(canvas);
    observer.observe(host);
    views.push(() => {
      cancelAnimationFrame(frame);
      turntable.unmount();
      observer.disconnect();
      canvas.remove();
    });

    return {
      canvas,
      show(model) {
        if (!available) return false;
        turntable.unmount();
        selected = model;
        turntable.mount(pose);
        fit();
        canvas.setAttribute('aria-label', `${model.draft.title}. Вращение до 45 градусов в каждую сторону. Используйте стрелки, Home возвращает исходный ракурс.`);
        queueDraw();
        return true;
      },
    };
  }

  renderer.domElement.addEventListener('webglcontextlost', () => {
    available = false;
    views.forEach(dispose => dispose());
    renderer.dispose();
    studio.dispose();
    onLoss();
  }, {once: true});

  return {prepare: load, createView};
}
