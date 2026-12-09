import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Turntable } from './turntable.js';
import { WalkCamera } from './walk-camera.js';
import { ProductCard, productTarget } from './products.js';

import { drafts, catalogViewpoints } from './catalog.js';
import { configureMesh, layerMaterials, versionedModel } from './scene-quality.js';

const host = document.querySelector('#canvas-host');
const stage = document.querySelector('#stage');
const status = document.querySelector('#status');
const rotate = document.querySelector('#rotate');
const reset = document.querySelector('#reset');
const instructions = document.querySelector('#instructions');
const defaultInstructions = instructions.textContent;
const catalogHelp=document.querySelector('#catalog-help');
const catalogSights=document.querySelector('#catalog-sights');
const catalogSpots=document.querySelector('#catalog-viewpoints');
const catalogExit=document.querySelector('#catalog-exit');
const catalogCard=document.querySelector('#product-card');
let walkCamera;
let productCard;
let openProduct;
let turntable;
let platform;
let lastFrame = 0;
let frameLoop;

let renderer;
let camera;
let controls;
let scene;
let groundShadow;
let key;
let fill;
let rim;
let rightWindow;
let outdoorView;
let visibleModel;
let modelRadius = 1;
let selected = 0;
let revision = 0;
let needsRender = true;
const loader = new GLTFLoader();
const cache = new Map();
const productRay = new THREE.Raycaster();
const pointer = new THREE.Vector2();

function addLight(color, intensity, position) {
  const light = new THREE.DirectionalLight(color, intensity);
  light.position.set(...position);
  scene.add(light);
  return light;
}

function makeGroundShadow() {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 128;
  const context = tile.getContext('2d');
  const gradient = context.createRadialGradient(64, 64, 19, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(0,0,0,.58)');
  gradient.addColorStop(.59, 'rgba(0,0,0,.39)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(tile), transparent: true, depthWrite: false,
  }));
  plane.rotation.x = -Math.PI / 2;
  plane.visible = false;
  return plane;
}

function setup() {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = .98;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-label', '3D-модель');
  host.append(renderer.domElement);
  scene = new THREE.Scene();
  groundShadow = makeGroundShadow();
  scene.add(groundShadow);
  camera = new THREE.PerspectiveCamera(34, 1, 0.04, 90);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.minPolarAngle = 0.19;
  controls.maxPolarAngle = Math.PI * 0.51;
  controls.autoRotateSpeed = 1.25;
  const studio = new RoomEnvironment();
  const generator = new THREE.PMREMGenerator(renderer);
  const fallback = generator.fromScene(studio, .04);
  scene.environment = fallback.texture;
  scene.environmentIntensity = .48;
  studio.dispose();
  generator.dispose();
  new HDRLoader().load('/environment/sunset-forest.hdr', source => {
    const prefilter = new THREE.PMREMGenerator(renderer);
    scene.environment = prefilter.fromEquirectangular(source).texture;
    scene.environmentRotation.y = 1.81;
    source.mapping = THREE.EquirectangularReflectionMapping;
    outdoorView = source;
    if (walkCamera.active) scene.background = outdoorView;
    prefilter.dispose();
    fallback.dispose();
    needsRender = true;
  });
  key = addLight(0xffdeb7, 1.65, [-5, 7, 5]);
  key.castShadow = true;
  key.shadow.mapSize.set(1536, 1536);
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.1, far: 22 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = 0.035;
  fill = addLight(0xc0ddff, .94, [6, 4, -5]);
  rim = addLight(0xc7d8ff, .33, [6, 2, 6]);
  rightWindow = addLight(0xd7e3ff, 0, [7, 3.5, 2.4]);
  rightWindow.castShadow = true;
  rightWindow.shadow.mapSize.set(1024, 1024);
  Object.assign(rightWindow.shadow.camera, { left: -4.5, right: 4.5, top: 4, bottom: -4, far: 20 });
  rightWindow.shadow.camera.updateProjectionMatrix();
  rightWindow.shadow.normalBias = .022;
  turntable = new Turntable(renderer.domElement, camera, upright => {
    groundShadow.visible = upright;
    renderer.shadowMap.needsUpdate = true;
    needsRender = true;
  });
  productCard = new ProductCard(document.querySelector('#product-card'),renderer.domElement);
  walkCamera = new WalkCamera(renderer.domElement,document.querySelector('#walk-controls'),
    document.querySelector('#floor-controls'),camera,() => { needsRender = true; },pickProduct,() => productCard.hide());
  renderer.domElement.addEventListener('keydown',event => {
    if (event.key==='Enter' && walkCamera.active) {
      event.preventDefault();
      pickProduct();
    }
  });
  let hovered, hoverTimer, dismiss;
  const queueDismiss=()=>{
    clearTimeout(hoverTimer);
    hovered=undefined;
    clearTimeout(dismiss);
    dismiss=setTimeout(()=>productCard.hide(),620);
  };
  renderer.domElement.addEventListener('pointermove',event => {
    if (!walkCamera.active || event.pointerType!=='mouse' || event.buttons) return;
    const target=productAt(event);
    if (!target) { if (hovered) queueDismiss(); return; }
    if (target===hovered && !catalogCard.hidden) return;
    if (target===hovered && hoverTimer) return;
    hovered=target;
    clearTimeout(hoverTimer);
    clearTimeout(dismiss);
    hoverTimer=setTimeout(()=>{
      hoverTimer=undefined;
      if (walkCamera.active) showCatalogProduct(target,false);
    },120);
  });
  renderer.domElement.addEventListener('pointerleave',queueDismiss);
  catalogCard.addEventListener('pointerenter',()=>clearTimeout(dismiss));
  catalogCard.addEventListener('pointerleave',queueDismiss);
  new ResizeObserver(resize).observe(host);
  controls.addEventListener('change', () => { needsRender = true; });
  frameLoop = time => {
    const elapsed = Math.min((time - lastFrame) / 1000, .05);
    lastFrame = time;
    if (walkCamera.active) {
      walkCamera.update(elapsed);
    } else if (turntable.subject) {
      if (controls.autoRotate && !turntable.drag) turntable.spin(elapsed * .34);
    } else {
      controls.update();
    }
    if (needsRender) {
      renderer.render(scene, camera);
      needsRender = false;
    }
  };
}

