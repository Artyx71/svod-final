import {changePreview, finishPreview, resetHeroScroll, revealHero, revealOverviewModel} from './page-motion.js';
import { setupDial } from './dial.js';
import { drafts } from './catalog.js';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const scenarios = [
  {
    description: 'Построим дом по вашему проекту. Проверим документацию, подготовим смету и согласуем этапы работ.',
    features: [['Аудит проекта', 'audit'], ['Детальная смета', 'estimate'], ['Строительство', 'build']],
    label: 'Рассчитать стоимость', href: '#application', caption: 'Строительство по вашему проекту',
  },
  {
    description: 'Пройдём путь от первых эскизов до готового дома.',
    features: [['Проектирование', 'design'], ['Фундамент', 'base'], ['Строительство', 'build']],
    label: 'Посмотреть этапы', href: '#house-construction', caption: 'Строительство с нуля',
  },
  {
    description: 'Посмотрите наши проекты и прогуляйтесь по интерьерам.',
    features: [['Модерн', 'modern'], ['Шале', 'chalet'], ['Минимализм', 'minimal']],
    label: 'Открыть каталог', href: '#catalog', caption: 'Готовый проект дома',
  },
  {
    description: 'Сравните разные дома и найдите подходящий вариант.',
    features: [['Каталог проектов', 'catalog'], ['Этапы строительства', 'stages'], ['Уже построили', 'built']],
    label: 'Открыть каталог', href: '#catalog', caption: 'Варианты загородных домов',
  },
];
const overview = document.querySelector('.hero-overview');
const detail = document.querySelector('#options');
const choices = [...overview.querySelectorAll('[data-overview-scenario]')];
const thumbnails = [...overview.querySelectorAll('[data-overview-view]')];
const stage = detail.querySelector('.hero-stage');
const heroTabs = [...document.querySelectorAll('[data-hero-tab]')];
const orbit = stage.querySelector('[data-hero-orbit]');
const host = orbit.querySelector('[data-hero-canvas]');
const status = orbit.querySelector('[data-hero-status]');
const hint = orbit.querySelector('[data-hero-hint]');
const title = stage.querySelector('[data-hero-name]');
const text = stage.querySelector('[data-hero-description]');
const open = stage.querySelector('[data-hero-open]');
const features = [...stage.querySelectorAll('.hero-features li')].map(entry => ({
  icon: entry.querySelector('use'), label: entry.querySelector('span'),
}));
const caption = stage.querySelector('[data-hero-caption]');
let current = 0;
let rendererPromise;
let detailView;
let thumbnailsStarted = false;
let revision = 0;
let graphicsAvailable = true;
let shown;

const heroDial = setupDial(document.querySelector('.hero-dial'), showScenario);
function graphicsFailed() {
  graphicsAvailable = false;
  orbit.removeAttribute('data-ready');
  orbit.removeAttribute('aria-busy');
  hint.hidden = true;
  status.textContent = 'Для просмотра модели нужен WebGL.';
  thumbnails.forEach(tile => { tile.querySelector('.model-status').textContent = status.textContent; });
}

function getRenderer() {
  rendererPromise ??= import('./hero-view.js').then(({makeHeroRenderer}) => makeHeroRenderer(graphicsFailed));
  return rendererPromise;
}

async function showThumbnails() {
  if (thumbnailsStarted) return;
  thumbnailsStarted = true;
  let renderer;
  try { renderer = await getRenderer(); }
  catch { graphicsFailed(); return; }
  thumbnails.forEach(async (tile, index) => {
    try {
      const model = await renderer.prepare(drafts[index]);
      if (!graphicsAvailable) return;
      const view = renderer.createView(tile, {
        thumbnail: true,
        onDraw(canvas) {
          tile.querySelector('.model-status').textContent = '';
          revealOverviewModel(canvas);
        },
      });
      const {canvas} = view;
      let start;
      let dragged;
      canvas.addEventListener('pointerdown', event => {
        start = {x: event.clientX, y: event.clientY};
        dragged = false;
      });
      canvas.addEventListener('pointermove', event => {
        if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8) dragged = true;
      });
      canvas.addEventListener('pointerup', () => { start = undefined; });
      canvas.addEventListener('pointercancel', () => { start = undefined; dragged = true; });
      canvas.addEventListener('click', () => { if (!dragged) choices[index].click(); });
      canvas.addEventListener('keydown', event => {
        if (event.key === 'Enter') choices[index].click();
      });
      view.show(model);
    } catch (error) {
      console.warn('3D-модель недоступна.', error);
      tile.querySelector('.model-status').textContent = '3D-модель недоступна.';
    }
  });
}

async function showModel(index, direction = 0) {
  const ticket = ++revision;
  if (!graphicsAvailable || detail.hidden) return;
  if (index === shown) {
    finishPreview(host);
    orbit.removeAttribute('aria-busy');
    status.textContent = '';
    return;
  }
  orbit.setAttribute('aria-busy', 'true');
  status.textContent = shown == null ? 'Загружаем 3D-модель…' : '';
  try {
    const renderer = await getRenderer();
    const model = await renderer.prepare(drafts[index]);
    if (ticket !== revision || detail.hidden || !graphicsAvailable) return;
    detailView ??= renderer.createView(host);
    changePreview(host, {direction, hasModel: shown != null, commit: () => {
      if (ticket !== revision || !detailView.show(model)) return false;
      shown = index;
      orbit.setAttribute('data-ready', '');
      orbit.removeAttribute('aria-busy');
      status.textContent = '';
      hint.hidden = false;
      return true;
    }});
  } catch (error) {
    if (ticket !== revision) return;
    console.warn('3D-превью недоступно.', error);
    orbit.removeAttribute('aria-busy');
    status.textContent = '3D-модель недоступна.';
  }
}

