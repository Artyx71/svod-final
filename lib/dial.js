const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const toDegrees = 180 / Math.PI;

export function setupDial(root, select) {
  const tabs = [...root.querySelectorAll('.dial-tab')];
  const marks = tabs.map(tab => tab.parentElement);
  const ticks = root.querySelector('.dial-ticks');
  const vertical = root.hasAttribute('data-vertical');
  const hero = root.classList.contains('hero-dial');
  let selected = Math.max(0, tabs.findIndex(tab => tab.matches('[aria-pressed=true],[aria-current=step]')));
  let position = selected;
  let moved = false;
  let geometry;
  let motion;
  let animations = [];

  function measure() {
    const width = Math.max(1, root.clientWidth);
    const compact = width < 600;
    if (vertical) {
      const height = Math.max(1, root.clientHeight);
      const radius = Math.max(175, height * .78);
      const crest = Math.min(72, width * .27);
      const spacing = Math.min(98, height * .207);
      const visibleRadius = Math.max(0, radius - crest);
      const edge = Math.min(Math.max(0, height / 2 - 9), Math.sqrt(radius ** 2 - visibleRadius ** 2));
      geometry = {
        radius, x: crest - radius, y: height / 2,
        step: Math.asin(spacing / radius),
        edge: Math.asin(edge / radius),
      };
      root.style.setProperty('--wheel-crest', `${crest}px`);
    } else {
      const radius = width * (compact ? 1.26 : 1.05);
      const crest = compact ? 71 : 84;
      const spread = tabs.length === 4 ? .389 : .36;
      const depth = radius - Math.sqrt(radius ** 2 - (width / 2) ** 2);
      const labelWidth = Math.min(196, width * (tabs.length === 4 ? .177 : .245));
      const shoulder = Math.asin(width * spread / radius);
      const endSlot = hero ? tabs.length - 1 : tabs.length - 2;
      const centerSlot = hero ? endSlot / 2 : 0;
      geometry = {
        radius, x: width / 2, y: crest + radius, endSlot, centerSlot,
        step: shoulder / (hero ? centerSlot : endSlot),
      };
      root.style.setProperty('--dial-crest', `${crest}px`);
      root.style.setProperty('--dial-height', `${Math.ceil(crest + depth + 17)}px`);
      root.style.setProperty('--dial-label-width', `${labelWidth}px`);
    }
    root.style.setProperty('--dial-radius', `${geometry.radius}px`);
  }

  function markPose(index, at) {
    const {x, y, radius, step} = geometry;
    if (vertical) {
      const angle = (index - at) * step * toDegrees;
      return {transform: `translate3d(${x}px,${y}px,0) rotate(${angle}deg) translate3d(${radius}px,0,0) rotate(${-angle}deg)`};
    }

    const {endSlot, centerSlot} = geometry;
    const count = tabs.length;
    const relative = ((index - at) % count + count) % count;
    let slot = relative <= endSlot ? relative : relative - count;
    let opacity = 1;
    if (relative > endSlot && relative < endSlot + 1) {
      const crossing = relative - endSlot;
      // Relocate the label and its mark only after the pair has fully faded.
      opacity = Math.max(0, 1 - Math.min(crossing, 1 - crossing) / .40);
      const travel = .16;
      const firstSlot = endSlot + 1 - count;
      slot = crossing < .5 ? endSlot + travel * crossing : firstSlot - travel * (1 - crossing);
    }
    const angle = (slot - centerSlot) * step;
    return {transform: `translate3d(${x + radius * Math.sin(angle)}px,${y - radius * Math.cos(angle)}px,0)`, opacity};
  }

  function trackTransform(at) {
    return `rotate(${-at * geometry.step * toDegrees}deg)`;
  }

  function updateSelection(index) {
    if (selected === index) return;
    const previous = selected;
    selected = index;
    marks[previous].removeAttribute('data-active');
    marks[index].setAttribute('data-active', '');
  }

  function paint(at) {
    position = at;
    ticks.style.transform = trackTransform(at);
    marks.forEach((mark, index) => {
      const pose = markPose(index, at);
      mark.style.transform = pose.transform;
      if (!vertical) {
        mark.style.opacity = String(pose.opacity);
        return;
      }
      const {edge, step} = geometry;
      const opacity = Math.max(0, Math.min(1, (edge - Math.abs(index - at) * step) / (step * .42)));
      mark.style.opacity = String(opacity);
      mark.style.visibility = opacity > 0 ? 'visible' : 'hidden';
      tabs[index].tabIndex = opacity > .25 ? 0 : -1;
    });
  }

  function stopMotion() {
    animations.forEach(animation => animation.cancel());
    animations = [];
    motion = undefined;
    root.removeAttribute('data-turning');
  }

  function settledPosition() {
    return hero && moved ? selected - 1 : selected;
  }

  function set(index) {
    if (index === selected) return;
    updateSelection(index);
    moved = true;
    const destination = settledPosition();
    if (reducedMotion.matches || !geometry.step) {
      stopMotion();
      paint(destination);
      return;
    }
    const progress = motion?.track.effect.getComputedTiming().progress;
    const from = progress == null ? position : position + (motion.to - position) * progress;
    stopMotion();
    paint(from);
    root.setAttribute('data-turning', '');
    const duration = Math.min(820, 420 + 115 * Math.abs(destination - from));
    const timing = {duration, easing: 'ease-in-out', fill: 'both'};
    const track = ticks.animate([{transform: trackTransform(from)}, {transform: trackTransform(destination)}], timing);
    motion = {track, to: destination};
    const samples = Math.max(2, Math.ceil(32 * Math.abs(destination - from)));
    animations = [track, ...marks.map((mark, i) => mark.animate(
      Array.from({length: samples + 1}, (_, frame) =>
        markPose(i, from + (destination - from) * frame / samples)), timing,
    ))];
    const startTime = track.startTime ?? document.timeline.currentTime;
    for (const animation of animations) animation.startTime = startTime;
    track.onfinish = () => {
      if (motion?.track !== track) return;
      paint(destination);
      stopMotion();
    };
  }

  function scrub(at, index) {
    const next = reducedMotion.matches || Math.abs(at - index) < .008 ? index : at;
    if (next === position && index === selected && !root.hasAttribute('data-turning')) return;
    updateSelection(index);
    root.toggleAttribute('data-turning', next !== index);
    const hadFocus = tabs.includes(document.activeElement);
    paint(next);
    if (hadFocus && document.activeElement.tabIndex < 0) tabs[index].focus({preventScroll: true});
  }

  function activate(index) {
    select(index, index - selected);
  }
  tabs.forEach((tab, index) => tab.addEventListener('click', () => activate(index)));
  root.addEventListener('keydown', event => {
    if (!tabs.includes(event.target)) return;
    const previous = vertical ? 'ArrowUp' : 'ArrowLeft';
    const next = vertical ? 'ArrowDown' : 'ArrowRight';
    const direction = event.key === previous ? -1 : event.key === next ? 1 : 0;
    if (!direction) return;
    event.preventDefault();
    const index = vertical ? selected + direction : (selected + direction + tabs.length) % tabs.length;
    if (!tabs[index]) return;
    activate(index);
    if (tabs[index].tabIndex >= 0) tabs[index].focus({preventScroll: true});
  });

  function resize() {
    stopMotion();
    measure();
    const next = vertical && !reducedMotion.matches ? position : settledPosition();
    root.toggleAttribute('data-turning', vertical && next !== selected);
    paint(next);
  }

  new ResizeObserver(resize).observe(root);
  reducedMotion.addEventListener('change', resize);
  marks[selected].setAttribute('data-active', '');
  resize();
  return {set, scrub};
}