function productAt(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.set(event ? (event.clientX-rect.left)*2/rect.width-1 : 0,
    event ? 1-(event.clientY-rect.top)*2/rect.height : 0);
  camera.updateMatrixWorld();
  productRay.setFromCamera(pointer,camera);
  const hit = productRay.intersectObject(visibleModel,true).find(({object}) => object.isMesh && object.visible &&
    layerMaterials(object).some(material => !material.transparent || material.opacity >= .6));
  return productTarget(hit?.object);
}

function pickProduct(event) {
  const target=productAt(event);
  if (target && (catalogCard.hidden || event?.pointerType !== 'touch' || target !== openProduct)) showCatalogProduct(target);
  else productCard.hide();
}

function showCatalogProduct(target,focus=true) {
  openProduct = target;
  productCard.select(target,{focus});
}

function resize() {
  const width = Math.max(host.clientWidth, 1);
  const height = Math.max(host.clientHeight, 1);
  const previous = camera.aspect;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
  needsRender = true;
  if (visibleModel && !walkCamera.active && Math.abs(previous - camera.aspect) > 0.1) frameModel();
}

function frameModel() {
  const { azimuth, height } = drafts[selected];
  const framing = [3.72, 3.43, 3.64, 3.72][selected] ?? 3.9;
  const distance = modelRadius * framing / Math.min(1, camera.aspect);
  camera.position.set(
    distance * Math.sin(azimuth) * Math.cos(height),
    distance * Math.sin(height),
    distance * Math.cos(azimuth) * Math.cos(height),
  );
  controls.target.set(0, .07, 0);
  controls.minDistance = modelRadius * (selected === 3 ? 2.55 : 1.40);
  controls.maxDistance = distance * 1.8;
  if (selected === 3) camera.lookAt(controls.target);
  else controls.update();
}

function lightScene(isGarden, interior) {
  scene.background = interior ? outdoorView ?? new THREE.Color(0x788681) : null;
  scene.backgroundBlurriness = .046;
  scene.backgroundIntensity = .69;
  scene.backgroundRotation.y = .79;
  renderer.toneMappingExposure = interior ? 1.02 : .98;
  rightWindow.visible = Boolean(interior);
  rightWindow.intensity = interior === 'minimal' ? .84 : .80;
  rim.intensity = interior ? .11 : .33;
  if (interior) {
    key.color.set(interior === 'chalet' ? 0xffe6c6 : 0xfff0de);
    key.position.set(-7, 3.1, -2.01);
    key.intensity = interior === 'chalet' ? 1.44 : 1.74;
    key.shadow.normalBias = .019;
    fill.intensity = .22;
    scene.environmentIntensity = interior === 'chalet' ? .61 : .65;
    stage.dataset.scene = 'studio';
    return;
  }
  key.color.set(isGarden ? 0xffd5a5 : 0xffddbc);
  key.shadow.normalBias = .035;
  key.position.set(isGarden ? -8 : -6, isGarden ? 5 : 6, 6);
  key.intensity = isGarden ? 1.26 : 1.36;
  fill.intensity = isGarden ? .66 : .77;
  scene.environmentIntensity = isGarden ? .60 : .55;
  stage.dataset.scene = isGarden ? 'garden' : 'studio';
}

function loadAsset(file) {
  if (!cache.has(file)) {
    cache.set(file, loader.loadAsync(versionedModel(file)).then(({scene: model}) => {
      if (file.endsWith('-interior.glb')) {
        model.traverse(object => {
          if (object.isPointLight && /upper|diffuse|bounce/i.test(object.name)) object.intensity *= .69;
        });
      }
      return model;
    }).catch(error => {
      cache.delete(file);
      throw error;
    }));
  }
  return cache.get(file);
}

