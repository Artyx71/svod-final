const panels = [...document.querySelectorAll('main > section, body > footer')];
const approach = document.querySelector('#about');
const editorial = document.querySelector('.approach-reveal');
const approachPin = document.querySelector('.approach-pin');
const construction = document.querySelector('#house-construction');
const constructionPin = document.querySelector('.construction-pin');
const constructionStages = construction.querySelectorAll('.construction-timeline button').length;
const showcase = document.querySelector('#already-built');
const showcaseDial = showcase.querySelector('.showcase-dial');
const skipInput = 'dialog, [data-lenis-prevent], textarea, select, [contenteditable]';

function pageStops() {
  const view = document.documentElement.clientHeight;
  const max = document.scrollingElement.scrollHeight - view;
  const scroll = window.scrollY;
  const stops = [0];
  for (const panel of panels) {
    const {top, height} = panel.getBoundingClientRect();
    const start = scroll + top;
    if (panel !== panels[0]) stops.push(start);
    if (panel === approach && getComputedStyle(approachPin).position === 'sticky') {
      stops.push(start + height - approachPin.offsetHeight);
      continue;
    }
    if (panel === approach) {
      stops.push(scroll + editorial.getBoundingClientRect().top);
    } else if (panel === construction) {
      continue;
    } else if (panel === showcase) {
      const end = start + height - view;
      if (end > start + 45) {
        const framed = Math.min(end, scroll + showcaseDial.getBoundingClientRect().top);
        stops.push(framed);
        if (end > framed + 32) stops.push(end);
      }
    } else {
      const first = panel === panels[0] ? 0 : start;
      const readingRoom = start + height - view;
      if (readingRoom - first > Math.min(140, view * .19)) {
        const pages = Math.ceil((readingRoom - first) / (view * .90));
        for (let i = 1; i <= pages; i++) stops.push(first + (readingRoom - first) * i / pages);
      }
    }
  }
  stops.push(max);
  return [...new Set(stops.map(stop => Math.max(0, Math.min(max, Math.round(stop)))))].sort((a, b) => a - b);
}

function constructionOwns(direction) {
  if (construction.hasAttribute('data-complete')) return false;
  if (construction.hasAttribute('data-stage-moving')) return true;
  const {top, height} = construction.getBoundingClientRect();
  const end = (height - constructionPin.offsetHeight) * (constructionStages - 1) / constructionStages;
  return top <= 3 && -top < end - 2 && (direction > 0 || top < -3);
}

function ignore(event) {
  return document.querySelector('dialog[open]') ||
    (event.target instanceof Element && event.target.closest(skipInput));
}

export function installScreenScroll(moveTo) {
  let moving;
  let queued = 0;
  let deadline;
  let touch;
  let wheel = {time: -Infinity};

  function reset() {
    clearTimeout(deadline);
    moving = undefined;
    queued = 0;
  }

  function flip(direction) {
    if (moving?.direction === direction) {
      queued = direction;
      return;
    }
    const stops = pageStops();
    const y = window.scrollY;
    const destination = direction > 0 ? stops.find(stop => stop > y + 5)
      : stops.findLast(stop => stop < y - 5);
    if (destination == null) return;

    reset();
    const move = {direction};
    moving = move;
    const done = () => {
      if (moving !== move) return;
      const next = queued;
      reset();
      if (next && !constructionOwns(next)) flip(next);
    };
    // Unlock if the underlying scroll is interrupted by the browser or a layout change.
    deadline = setTimeout(done, 1550);
    moveTo(destination, done);
  }

  window.addEventListener('wheel', event => {
    if (event.defaultPrevented || !event.cancelable || event.ctrlKey || event.metaKey ||
        Math.abs(event.deltaX) >= Math.abs(event.deltaY) || ignore(event)) return;
    const direction = Math.sign(event.deltaY);
    const time = event.timeStamp;
    if (time - wheel.time > 190 || wheel.direction !== direction) wheel = {direction, distance: 0, consumed: false};
    wheel.time = time;
    if (!moving && constructionOwns(direction) && !wheel.consumed) {
      // Let the construction story handle its own stages and trailing inertia.
      wheel.insideStory = true;
      return;
    }
    event.preventDefault();
    if (wheel.consumed || wheel.insideStory) return;
    wheel.distance += Math.abs(event.deltaY) * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
    if (wheel.distance < 8) return;
    wheel.consumed = true;
    flip(direction);
  }, {capture: true, passive: false});

  window.addEventListener('touchstart', event => {
    touch = !ignore(event) && event.touches.length === 1 ? {
      x: event.touches[0].clientX, y: event.touches[0].clientY, owner: null, delta: 0,
    } : undefined;
  }, {capture: true, passive: true});
  window.addEventListener('touchmove', event => {
    if (!touch || event.touches.length !== 1) return;
    const {clientX, clientY} = event.touches[0];
    const x = clientX - touch.x;
    touch.delta = touch.y - clientY;
    if (!touch.owner && Math.max(Math.abs(x), Math.abs(touch.delta)) >= 8) {
      touch.owner = Math.abs(touch.delta) > Math.abs(x) && (moving || !constructionOwns(Math.sign(touch.delta))) ? 'page' : 'local';
    }
    if (touch.owner === 'page' && event.cancelable) event.preventDefault();
  }, {capture: true, passive: false});
  window.addEventListener('touchend', event => {
    if (event.touches.length) return;
    const gesture = touch;
    touch = undefined;
    if (gesture?.owner === 'page' && Math.abs(gesture.delta) >= 38) flip(Math.sign(gesture.delta));
  }, {capture: true, passive: true});
  window.addEventListener('touchcancel', () => { touch = undefined; }, {capture: true, passive: true});
  window.addEventListener('pagehide', reset);

  window.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || ignore(event) ||
        (event.target instanceof Element && event.target.closest('button, a, input, canvas'))) return;
    const direction = {PageDown: 1, ArrowDown: 1, PageUp: -1, ArrowUp: -1, ' ': event.shiftKey ? -1 : 1}[event.key];
    if (!direction || (!moving && constructionOwns(direction))) return;
    event.preventDefault();
    if (!event.repeat) flip(direction);
  }, {capture: true});

  return reset;
}
