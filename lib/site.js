import './scene-motion.js';
import { drafts } from './catalog.js';
import { versionedModel } from './scene-quality.js';
import { settlePageScroll } from './page-motion.js';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
document.addEventListener('svod:application-opening', settlePageScroll);

const modal = document.querySelector('#model-dialog');
const viewerStatus = document.querySelector('#status');
const fallbackFile = document.querySelector('#download');
const modelButtons = [...document.querySelectorAll('[data-model]')];
const routes = new Map([
  ['#modern-house', 4], ['#modern-interior', 5],
  ['#chalet-house', 6], ['#chalet-interior', 7], ['#minimal-house', 8], ['#minimal-interior', 9],
]);
let activeModel;
let source;
let request = 0;
let modulePromise;
let viewer;
const closeModel = document.querySelector('#model-close');

async function openModel(index, opener) {
  const token = ++request;
  activeModel = index;
  source = opener ?? source;
  const type = index % 2 ? 'Интерьер' : 'Каталог проектов';
  document.querySelector('#model-type').textContent = type;
  const draft = drafts[index];
  document.querySelector('#model-name').textContent = draft.title.replace(/ · интерьер$/, '');
  document.querySelector('#model-summary').textContent = draft.description;
  fallbackFile.href = versionedModel(draft.file);
  modal.removeAttribute('data-interior');
  modal.toggleAttribute('data-full-tour', index % 2 === 1);
  nextModel.hidden = true;
  fallbackFile.hidden = true;
  if (!modal.open) modal.showModal();
  document.querySelector('#stage').setAttribute('aria-busy', 'true');
  viewerStatus.textContent = 'Загружаем 3D-модель…';
  try {
    modulePromise ??= import('./viewer.js').catch(error => {
      modulePromise = undefined;
      throw error;
    });
    viewer = await modulePromise;
    if (request !== token || !modal.open) return;
    await viewer.openViewer(index);
    if (request !== token || !modal.open) return;
    fallbackFile.hidden = !viewerStatus.textContent;
    modal.toggleAttribute('data-interior', viewer.isWalking());
    if (viewer.isWalking()) viewer.focusViewer();
    nextModel.textContent = index % 2 ? 'Осмотреть фасад' : 'Смотреть интерьер';
    nextModel.hidden = !fallbackFile.hidden;
  } catch (error) {
    console.error(error);
    viewerStatus.textContent = '3D-просмотр недоступен. Модель можно скачать.';
    fallbackFile.hidden = false;
    document.querySelector('#stage').setAttribute('aria-busy', 'false');
  }
}

const nextModel = document.querySelector('#model-next');
async function switchCatalogView(index, focus) {
  if (routes.has(location.hash)) {
    const [hash] = [...routes].find(([, model]) => model === index);
    history.replaceState(history.state, '', hash);
  }
  await openModel(index);
  if (modal.open && activeModel === index) focus?.focus({preventScroll: true});
}
nextModel.addEventListener('click', () => switchCatalogView(activeModel % 2 ? activeModel - 1 : activeModel + 1));

for (const button of modelButtons) {
  button.addEventListener('click', () => openModel(Number(button.dataset.model), button));
}
closeModel.addEventListener('click', () => modal.close());
document.querySelector('#catalog-exit').addEventListener('click', () => switchCatalogView(activeModel - 1, closeModel));
modal.addEventListener('click', event => { if (event.target === modal) modal.close(); });
modal.addEventListener('close', () => {
  ++request;
  viewer?.pauseViewer();
  if (routes.has(location.hash)) history.replaceState(history.state, '', '#catalog');
  source?.focus({preventScroll: true});
  source = undefined;
});
function showRoute() {
  if (routes.has(location.hash)) openModel(routes.get(location.hash));
  else if (modal.open) modal.close();
}
addEventListener('hashchange', showRoute);
showRoute();

const catalog = document.querySelector('#catalog-models');
const catalogObserver = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  catalogObserver.disconnect();
  import('./catalog-preview.js').then(({setupCatalogPreview}) => {
    setupCatalogPreview(catalog, reducedMotion);
  }).catch(error => {
    console.error(error);
    catalog.querySelectorAll('.model-status').forEach(status => {
      status.textContent = 'Предпросмотр недоступен.';
    });
  });
}, {rootMargin: '230px'});
catalogObserver.observe(catalog);
