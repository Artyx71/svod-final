import {scrollLead, settlePageScroll} from './page-motion.js';
import { setupDial } from './dial.js';

const story = document.querySelector('#house-construction');
const pin = story.querySelector('.construction-pin');
const viewport = story.querySelector('[data-construction-view]');
const status = story.querySelector('[data-construction-status]');
const help = story.querySelector('[data-construction-help]');
const stages = [...story.querySelectorAll('.construction-timeline button')];
const arcs = [...story.querySelectorAll('[data-arc]')];
const surveys = [...story.querySelectorAll('[data-survey]')];
const next = story.querySelector('[data-construction-next]');
const done = story.querySelector('[data-construction-done]');
const skip = story.querySelector('[data-construction-skip]');
const description = story.querySelector('[data-construction-description]');
const descriptions = [
  'Определяем, каким должен быть дом и как он встанет на участке.',
  'Согласуем планировку, конструкцию и инженерные сети.',
  'Готовим участок, армируем и заливаем фундамент.',
  'Поднимаем стены, перекрытия и стропильную систему.',
  'Устанавливаем окна, завершаем кровлю и облицовку.',
  'Расставляем мебель и завершаем отделку помещений.',
];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const last = stages.length - 1;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const gesturePause = 210;
const transitionTime = 810;
let active = 0;
let frame = 0;
let position = 0;
let motion;
let complete = false;
let wheel = {time: -Infinity, captured: false, distance: 0};
let touch;
let view;
const dial = setupDial(story.querySelector('[data-dial]'), index => {
  goToStage(index);
});

function stepLength() {
  return Math.max(1, (story.offsetHeight - pin.offsetHeight) / stages.length);
}

function showActive(current) {
  if (active === current) return;
  const advanceHadFocus = next === document.activeElement;
  stages[active].removeAttribute('aria-current');
  stages[current].setAttribute('aria-current', 'step');
  active = current;
  next.hidden = current === last;
  done.hidden = current !== last;
  description.textContent = descriptions[current];
  if (advanceHadFocus && current === last) stages[last].focus({preventScroll: true});
}

function storyTop() {
  return window.scrollY + story.getBoundingClientRect().top;
}

function scrollPosition() {
  return clamp(-story.getBoundingClientRect().top / stepLength(), 0, last);
}

function draw(now) {
  frame = 0;
  if (motion) {
    const t = reducedMotion.matches ? 1 : clamp((now - motion.since) / transitionTime, 0, 1);
    const eased = (1 - Math.cos(Math.PI * t)) / 2;
    position = motion.from + (motion.to - motion.from) * eased;
    if (!complete) {
      const target = storyTop() + stepLength() * motion.to;
      window.scrollTo({top: motion.scroll + (target - motion.scroll) * eased, behavior: 'instant'});
    }
    if (t === 1) {
      motion = undefined;
      story.removeAttribute('data-stage-moving');
    }
  } else if (!complete) position = scrollPosition();

  const start = Math.floor(position);
  const end = Math.min(start + 1, last);
  const phase = clamp(position - start, 0, 1);
  const blend = reducedMotion.matches ? Number(phase >= .5) : phase * phase * (3 - 2 * phase);
  const finishedArc = start >= 4 ? 1 : end >= 4 ? blend : 0;
  const constructionSurvey = start >= 2 ? 1 : end >= 2 ? blend : 0;
  arcs[0].style.opacity = 1 - finishedArc;
  arcs[1].style.opacity = finishedArc;
  surveys[0].style.opacity = 1 - constructionSurvey;
  surveys[1].style.opacity = constructionSurvey;

  showActive(blend >= .5 ? end : start);
  dial.scrub(position, active);
  view?.draw(start, end, reducedMotion.matches ? blend : phase);
  if (motion) scheduleDraw();
  else if (!complete && position === last) finishStory();
}

function scheduleDraw() {
  if (!frame) frame = requestAnimationFrame(draw);
}

function finishStory({skipToProjects = false} = {}) {
  if (!complete) {
    settlePageScroll();
    const top = storyTop();
    const pinOffset = pin.getBoundingClientRect().top;
    complete = true;
    motion = undefined;
    story.removeAttribute('data-stage-moving');
    position = last;
    showActive(last);
    dial.scrub(last, last);
    story.setAttribute('data-complete', '');
    if (!skipToProjects) window.scrollTo({top: top - pinOffset, behavior: 'instant'});
    scheduleDraw();
  }
  if (skipToProjects) {
    const projects = document.querySelector('#showcase-title');
    projects.focus({preventScroll: true});
    document.querySelector('#already-built').scrollIntoView({block: 'start', behavior: 'instant'});
  }
}

function goToStage(index) {
  settlePageScroll();
  if (!motion && active === index && position === index) return;
  story.setAttribute('data-stage-moving', '');
  motion = {from: motion || complete ? position : scrollPosition(), to: index, scroll: window.scrollY, since: performance.now()};
  scheduleDraw();
}