function showScenario(index, direction, animate = true) {
  if (index === current) return;
  heroDial.set(index);
  current = index;
  heroTabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(i === index)));
  title.textContent = choices[index].querySelector('strong').textContent;
  const scenario = scenarios[index];
  text.textContent = scenario.description;
  features.forEach(({icon, label}, i) => {
    const [text, name] = scenario.features[i];
    icon.setAttribute('href', '#feature-' + name);
    label.textContent = text;
  });
  caption.textContent = scenario.caption;
  open.textContent = scenario.label;
  open.href = scenario.href;
  if (scenario.href === '#application') open.setAttribute('aria-haspopup', 'dialog');
  else open.removeAttribute('aria-haspopup');
  if (animate && !reducedMotion.matches) {
    const content = title.parentElement;
    content.getAnimations().forEach(animation => animation.cancel());
    content.animate([{opacity: .3, transform: `translateX(${Math.sign(direction) * 12}px)`}, {opacity: 1, transform: 'none'}],
      {duration: 300, easing: 'cubic-bezier(.22, 1, .36, 1)'});
  }
  if (animate) {
    history.replaceState({scenario: index}, '');
    showModel(index, direction);
  }
}

const modified = event => event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
let lastChoice;
const overviewObserver = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  overviewObserver.disconnect();
  showThumbnails();
}, {rootMargin: '100px'});
overviewObserver.observe(overview.querySelector('.overview-selection'));

function renderHero(index, entrance = false) {
  const opening = Number.isInteger(index) && index >= 0 && index < scenarios.length;
  const panel = opening ? detail : overview;
  const wasHidden = panel.hidden;
  overview.hidden = opening;
  detail.hidden = !opening;
  if (opening) {
    showScenario(index, index - current, false);
    showModel(index);
  } else {
    ++revision;
  }
  if (wasHidden || entrance) revealHero(panel);
}

choices.forEach((link, index) => {
  link.addEventListener('click', event => {
    if (modified(event)) return;
    event.preventDefault();
    lastChoice = link;
    history.pushState({scenario: index}, '', '#options');
    renderHero(index);
    resetHeroScroll();
    detail.focus({preventScroll: true});
  });
});

for (const link of document.querySelectorAll('[data-hero-back]')) {
  link.addEventListener('click', event => {
    if (modified(event)) return;
    event.preventDefault();
    if (location.hash !== '#start') history.pushState(null, '', '#start');
    renderHero();
    resetHeroScroll();
    if (detail.contains(link)) (lastChoice ?? choices[current]).focus({preventScroll: true});
  });
}

function routeScenario() {
  if (location.hash === '#start') return undefined;
  return history.state?.scenario ?? (location.hash === '#options' ? 3 : undefined);
}
window.addEventListener('popstate', () => renderHero(routeScenario()));
window.addEventListener('hashchange', () => {
  if (location.hash === '#start' || location.hash === '#options') renderHero(routeScenario());
});
renderHero(routeScenario(), true);

const approach = document.querySelector('[data-approach]');
const pin = approach.querySelector('.approach-pin');
const reveal = approach.querySelector('.approach-reveal');
const front = approach.querySelector('.approach-front');
let frame = 0;
let lastProgress;
const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const ramp = (value, from, to) => clamp((value - from) / (to - from));
const ease = t => t * t * (3 - 2 * t);

function updateApproach() {
  frame = 0;
  const bounds = approach.getBoundingClientRect();
  const runway = Math.max(1, bounds.height - pin.offsetHeight);
  const progress = clamp(-bounds.top / runway);
  if (progress === lastProgress) return;
  lastProgress = progress;
  const panel = ease(ramp(progress, .02, .72));
  const editorial = ease(ramp(progress, .28, .58));
  const facade = ease(ramp(progress, .04, 1));
  const roofY = 18 * facade;
  const roofScale = 1 - .43 * facade;
  const visible = reducedMotion.matches || (panel >= .85 && editorial >= .60);
  pin.style.setProperty('--approach-p', String(panel));
  pin.style.setProperty('--roof-y', `${roofY}%`);
  pin.style.setProperty('--roof-x', `${5 * facade}%`);
  pin.style.setProperty('--roof-scale', String(roofScale));
  reveal.toggleAttribute('data-visible', visible);
  reveal.inert = !visible;
  front.inert = !reducedMotion.matches && panel > .92;
}
function scheduleApproach() {
  if (!frame) frame = requestAnimationFrame(updateApproach);
}
addEventListener('scroll', scheduleApproach, {passive: true});
addEventListener('resize', scheduleApproach);
reducedMotion.addEventListener('change', () => { lastProgress = undefined; scheduleApproach(); });
updateApproach();
const ticker = document.querySelector('[data-ticker]');
new IntersectionObserver(([entry]) => ticker.toggleAttribute('data-playing', entry.isIntersecting)).observe(ticker.parentElement);