async function selectModel(index) {
  selected = index;
  const turn = ++revision;
  const draft = drafts[index];
  const isInterior = draft.file.endsWith('-interior.glb');
  rotate.hidden = isInterior;
  controls.autoRotate = false;
  rotate.setAttribute('aria-pressed', 'false');
  instructions.textContent = index === 3 ? 'Перетащите для вращения в любую сторону · прокрутите для поворота' : defaultInstructions;
  instructions.hidden=isInterior;
  catalogHelp.hidden=catalogSights.hidden=catalogExit.hidden=!isInterior;
  catalogHelp.open=catalogSights.open=false;
  catalogSpots.replaceChildren();
  stage.toggleAttribute('data-tour',isInterior);
  reset.setAttribute('aria-label',isInterior?'Вернуться к началу этажа':'Сбросить вид');
  reset.title = reset.getAttribute('aria-label');
  if (!renderer) return;

  turntable.unmount();
  walkCamera.unmount();
  productCard.hide();
  controls.enabled = index !== 3 && !isInterior;
  if (platform) {
    platform.remove(visibleModel);
    scene.remove(platform);
    platform = null;
  } else if (visibleModel) {
    scene.remove(visibleModel);
  }
  visibleModel = null;
  groundShadow.visible = false;
  needsRender = true;
  stage.setAttribute('aria-busy', 'true');
  rotate.disabled = true;
  reset.disabled = true;
  status.textContent = 'Загружаю модель…';

  try {
    const model = await loadAsset(draft.file);
    if (turn !== revision) return;
    model.position.set(0, 0, 0);
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model, index === 3);
    const size = bounds.getSize(new THREE.Vector3());
    // The full bounding sphere would frame the empty corners of the round plinth.
    modelRadius = Math.max(size.x, size.y, size.z) * 0.53;
    model.position.sub(bounds.getCenter(new THREE.Vector3()));
    groundShadow.position.y = -size.y / 2 - .025;
    groundShadow.scale.set(size.x * 1.35, size.z * 1.35, 1);
    groundShadow.visible = true;
    model.traverse(object => configureMesh(object, renderer));
    if (index === 3) {
      platform = new THREE.Group();
      platform.add(model);
      scene.add(platform);
      turntable.mount(platform);
    } else {
      scene.add(model);
    }
    lightScene(index === 3, isInterior && draft.file.split('-')[1]);
    renderer.shadowMap.needsUpdate = true;
    needsRender = true;
    visibleModel = model;
    if (isInterior) {
      walkCamera.mount(model);
      catalogSpots.replaceChildren(...catalogViewpoints[draft.file.split('-')[1]].map(([label,floor,x,y,targetX,targetY,pitch])=>{
        const button=document.createElement('button');
        button.type='button';
        button.textContent=label;
        button.addEventListener('click',()=>{
          const point=model.localToWorld(new THREE.Vector3(x,0,-y));
          const target=model.localToWorld(new THREE.Vector3(targetX,0,-targetY));
          if (walkCamera.visit(floor,point.x,point.z,target.x,target.z,pitch)) catalogSights.open=false;
        });
        return button;
      }));
    } else frameModel();
    status.textContent = '';
    rotate.disabled = false;
    reset.disabled = false;
  } catch (error) {
    if (turn !== revision) return;
    console.error(error);
    status.textContent = 'Модель не загрузилась. Попробуйте выбрать её ещё раз или скачайте GLB.';
  } finally {
    if (turn === revision) stage.setAttribute('aria-busy', 'false');
  }
}

export async function openViewer(index) {
  if (!renderer) setup();
  lastFrame = performance.now();
  renderer.setAnimationLoop(frameLoop);
  resize();
  await selectModel(index);
}

export function isWalking() {
  return Boolean(walkCamera?.active);
}

export function focusViewer() {
  walkCamera?.canvas.focus({preventScroll: true});
}

export function pauseViewer() {
  ++revision;
  walkCamera?.unmount();
  productCard?.hide();
  renderer?.setAnimationLoop(null);
}

rotate.addEventListener('click', () => {
  controls.autoRotate = !controls.autoRotate;
  rotate.setAttribute('aria-pressed', String(controls.autoRotate));
});
reset.addEventListener('click', () => {
  if (walkCamera.active) {
    walkCamera.reset();
    focusViewer();
  } else {
    frameModel();
    turntable.reset();
  }
});
for (const [menu, other] of [[catalogSights, catalogHelp], [catalogHelp, catalogSights]]) {
  menu.addEventListener('toggle', () => { if (menu.open) other.open = false; });
}
stage.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.key !== 'Escape' || !walkCamera.active || !catalogCard.hidden) return;
  if (catalogHelp.open || catalogSights.open) {
    event.preventDefault();
    catalogHelp.open = catalogSights.open = false;
    focusViewer();
  }
});