function nextStage(direction, distance = 0) {
  const top = storyTop();
  const end = top + stepLength() * last;
  const y = window.scrollY;
  // Capture an incoming wheel burst at the first (or last) story position.
  if (y < top - 2) return direction > 0 && y + distance >= top ? 0 : null;
  if (y > end + 2) {
    if (direction > 0 || y - distance > end) return null;
    // Focus can nudge the pin a few pixels beyond the final stop.
    return y - end < Math.min(30, stepLength() * .12) ? last - 1 : last;
  }
  const step = Math.round(scrollPosition()) + direction;
  return step >= 0 && step <= last ? step : null;
}

function scrollStage(event) {
  if (event.defaultPrevented || complete || document.querySelector('dialog[open]')) return;
  if (event.ctrlKey || event.metaKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)
    || !event.deltaY || !event.cancelable) return;
  const now = event.timeStamp;
  const direction = Math.sign(event.deltaY);
  const delta = Math.abs(event.deltaY) * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
  if (now - wheel.time > gesturePause || wheel.direction !== direction) {
    wheel = {time: now, captured: false, distance: 0, direction};
  }
  wheel.time = now;
  const destination = nextStage(direction, delta + scrollLead(direction));
  if (!motion && !wheel.captured && destination === null) return;
  event.preventDefault();
  if (wheel.captured || motion) {
    wheel.captured = true;
    return;
  }
  wheel.direction = direction;
  wheel.distance += delta;
  if (wheel.distance < 9) return;
  wheel.captured = true;
  goToStage(destination);
}

function beginSwipe(event) {
  if (complete || event.touches.length !== 1) {
    touch = undefined;
    return;
  }
  const point = event.touches[0];
  touch = {id: point.identifier, x: point.clientX, y: point.clientY, delta: 0};
}

function moveSwipe(event) {
  if (event.defaultPrevented || complete || !touch || event.touches.length !== 1) return;
  const point = event.touches[0];
  if (point.identifier !== touch.id) return;
  const dx = point.clientX - touch.x;
  const dy = touch.y - point.clientY;
  if (!touch.axis && Math.max(Math.abs(dx), Math.abs(dy)) >= 5) {
    touch.axis = Math.abs(dx) > Math.abs(dy) ? 'horizontal' : 'vertical';
  }
  if (touch.axis === 'horizontal') return;
  const destination = nextStage(Math.sign(dy));
  if (destination === null && !motion && !touch.captured) return;
  if (event.cancelable) event.preventDefault();
  touch.captured = true;
  if (touch.axis === 'vertical') touch.delta = dy;
}

function endSwipe(event) {
  if (complete || event.touches.length) return;
  const delta = touch?.delta || 0;
  touch = undefined;
  if (Math.abs(delta) < 33 || motion) return;
  const destination = nextStage(Math.sign(delta));
  if (destination !== null) goToStage(destination);
}

function keyStage(event) {
  if (complete || document.querySelector('dialog[open]')) return;
  if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey) return;
  if (event.target instanceof Element
    && event.target.closest('button, a, input, textarea, select, [contenteditable], canvas')) return;
  const direction = event.key === 'PageDown' || event.key === 'ArrowDown' ? 1
    : event.key === 'PageUp' || event.key === 'ArrowUp' ? -1
    : event.key === ' ' ? (event.shiftKey ? -1 : 1) : 0;
  if (!direction) return;
  const destination = nextStage(direction, innerHeight);
  if (!motion && destination === null) return;
  event.preventDefault();
  if (!event.repeat && !motion) goToStage(destination);
}

function fallback() {
  viewport.parentElement.removeAttribute('data-ready');
  view = undefined;
  help.hidden = true;
  status.textContent = 'Для вращения модели нужен WebGL.';
}

const threshold = .12;
const observer = new IntersectionObserver(async ([entry]) => {
  if (!entry.isIntersecting || entry.intersectionRatio < threshold) return;
  observer.disconnect();
  status.textContent = 'Загружаем 3D-модель…';
  try {
    const {makeConstructionView} = await import('./construction-view.js');
    view = await makeConstructionView(viewport, fallback);
    viewport.parentElement.setAttribute('data-ready', '');
    help.hidden = false;
    status.textContent = '';
    scheduleDraw();
  } catch (error) {
    console.error(error);
    fallback();
  }
}, {rootMargin:'90px', threshold});
observer.observe(viewport);

story.addEventListener('svod:finish-construction', () => finishStory());
skip.addEventListener('click', event => {
  event.preventDefault();
  finishStory({skipToProjects: true});
});
next.addEventListener('click', () => goToStage(Math.min((motion?.to ?? active) + 1, last)));
window.addEventListener('wheel', scrollStage, {passive: false, capture: true});
story.addEventListener('touchstart', beginSwipe, {passive: true});
story.addEventListener('touchmove', moveSwipe, {passive: false});
story.addEventListener('touchend', endSwipe, {passive: true});
story.addEventListener('touchcancel', () => { touch = undefined; }, {passive: true});
window.addEventListener('keydown', keyStage);
window.addEventListener('scroll', () => { if (!complete) scheduleDraw(); }, {passive: true});
window.addEventListener('resize', scheduleDraw);
window.addEventListener('pageshow', scheduleDraw);
reducedMotion.addEventListener('change', scheduleDraw);
scheduleDraw();
