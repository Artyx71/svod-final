import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';

const url = process.env.SVOD_URL ?? 'http://localhost:3000';
const timeout = 45_000;
let browser;

before(async () => {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
});
after(() => browser?.close());

async function withPage(options, run) {
  const page = await browser.newPage({ reducedMotion: 'reduce', ...options });
  page.setDefaultTimeout(timeout);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });
  try {
    await run(page);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

async function visible(page, selector) {
  const element = page.locator(selector);
  await element.waitFor({ state: 'visible' });
  return element;
}

test('Сценарии, история браузера и форма расчёта', { timeout: 120_000 }, () => withPage({}, async page => {
  await page.goto(url);
  await page.waitForFunction(() => document.querySelectorAll('[data-overview-view] canvas').length === 4);
  await page.locator('[data-overview-scenario="0"]').click();
  assert.equal(new URL(page.url()).hash, '#options');
  await visible(page, '[data-hero-canvas] canvas');
  await page.locator('[data-hero-tab="1"]').click();
  assert.equal(await page.locator('#hero-title').textContent(), 'Строю с нуля');
  await page.locator('[data-hero-back]').last().click();
  await page.goBack();
  await visible(page, '#options');
  assert.equal(await page.locator('#hero-title').textContent(), 'Строю с нуля');

  await page.locator('[data-hero-tab="0"]').click();
  await page.locator('[data-hero-open]').click();
  const dialog = await visible(page, '#application[open]');
  assert.equal(await dialog.locator('h2').textContent(), 'Рассчитаем стоимость дома');
  assert.equal(await dialog.locator('[name=stage]:checked').inputValue(), 'project');
  await dialog.locator('[name=name]').fill('Тест');
  await dialog.locator('[name=phone]').fill('123');
  await dialog.locator('[type=submit]').click();
  assert.equal(await dialog.locator('#application-phone-error').textContent(), 'Укажите 10 цифр или номер с кодом +7.');
  await dialog.locator('[name=phone]').fill('+7 999 123-45-67');
  await dialog.locator('[type=submit]').click();
  await visible(page, '.application-result');
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await page.locator(':focus').getAttribute('data-hero-open'), '');
  await page.locator('[data-hero-open]').click();
  assert.equal(await dialog.locator('[name=phone]').inputValue(), '');
}));

test('Мобильная шапка, якорь услуги и политика формы', { timeout: 90_000 }, () => withPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
}, async page => {
  await page.goto(url + '/?header=menu&font=onest#finish');
  const menu = await visible(page, '[data-header-menu]');
  assert.equal(await page.locator('html').getAttribute('data-site-font'), 'onest');
  await page.locator('#service-grid[data-service=finish]').waitFor({ state: 'attached' });
  await menu.focus();
  await page.keyboard.press('Enter');
  await visible(page, '#site-navigation');
  assert.equal(await page.locator(':focus').getAttribute('href'), '#services');
  await page.keyboard.press('Escape');
  await page.locator('#site-navigation').waitFor({ state: 'hidden' });
  await page.locator('[data-service-select=design]').tap();
  assert.equal(await page.locator('#service-design').getAttribute('inert'), null);
  assert.notEqual(await page.locator('#service-finish').getAttribute('inert'), null);
  await page.locator('#service-design [data-application]').tap();
  assert.equal(await (await visible(page, '#application[open] #application-topic')).textContent(), 'Проектирование');
  await page.getByRole('button', { name: 'Закрыть форму' }).tap();
  await page.locator('[data-privacy]').tap();
  await visible(page, '#privacy[open]');
  await page.getByRole('button', { name: 'Закрыть сведения' }).tap();
  await page.locator('#privacy').waitFor({ state: 'hidden' });
}));

test('Прямой маршрут каталога, экскурсии и этапы строительства', { timeout: 180_000 }, () => withPage({}, async page => {
  await page.goto(url + '/#modern-interior');
  await visible(page, '#model-dialog[open][data-interior] canvas');
  assert.equal(await page.locator('#model-name').textContent(), 'Модерн');
  await page.locator('#catalog-exit').click();
  await visible(page, '#stage[aria-busy=false] #canvas-host canvas');
  assert.equal(new URL(page.url()).hash, '#modern-house');
  await page.locator('#model-close').click();
  await page.waitForURL('**/#catalog');
  await page.locator('#catalog-models').scrollIntoViewIfNeeded();
  await visible(page, '.catalog-house[data-project=modern] .catalog-rest');

  await page.locator('#house-construction').evaluate(element => element.scrollIntoView());
  await visible(page, '[data-construction-view] canvas');
  await page.locator('[data-construction-next]').click();
  await page.waitForFunction(() => document.querySelector('.construction-timeline [aria-current=step]')?.textContent === 'Проект');
  await page.locator('[data-construction-skip]').click();
  await visible(page, '#showcase-stage[data-ready] canvas');
  await page.locator('[data-showcase-house=slope]').click();
  await page.waitForFunction(() => !document.querySelector('[data-showcase-tour]').disabled);
  assert.equal(await page.locator('[data-showcase-name]').textContent(), 'Склон');
  await page.locator('[data-showcase-tour]').click();
  await visible(page, '#showcase-dialog[open] canvas');
  await page.locator('[data-showcase-sights] summary').click();
  await page.getByRole('button', { name: 'Кухня', exact: true }).click();
  await page.locator('[data-showcase-exit]').click();
  await visible(page, '.showcase-stage-slot canvas');
}));

test('Анимированная прокрутка и вариант шапки', { timeout: 90_000 }, () => withPage({ reducedMotion: 'no-preference' }, async page => {
  await page.goto(url + '/?header=plan&motion=fade');
  await page.locator('html[data-landing-header=plan].lenis').waitFor({ state: 'attached' });
  assert.equal(await page.locator('.header-contact-label').textContent(), 'Обсудить проект');
  await page.keyboard.press('PageDown');
  await page.waitForFunction(() => window.scrollY > 100);
  await page.locator('#site-navigation').waitFor({ state: 'hidden' });
  await page.locator('.overview-footer a[href="#about"]').click();
  await page.waitForURL(url => url.hash === '#about');
  await page.waitForFunction(() => Math.abs(document.querySelector('#about').getBoundingClientRect().top) < 5);
}));
