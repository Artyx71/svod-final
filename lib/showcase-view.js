import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { WalkCamera } from './walk-camera.js';
import { ProductCard, productTarget } from './products.js';
import { configureMesh } from './scene-quality.js';

export function makeShowcaseView(stage, enter) {
  const host = stage.querySelector('[data-showcase-canvas]');
  const renderer = new THREE.WebGLRenderer({antialias:true, alpha:true});
  renderer.setClearColor(0,0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,1.5));
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.transmissionResolutionScale = .55;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-label','Интерактивная модель дома');
  host.append(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36,1,.045,100);
  const orbit = new OrbitControls(camera,canvas);
  orbit.enablePan = false;
  orbit.enableZoom = false;
  orbit.minPolarAngle = .20;
  orbit.maxPolarAngle = Math.PI*.51;
  orbit.addEventListener('change',() => invalidate());
  canvas.style.touchAction = 'pan-y';

  const studio = new RoomEnvironment();
  const filter = new THREE.PMREMGenerator(renderer);
  const fallback = filter.fromScene(studio,.04);
  scene.environment = fallback.texture;
  scene.environmentIntensity = .76;
  studio.dispose();
  const key = new THREE.DirectionalLight(0xffdfbd,2.1);
  key.position.set(-7,12,8);
  key.castShadow = true;
  key.shadow.mapSize.set(1280,1280);
  Object.assign(key.shadow.camera,{left:-11,right:11,bottom:-11,top:11,near:.2,far:41});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = .025;
  key.shadow.bias = -.00023;
  const rim = new THREE.DirectionalLight(0xc8dafa,.70);
  rim.position.set(6,7,-8);
  scene.add(key,key.target,rim,new THREE.HemisphereLight(0xfff0da,0x514731,.64));

  const store = new Map();
  const loader = new GLTFLoader();
  const ray = new THREE.Raycaster();
  const cursor = new THREE.Vector2();
  const bounds = new THREE.Box3();
  const center = new THREE.Vector3();
  const back = new THREE.Vector3();
  const right = new THREE.Vector3();
  const up = new THREE.Vector3();
  const sample = new THREE.Vector3();
  const frameSamples = new WeakMap();
  const doors=new Map();
  const doorHint=stage.querySelector('[data-showcase-door-hint]');
  const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let selected, spec, panorama, forest, pointerDown;
  let dirty = true;
  let lastFrame = 0;
  let exteriorFrame = 0;

  const card = document.querySelector('#product-card').cloneNode(true);
  card.hidden = true;
  card.id = 'showcase-product-card';
  card.querySelector('h2').id = 'showcase-product-name';
  card.setAttribute('aria-labelledby','showcase-product-name');
  card.querySelector('#product-specs').id = 'showcase-product-specs';
  stage.append(card);
  const product = new ProductCard(card,canvas);
  let activeProduct, hoverCandidate, hoverTimer, dismissTimer;
  let pointerActivated=false;
  const walker = new WalkCamera(canvas,stage.querySelector('[data-showcase-walk]'),
    stage.querySelector('[data-showcase-floors]'),camera,() => {
      if (!pointerActivated && (activeProduct || hoverCandidate)) clearProduct();
      invalidate();
    },pick,level=>{
      clearProduct();
      doorHint.hidden=level!==1 || !doors.size;
    });

  function invalidate(shadows = false) {
    dirty = true;
    if (shadows) renderer.shadowMap.needsUpdate = true;
    if (!walker.active && !exteriorFrame) {
      exteriorFrame = requestAnimationFrame(time => {
        exteriorFrame = 0;
        render(time);
      });
    }
  }

  new HDRLoader().load('/environment/sunset-forest.hdr', source => {
    panorama = source;
    panorama.mapping = THREE.EquirectangularReflectionMapping;
    const reflected = filter.fromEquirectangular(source);
    scene.environment = reflected.texture;
    scene.environmentRotation.y = 1.15;
    if (walker.active && !forest) scene.background = panorama;
    fallback.dispose();
    filter.dispose();
    invalidate();
  },undefined,() => filter.dispose());
  new THREE.TextureLoader().load('/showcase/forest.webp',texture=>{
    texture.mapping=THREE.EquirectangularReflectionMapping;
    texture.colorSpace=THREE.SRGBColorSpace;
    forest=texture;
    if (walker.active) scene.background=forest;
    invalidate();
  });

  function intersect(event, opaque) {
    const rect = canvas.getBoundingClientRect();
    const x = event?.clientX ?? rect.left + rect.width/2;
    const y = event?.clientY ?? rect.top + rect.height/2;
    cursor.set(2*(x-rect.left)/rect.width-1,1-2*(y-rect.top)/rect.height);
    camera.updateMatrixWorld();
    ray.setFromCamera(cursor,camera);
    return ray.intersectObject(selected,true).find(({object}) => object.isMesh && object.visible &&
      (!opaque || doorFor(object) ||
       [object.material].flat().some(material => !material.transparent && !material.transmission)))?.object;
  }

  function doorFor(object) {
    for (let node=object; node; node=node.parent) {
      if (doors.has(node)) return doors.get(node);
    }
  }

  function readDoors(model) {
    doors.clear();
    model.updateMatrixWorld(true);
    const starts=new Map(), ends=new Map();
    model.traverse(object=>{
      const name=object.userData.name;
      if (name?.startsWith('WalkDoorUpper__')) starts.set(name.slice('WalkDoorUpper__'.length),object);
      if (name?.startsWith('DoorOpen__')) ends.set(name.slice('DoorOpen__'.length),object);
    });
    for (const [key,start] of starts) {
      const end=ends.get(key);
      if (!end) continue;
      const leaf=start.parent;
      const travel=end.getWorldPosition(new THREE.Vector3()).x-start.getWorldPosition(new THREE.Vector3()).x;
      doors.set(leaf,{key,leaf,travel,closed:leaf.position.x,offset:0,target:0});
    }
  }

  function animateDoors(elapsed) {
    for (const door of doors.values()) {
      if (door.offset===door.target) continue;
      const delta=door.target-door.offset;
      const step=reducedMotion.matches ? Math.abs(delta) : Math.min(Math.abs(delta),door.travel*elapsed*3.3);
      const next=Math.abs(delta)<=step ? door.target : door.offset+Math.sign(delta)*step;
      if (!walker.slideDoor(door.key,next)) {
        door.target=door.target===0 ? door.travel : 0;
        continue;
      }
      door.offset=next;
      door.leaf.position.x=door.closed+next;
      invalidate(next===door.target);
    }
  }

  function clearProduct() {
    clearTimeout(hoverTimer);
    clearTimeout(dismissTimer);
    dismissTimer=undefined;
    activeProduct=undefined;
    hoverCandidate=undefined;
    pointerActivated=false;
    product.hide();
  }

  function showProduct(target, focus) {
    clearTimeout(dismissTimer);
    product.select(target,{focus});
    activeProduct=target;
  }

  function scheduleDismiss() {
    clearTimeout(hoverTimer);
    hoverCandidate=undefined;
    if (!pointerActivated) {
      clearTimeout(dismissTimer);
      dismissTimer=setTimeout(clearProduct,620);
    }
  }

  function pick(event) {
    if (!selected) return;
    const object=intersect(event,true);
    const door=doorFor(object);
    if (door) {
      clearProduct();
      door.target=door.target===0 ? door.travel : 0;
      return;
    }
    const target=productTarget(object);
    if (!target || (!card.hidden && activeProduct===target && event)) {
      clearProduct();
      return;
    }
    pointerActivated=true;
    showProduct(target,!event);
  }

  canvas.addEventListener('pointermove',event => {
    if (event.pointerType!=='mouse' || event.buttons) return;
    if (!walker.active) {
      if (!selected || !stage.hasAttribute('data-ready')) return;
      const hit = Boolean(intersect(event, false));
      canvas.style.cursor = hit ? 'pointer' : '';
      return;
    }
    pointerActivated=false;
    const object=intersect(event,true);
    const door=doorFor(object);
    canvas.style.cursor=door ? 'pointer' : '';
    if (door) {
      clearProduct();
      return;
    }
    const target=productTarget(object);
    if (!target) {
      if (hoverCandidate || activeProduct && !dismissTimer) scheduleDismiss();
      return;
    }
    clearTimeout(dismissTimer);
    dismissTimer=undefined;
    if (target===hoverCandidate || target===activeProduct && !card.hidden) return;
    clearTimeout(hoverTimer);
    hoverCandidate=target;
    hoverTimer=setTimeout(() => {
      hoverCandidate=undefined;
      showProduct(target,false);
    },115);
  });
  canvas.addEventListener('pointerleave',()=>{
    canvas.style.cursor='';
    scheduleDismiss();
  });
  card.addEventListener('pointerenter',() => {
    clearTimeout(dismissTimer);
    dismissTimer=undefined;
  });
  card.addEventListener('pointerleave',scheduleDismiss);
  canvas.addEventListener('pointerdown',() => {
    if (walker.active && !pointerActivated) clearProduct();
  });

  canvas.addEventListener('pointerdown',event => {
    if (!walker.active && event.isPrimary && event.button===0) pointerDown={x:event.clientX,y:event.clientY};
  });
  canvas.addEventListener('pointerup',event => {
    const from = pointerDown;
    pointerDown = undefined;
    if (!walker.active && from && selected && Math.hypot(event.clientX-from.x,event.clientY-from.y)<6 && intersect(event,false)) enter();
  });
  canvas.addEventListener('pointercancel',() => { pointerDown=undefined; });
  canvas.addEventListener('keydown',event => {
    if (event.key!=='Enter' || !selected) return;
    event.preventDefault();
    if (walker.active) pick();
    else enter();
  });

  function frame() {
    if (!selected) return;
    bounds.setFromObject(selected,true);
    bounds.getCenter(center);
    back.set(Math.sin(spec.angle),spec.elevation,Math.cos(spec.angle)).normalize();
    right.set(back.z,0,-back.x).normalize();
    up.crossVectors(back,right);
    camera.fov = 36;
    camera.updateProjectionMatrix();
    const height = Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*.94;
    const width = height*camera.aspect;
    let samples = frameSamples.get(selected);
    if (!samples) {
      samples = [];
      selected.traverse(object => {
        if (!object.isMesh) return;
        const corners = object.geometry.boundingBox;
        for (const x of [corners.min.x,corners.max.x]) {
          for (const y of [corners.min.y,corners.max.y]) {
            for (const z of [corners.min.z,corners.max.z]) {
              samples.push(new THREE.Vector3(x,y,z).applyMatrix4(object.matrixWorld));
            }
          }
        }
      });
      frameSamples.set(selected,samples);
    }
    let distance = 0;
    for (const corner of samples) {
      sample.copy(corner).sub(center);
      const fit = Math.max(Math.abs(sample.dot(right))/width,Math.abs(sample.dot(up))/height);
      distance = Math.max(distance,sample.dot(back)+fit);
    }
    camera.position.copy(center).addScaledVector(back,distance);
    orbit.target.copy(center);
    orbit.update();
    invalidate();
  }

  function resize() {
    const w=Math.max(host.clientWidth,1),h=Math.max(host.clientHeight,1);
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    if (!walker.active) frame();
    invalidate();
  }
  new ResizeObserver(resize).observe(host);

  function fitExterior(viewCamera) {
    const samples = frameSamples.get(selected);
    if (!samples) return;
    const aperture = Math.tan(THREE.MathUtils.degToRad(viewCamera.fov / 2));
    viewCamera.updateMatrixWorld(true);
    let extent = 0;
    for (const corner of samples) {
      sample.copy(corner).applyMatrix4(viewCamera.matrixWorldInverse);
      const depth = Math.max(.045, -sample.z);
      extent = Math.max(extent, Math.abs(sample.x) / (depth * viewCamera.aspect), Math.abs(sample.y) / depth);
    }
    const zoom = Math.min(1, .96 * aperture / extent);
    if (zoom === viewCamera.zoom) return;
    viewCamera.zoom = zoom;
    viewCamera.updateProjectionMatrix();
  }

  function render(time) {
    const elapsed=(time-lastFrame)/1000;
    lastFrame=time;
    if (walker.active && selected) {
      walker.update(Math.min(elapsed,.05));
      animateDoors(elapsed);
    }
    if (!dirty) return;
    if (!walker.active && selected) fitExterior(camera);
    renderer.render(scene,camera);
    dirty=false;
  }

  return {
    load(id) {
      if (!store.has(id)) {
        const request=loader.loadAsync(`/models/showcase-${id}.glb?v=15`).then(({scene}) => scene).catch(error => {
          store.delete(id);
          throw error;
        });
        store.set(id,request);
      }
      return store.get(id);
    },
    show(model,house) {
      if (selected) scene.remove(selected);
      selected=model;
      spec=house;
      readDoors(model);
      selected.traverse(object => {
        if (!object.isMesh) return;
        object.geometry.computeBoundingBox();
        configureMesh(object,renderer);
      });
      scene.add(selected);
      this.mode(false);
      invalidate(true);
    },
    mode(inside) {
      if (!selected) return;
      clearProduct();
      canvas.style.cursor='';
      orbit.enabled=!inside;
      canvas.style.touchAction=inside?'none':'pan-y';
      canvas.tabIndex=0;
      stage.dataset.mode=inside?'interior':'exterior';
      scene.background=inside?(forest || panorama || new THREE.Color(0x9ca9aa)):null;
      scene.environmentIntensity=inside?.60:.76;
      key.intensity=inside?1.52:2.1;
      rim.intensity=inside?.38:.70;
      if (inside) {
        cancelAnimationFrame(exteriorFrame);
        exteriorFrame = 0;
        camera.zoom = 1;
        camera.updateProjectionMatrix();
        walker.mount(selected);
        lastFrame = performance.now();
        renderer.setAnimationLoop(render);
      } else {
        renderer.setAnimationLoop(null);
        walker.unmount();
        doorHint.hidden=true;
        for (const door of doors.values()) {
          door.leaf.position.x=door.closed;
          door.offset=0;
          door.target=0;
        }
        canvas.tabIndex=0;
        frame();
        invalidate(true);
      }
      canvas.setAttribute('aria-label',inside?'Прогулка по дому. Управление клавишами WASD и стрелками':'Вращаемая 3D-модель дома');
      invalidate();
    },
    focus() { canvas.focus({preventScroll:true}); },
    visit(...position) { return walker.visit(...position); },
  };
}
