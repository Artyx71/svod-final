import gsap from './vendor/gsap/index.js';
import {ScrollTrigger} from './vendor/gsap/ScrollTrigger.js';
import Lenis from './vendor/lenis/lenis.mjs';
import {installScreenScroll} from './screen-scroll.js';

gsap.registerPlugin(ScrollTrigger);
gsap.ticker.lagSmoothing(0);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const fadeOnly = new URLSearchParams(location.search).get('motion') === 'fade';
let lenis;
const screenEase = gsap.parseEase('power3.inOut');

const resetScreen = installScreenScroll((destination, done) => {
  if (lenis) {
    lenis.resize();
    lenis.scrollTo(destination, {duration: .72, easing: screenEase, onComplete: done});
  } else {
    window.scrollTo({top: destination, behavior: 'instant'});
    done();
  }
});

export function scrollLead(direction) {
  return lenis ? Math.max(0, (lenis.targetScroll - window.scrollY) * direction) : 0;
}

export function settlePageScroll() {
  resetScreen();
  lenis?.scrollTo(window.scrollY, {immediate: true, force: true});
}

export function finishPreview(host) {
  gsap.killTweensOf(host);
  gsap.set(host, {clearProps: 'opacity,transform'});
}

export function changePreview(host, {direction, hasModel, commit}) {
  if (reducedMotion.matches) {
    finishPreview(host);
    commit();
    return;
  }
  gsap.killTweensOf(host);
  const side = Math.sign(direction) || 1;
  const arrive = () => {
    if (!commit()) {
      gsap.to(host, {opacity: 1, x: 0, y: 0, scale: 1, duration: .22, clearProps: 'opacity,transform'});
      return;
    }
    gsap.fromTo(host, {opacity: 0, x: side * 32, y: 12, scale: .955}, {
      opacity: 1, x: 0, y: 0, scale: 1, duration: .78,
      ease: 'power3.out', clearProps: 'opacity,transform',
    });
  };
  if (hasModel) {
    gsap.to(host, {
      x: -side * 24, y: -7, scale: .985, opacity: 0, duration: .22, ease: 'power2.in',
      onComplete: arrive,
    });
  } else arrive();
}

const from = {left: {x: -68}, right: {x: 68}, below: {y: 52}};
const sections = [
  ['#about', [['.approach-heading', 'left'], ['.approach-building img', 'right']]],
  ['#services', [['.site-kicker, h2, .section-lead', 'left'], ['.service-deck', 'below']]],
  ['#catalog', [['.site-kicker, h2, .section-lead', 'left'], ['.catalog-house', 'below']]],
  ['#house-construction', [['h2', 'left'], ['.construction-visual', 'right'], ['.construction-dial, .construction-description', 'below']]],
  ['#already-built', [['.site-kicker, h2, .section-lead', 'left'], ['.showcase-dial, .showcase-stage-slot', 'below'], ['.showcase-details', 'right']]],
  ['#reviews', [['.site-kicker, h2, .section-lead', 'left'], ['.review-grid figure', 'below']]],
  ['.site-footer', [['.footer-main', 'below']]],
];

function reveal(root, groups, options = {}) {
  const timeline = gsap.timeline({defaults: {ease: 'power2.out', duration: .68}, ...options});
  groups.forEach(([selector, side], index) => {
    const targets = root.querySelectorAll(selector);
    if (!targets.length) return;
    const distance = fadeOnly ? {} : from[side];
    const rest = Object.fromEntries(Object.keys(distance).map(axis => [axis, 0]));
    timeline.fromTo(targets, {opacity: 0, ...distance}, {opacity: 1, ...rest, stagger: fadeOnly ? 0 : .07},
      fadeOnly ? .4 : index * .15);
  });
  return timeline;
}

