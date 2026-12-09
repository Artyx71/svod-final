import {changePreview, finishPreview} from './page-motion.js';
import { setupDial } from './dial.js';

const houses = {
  gallery: {code:'К-318',name:'Галерея',area:141,levels:2,material:'Кирпич, дерево',
    description:'Верхняя терраса и задний двор с бассейном.',angle:2.69,elevation:.55},
  slope: {code:'К-420',name:'Склон',area:106,levels:2,material:'Лиственница, камень',
    description:'Двусветная гостиная с дровяной печью и деревянная терраса в саду.',angle:-2.57,elevation:.49},
  patio: {code:'К-214',name:'Патио',area:61,levels:1,material:'Кирпич, известняк',
    description:'Одноэтажный дом с внутренним двором и перголой.',angle:.55,elevation:.51},
};
const viewpoints = {
  gallery:[['Гостиная',0,-.55,.66,-3.70,1.30],['Кухня',0,4.29,2.50,3.55,3.09],
    ['Спальня',1,-1.65,2.02,-3.55,1.82]],
  slope:[['Гостиная',0,-2.72,1.52,-3.39,-1.66],['Кухня',0,3.78,2.22,4.89,2.76],
    ['Спальня',1,4.24,2.12,2.10,2.13]],
  patio:[['Гостиная',0,-2.77,-.54,-4.90,-1.08],['Кухня',0,3.67,2.53,3.61,3.16],
    ['Спальня',0,-2.78,2.29,-4.67,2.31],['Двор',0,1.22,-2.61,3.70,-2.64]],
};

const section=document.querySelector('#already-built');
const stage=section.querySelector('#showcase-stage');
const host=stage.querySelector('[data-showcase-canvas]');
const status=section.querySelector('[data-showcase-status]');
const tour=section.querySelector('[data-showcase-tour]');
const slot = stage.parentElement;
const showroom = document.querySelector('#showcase-dialog');
const hud = section.querySelector('[data-showcase-hud]');
const interiorHeading = section.querySelector('[data-showcase-heading]');
const exit=section.querySelector('[data-showcase-exit]');
const dial=section.querySelector('.showcase-dial');
const toolbar=section.querySelector('[data-showcase-reset]');
const instructions=section.querySelector('[data-showcase-instructions]');
const sights=section.querySelector('[data-showcase-sights]');
const help=section.querySelector('[data-showcase-help]');
const spots=section.querySelector('[data-showcase-viewpoints]');
const buttons=[...section.querySelectorAll('[data-showcase-house]')];
const fields=Object.fromEntries(['code','name','area','levels','material','description'].map(
  key => [key,section.querySelector(`[data-showcase-${key}]`)]));
let view;
let selected='gallery';
let revision=0;
let indoors=false;
let loaded=false;

const ids = buttons.map(button => button.dataset.showcaseHouse);
const projectDial = setupDial(dial, (index, direction) => select(ids[index], direction));

function changeMode(inside) {
  indoors = inside;
  hud.hidden = !inside;
  exit.hidden = !inside;
  instructions.hidden = !inside;
  interiorHeading.hidden = !inside;
  help.hidden = sights.hidden = !inside;
  help.open = sights.open = false;
  toolbar.hidden = !inside;
  view?.mode(inside);
}

function toggle() {
  if (!view || !loaded) return;
  if (showroom.open) {
    showroom.close();
    return;
  }
  spots.replaceChildren(...viewpoints[selected].map(([label, floor, x, y, targetX, targetY]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', () => {
      if (view.visit(floor, x, -y, targetX, -targetY)) sights.open = false;
    });
    return button;
  }));
  finishPreview(host);
  showroom.append(stage);
  showroom.setAttribute('aria-labelledby', 'showcase-tour-title');
  showroom.showModal();
  changeMode(true);
  view.focus();
}

showroom.addEventListener('close', () => {
  slot.append(stage);
  changeMode(false);
  tour.focus({preventScroll: true});
});

async function select(id, direction = 0) {
  if (loaded && selected === id) return;
  const turn = ++revision;
  selected = id;
  const house = houses[id];
  projectDial.set(ids.indexOf(id));
  buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.showcaseHouse === id)));
  interiorHeading.querySelector('h3').textContent = house.name;
  for (const key of Object.keys(fields)) {
    fields[key].textContent = key === 'area' ? `${house.area} м²` : key === 'code' ? `Проект ${house.code}` : house[key];
  }
  tour.disabled = true;
  changeMode(false);
  loaded = false;
  if (!view) return;
  stage.setAttribute('aria-busy', 'true');
  status.textContent = 'Загружаем 3D-модель…';
  try {
    const model = await view.load(id);
    if (turn !== revision) return;
    changePreview(host, {direction, hasModel: stage.hasAttribute('data-ready'), commit: () => {
      if (turn !== revision) return false;
      view.show(model, house);
      loaded = true;
      stage.setAttribute('data-ready', '');
      stage.setAttribute('aria-busy', 'false');
      tour.disabled = false;
      status.textContent = '';
      return true;
    }});
  } catch (error) {
    if (turn !== revision) return;
    console.error(error);
    stage.setAttribute('aria-busy', 'false');
    status.textContent = 'Модель не загрузилась. Выберите проект ещё раз.';
  }
}

tour.addEventListener('click',toggle);
exit.addEventListener('click',toggle);
for (const [menu,other] of [[sights,help],[help,sights]]) {
  menu.addEventListener('toggle',() => { if (menu.open) other.open=false; });
}
stage.addEventListener('keydown',event => {
  if (event.key!=='Escape' || event.defaultPrevented) return;
  if (sights.open || help.open) {
    event.preventDefault();
    sights.open=help.open=false;
    view?.focus();
  } else if (indoors && stage.querySelector('#showcase-product-card')?.hidden) {
    event.preventDefault();
    showroom.close();
  }
});
const loadOnce=new IntersectionObserver(async ([entry]) => {
  if (!entry.isIntersecting) return;
  loadOnce.disconnect();
  status.textContent='Загружаем 3D-модель…';
  try {
    const {makeShowcaseView}=await import('./showcase-view.js');
    view=makeShowcaseView(stage,toggle);
    await select(selected);
  } catch (error) {
    console.error(error);
    status.textContent='Для просмотра домов нужен WebGL.';
  }
},{rootMargin:'210px'});
loadOnce.observe(stage);
