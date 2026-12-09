import gsap from './vendor/gsap/index.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { configureMesh, versionedModel } from './scene-quality.js';

const angles = {modern: [.52, .17], chalet: [-.47, .15], minimal: [.45, .17]};
const turn = Math.PI / 9;
const aspect = 3 / 2;

export function makeCatalogScene() {
  const renderer = new THREE.WebGLRenderer({alpha: true, antialias: true});
  renderer.setClearColor(0, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1 / aspect, -1 / aspect, .1, 75);
  const studio = new RoomEnvironment();
  const generator = new THREE.PMREMGenerator(renderer);
  scene.environment = generator.fromScene(studio, .05).texture;
  scene.environmentIntensity = .40;
  studio.dispose();
  generator.dispose();

  const light = new THREE.DirectionalLight(0xffd0a6, 1.32);
  light.position.set(-6, 4.5, 6);
  light.target.position.set(0, 1.5, 0);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  Object.assign(light.shadow.camera, {left: -7.5, right: 7.5, top: 8, bottom: -8, near: .5, far: 32});
  light.shadow.camera.updateProjectionMatrix();
  light.shadow.normalBias = .025;
  light.shadow.bias = -.00012;
  scene.add(light, light.target);
  const rim = new THREE.DirectionalLight(0xc0d3ec, .72);
  rim.position.set(6, 5, -8);
  scene.add(rim);

  const loader = new GLTFLoader();
  const models = new Map();
  let active;
  const projected = new THREE.Vector3();
  const target = new THREE.Vector3();
  const view = new THREE.Vector3();
  function pointCamera(angle, height) {
    camera.position.copy(target).addScaledVector(
      view.set(Math.sin(angle) * Math.cos(height), Math.sin(height), Math.cos(angle) * Math.cos(height)), 20,
    );
    camera.lookAt(target);
    camera.updateMatrixWorld();
  }
  function frame(subject) {
    const {model, azimuth, elevation} = subject;
    const min = new THREE.Vector3(Infinity, Infinity, Infinity);
    const max = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
    target.set(0, 0, 0);
    pointCamera(azimuth, elevation);
    model.updateMatrixWorld(true);
    model.traverse(object => {
      if (object.isPointLight) {
        object.color.lerp(new THREE.Color(0xffa05b), .44);
        object.intensity *= .84;
      }
      if (!object.isMesh) return;
      configureMesh(object, renderer);
      object.geometry.computeBoundingBox();
      const bounds = object.geometry.boundingBox;
      for (const x of [bounds.min.x, bounds.max.x]) {
        for (const y of [bounds.min.y, bounds.max.y]) {
          for (const z of [bounds.min.z, bounds.max.z]) {
            projected.set(x, y, z).applyMatrix4(object.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
            min.min(projected);
            max.max(projected);
          }
        }
      }
    });
    const halfWidth = Math.max(max.x - min.x, (max.y - min.y) * aspect) * .565;
    const center = min.clone().add(max).multiplyScalar(.5).applyMatrix4(camera.matrixWorld);
    return {halfWidth, center};
  }

  return {
    canvas,
    load(slug) {
      if (!models.has(slug)) {
        const request = loader.loadAsync(versionedModel(`catalog-${slug}-house.glb`)).then(({scene: model}) => {
          const [azimuth, elevation] = angles[slug];
          const subject = {model, azimuth, elevation};
          return {...subject, ...frame(subject)};
        }).catch(error => {
          models.delete(slug);
          throw error;
        });
        models.set(slug, request);
      }
      return models.get(slug);
    },
    resize(width) {
      const px = Math.max(1, Math.round(width));
      renderer.setSize(px, Math.round(px / aspect), false);
    },
    draw(subject, fraction) {
      if (subject !== active) {
        if (active) scene.remove(active.model);
        active = subject;
        scene.add(subject.model);
        renderer.shadowMap.needsUpdate = true;
      }
      const {azimuth, elevation, center, halfWidth} = subject;
      camera.left = -halfWidth;
      camera.right = halfWidth;
      camera.top = halfWidth / aspect;
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
      target.copy(center);
      pointCamera(azimuth - Math.sign(azimuth) * turn * fraction, elevation);
      renderer.render(scene, camera);
    },
  };
}

export function setupCatalogPreview(root, reducedMotion) {
  const tiles = [...root.querySelectorAll('[data-project]')];
  const previews = tiles.map(tile => ({
    tile, host: tile.querySelector('.catalog-visual'), project: tile.dataset.project,
  }));
  let view;
  let active;
  let intended = previews.find(({tile}) => tile.matches(':hover') && matchMedia('(hover: hover)').matches);
  let tween;
  let loading = false;
  let visible = false;
  let unavailable = false;
  const state = {turn: 0};

  function renderer() {
    if (unavailable) return null;
    if (view) return view;
    try {
      view = makeCatalogScene();
      view.canvas.classList.add('catalog-live');
      view.canvas.addEventListener('webglcontextlost', () => {
        unavailable = true;
        tween?.kill();
        view.canvas.remove();
      }, {once: true});
    } catch (error) {
      unavailable = true;
      for (const {host} of previews) host.querySelector('.model-status').textContent = 'Для просмотра нужен WebGL.';
      console.warn('Предпросмотр модели каталога недоступен.', error);
    }
    return view;
  }

  // Keep the resting frame rendered from the model with the same camera as the hover view.
  function showRest(preview) {
    view.resize(preview.host.clientWidth * 1.15);
    view.draw(preview.subject, 0);
    if (preview.rest) return;
    const rest = document.createElement('canvas');
    rest.className = 'catalog-rest';
    rest.width = view.canvas.width;
    rest.height = view.canvas.height;
    rest.getContext('2d').drawImage(view.canvas, 0, 0);
    preview.host.append(rest);
    preview.host.querySelector('.model-status').hidden = true;
    preview.rest = rest;
  }

  function showLive(preview) {
    showRest(preview);
    preview.host.append(view.canvas);
    active = preview;
    state.turn = 0;
    animate(1);
  }

  function animate(to) {
    tween?.kill();
    const distance = Math.abs(to - state.turn);
    tween = gsap.to(state, {
      turn: to, duration: Math.max(.19, distance * (to === 0 ? .62 : .49)),
      ease: to === 0 ? 'power2.inOut' : 'power2.out',
      onUpdate: () => view.draw(active.subject, state.turn),
      onComplete: () => {
        if (to !== 0) return;
        view.canvas.remove();
        active = undefined;
        if (intended?.subject && visible && !reducedMotion.matches) showLive(intended);
        else fillPreviews();
      },
    });
  }

  async function fillPreviews() {
    if (!visible || loading || active || !renderer()) return;
    loading = true;
    try {
      for (const preview of previews) {
        if (!visible || active || unavailable) break;
        try {
          preview.subject ??= await view.load(preview.project);
          if (!visible || active || unavailable) break;
          if (!preview.rest) showRest(preview);
          if (intended === preview && !reducedMotion.matches) showLive(preview);
        } catch (error) {
          preview.host.querySelector('.model-status').textContent = 'Предпросмотр недоступен.';
          console.warn(error);
        }
      }
    } finally {
      loading = false;
    }
  }

  async function enter(preview) {
    if (reducedMotion.matches || !renderer()) return;
    intended = preview;
    if (active === preview) {
      animate(1);
      return;
    }
    try {
      preview.subject ??= await view.load(preview.project);
      if (intended === preview && !active && visible && !reducedMotion.matches) showLive(preview);
    } catch (error) {
      console.warn('Предпросмотр модели каталога недоступен.', error);
    }
  }

  for (const preview of previews) {
    preview.tile.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') enter(preview);
    });
    preview.tile.addEventListener('pointerleave', () => {
      if (intended === preview) intended = undefined;
      if (active === preview) animate(0);
    });
  }
  reducedMotion.addEventListener('change', () => {
    if (!reducedMotion.matches || !active) return;
    tween?.kill();
    view.canvas.remove();
    active = intended = undefined;
    fillPreviews();
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) fillPreviews();
    else if (active) {
      tween?.kill();
      view.canvas.remove();
      active = intended = undefined;
    }
  }, {rootMargin: '145px'}).observe(root);
  new ResizeObserver(() => {
    if (!active) return;
    view.resize(active.host.clientWidth * 1.15);
    view.draw(active.subject, state.turn);
  }).observe(root);
}