let heroReveal;
export function revealHero(panel) {
  heroReveal?.revert();
  if (reducedMotion.matches) return;
  const groups = panel.matches('#options') ? [
    ['.hero-back, .hero-scenario-copy h2, .hero-scenario-copy p', 'left'],
    ['.hero-features, [data-hero-open]', 'left'], ['.hero-visual', 'right'],
  ] : [
    ['.overview-heading', 'below'], ['.overview-choice', 'below'], ['.overview-hint, .overview-footer', 'below'],
  ];
  heroReveal = reveal(panel, groups);
}

export function revealOverviewModel(canvas) {
  if (reducedMotion.matches) return;
  gsap.fromTo(canvas, fadeOnly ? {opacity: 0} : {opacity: 0, y: 30}, {
    ...(fadeOnly ? {} : {y: 0}), opacity: 1, delay: fadeOnly ? .4 : 0,
    duration: .55, ease: 'power2.out', clearProps: fadeOnly ? 'opacity' : 'opacity,transform',
  });
}

export function resetHeroScroll() {
  resetScreen();
  if (lenis) {
    lenis.resize();
    lenis.scrollTo(0, {immediate: true, force: true});
  } else window.scrollTo({top: 0, behavior: 'instant'});
}

gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
  lenis = new Lenis({
    autoRaf: false, smoothWheel: false, syncTouch: false,
    virtualScroll: ({event}) => !event.defaultPrevented && !event.type.startsWith('touch') && !document.querySelector('dialog[open]'),
  });
  const scroller = lenis;
  const raf = time => scroller.raf(time * 1000);
  scroller.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(raf);

  function syncDialogs() {
    if (document.querySelector('dialog[open]')) {
      resetScreen();
      scroller.stop();
    } else scroller.start();
  }
  const dialogs = new MutationObserver(syncDialogs);
  document.querySelectorAll('dialog').forEach(dialog => dialogs.observe(dialog, {
    attributes: true, attributeFilter: ['open'],
  }));
  syncDialogs();

  function followAnchor(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const link = event.target.closest('a[href^="#"]:not([target]):not([download])');
    if (!link || link.closest('dialog')) return;
    const hash = link.getAttribute('href');
    const target = document.getElementById(hash.slice(1));
    if (!target) return;
    event.preventDefault();
    settlePageScroll();
    const story = document.querySelector('#house-construction');
    if (!story.contains(target) && (story.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING)) {
      story.dispatchEvent(new Event('svod:finish-construction'));
    }
    if (location.hash !== hash) history.pushState({scenario: history.state?.scenario}, '', hash);
    scroller.resize();
    scroller.scrollTo(target, {
      offset: 0, duration: .85, easing: screenEase,
      onComplete: () => {
        if (event.detail !== 0) return;
        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
        target.focus({preventScroll: true});
      },
    });
  }
  document.addEventListener('click', followAnchor);

  for (const [selector, groups] of sections) {
    const section = document.querySelector(selector);
    if (!section) continue;
    reveal(section, groups, {
      scrollTrigger: {trigger: section, start: 'clamp(top 72%)', toggleActions: 'play none none reverse'},
    });
  }
  const approach = document.querySelector('#about');
  const pin = approach.querySelector('.approach-pin');
  reveal(approach, [['.approach-copy > .site-kicker', 'left'], ['.approach-copy > div', 'right']], {
    scrollTrigger: {
      trigger: approach,
      start: () => window.scrollY + approach.getBoundingClientRect().top + (approach.offsetHeight - pin.offsetHeight) * .30,
      toggleActions: 'play none none reverse',
    },
  });

  const refresh = gsap.delayedCall(.12, () => ScrollTrigger.refresh()).pause();
  const layout = new ResizeObserver(() => refresh.restart(true));
  const main = document.querySelector('main');
  if (main) layout.observe(main);
  document.fonts?.ready.then(() => {
    if (lenis === scroller) refresh.restart(true);
  });

  return () => {
    dialogs.disconnect();
    layout.disconnect();
    refresh.kill();
    document.removeEventListener('click', followAnchor);
    gsap.ticker.remove(raf);
    resetScreen();
    scroller.destroy();
    if (lenis === scroller) lenis = undefined;
  };
});

reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) heroReveal?.revert();
});
