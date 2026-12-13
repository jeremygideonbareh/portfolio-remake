// Run against a local Vite preview or a deployed, static build. Never submits forms.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { WORK } from '../src/config.js';

const url = process.argv[2] || 'http://127.0.0.1:4173/';
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
try {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const mobile = width < 992;
    const page = await browser.newPage({
      viewport: { width, height }, hasTouch: mobile, reducedMotion: 'reduce',
    });
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => {
      if (r.status() >= 400 && new URL(r.url()).origin === new URL(url).origin) errors.push(r.url());
    });
    const click = selector => page.locator(selector).first().click();
    const ready = async selector => {
      await page.waitForSelector(selector);
      await page.waitForSelector('.page-wipe', { state: 'hidden' });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    };
    await page.goto(url, {waitUntil:'domcontentloaded'});
    await page.waitForSelector('[data-preloader]', {state:'detached'});
    await ready('.cover-name');
    await page.waitForFunction(() => document.querySelector('.photo-track img')?.naturalWidth > 0);
    assert.equal(await page.locator('.spark').evaluate(el => getComputedStyle(el).animationName), 'spin');
    const slide = page.locator('.sheet:not([inert])');
    const initial = await slide.getAttribute('href');
    await click('[aria-label="Next project"]');
    await page.waitForFunction(first => document.querySelector('.sheet:not([inert])')?.getAttribute('href') !== first, initial);
    await click('.explore');
    await page.waitForURL('**/#studio');
    await ready('#studio');
    await click('[data-tab-trigger=night]');
    await page.waitForSelector('[data-tab-trigger=night][aria-pressed=true]');
    await page.evaluate(() => window.scrollTo(0,0));
    await click('.work-link');
    await ready('[data-work-grid]');
    assert.equal(await page.locator('article.work-card').count(), WORK.length);
    if (mobile) {
      await page.locator('[data-category]').selectOption({index:1});
      await page.waitForURL('**/work/?type=*');
      await click('[data-work-reset]');
    }
    await click('[data-work-status=live]');
    const live = WORK.filter(w => !w.concept).length;
    await page.waitForFunction(n => document.querySelectorAll('article.work-card').length === n, live);
    await click('.work-card a');
    await ready('[data-proj-frame]');
    await click('[data-device-btn=phone]');
    await page.waitForSelector('[data-proj-frame].is-phone');
    await page.goBack();
    await ready('[data-work-grid]');
    if (mobile) await click('[data-modal-menu-btn]');
    await click(mobile ? '#mobile-menu [data-motion-toggle]' : '.nav-motion');
    await page.waitForSelector('html.reduced');
    assert.equal(await page.evaluate(() => localStorage.motion), 'off');
    assert.deepEqual(errors, []);
    console.log(width, 'passed', page.url());
    await page.close();
  }
} finally {
  await browser.close();
}
