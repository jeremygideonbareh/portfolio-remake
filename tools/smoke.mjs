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
    await ready('.identity');
    await page.waitForFunction(() => document.querySelector('.subject img')?.naturalWidth > 0);
    assert.equal(await page.locator('.disc').evaluate(el => getComputedStyle(el).animationName), 'sunrise');
    await click('[data-music]');
    await page.waitForSelector('[data-music][aria-pressed=true]');
    await click('[data-light]');
    await page.waitForSelector('.ridge.night');
    await click('.discover');
    await page.waitForURL('**/#selected');
    await ready('#selected');
    assert.equal(await page.locator('.highlights').count(),0);
    await click('.highlights-link');
    await page.waitForURL('**/selected-work/');
    await ready('#highlights');
    assert.equal(await page.locator('[data-music]').getAttribute('aria-pressed'),'true');
    await click('[data-music]');
    await page.waitForSelector('[data-music][aria-pressed=false]');
    for(let i=0;i<4;i++){
      await page.locator('.scene-list button').nth(i).click();
      await page.waitForSelector('.exhibit[data-scene="'+i+'"]');
      const art = page.locator('.scene-'+i+' .scene-art');
      await art.click();
      assert.equal(await art.getAttribute('aria-pressed'),'true');
      await art.click();
    }
    await click('.exhibit-bar a');
    await page.waitForURL('**/#selected');
    await ready('#selected');
    const dial = page.locator('.dial');
    await page.waitForSelector('.crate-stage.has-crate-gl');
    await page.waitForSelector('.has-depth .wheel-gl', { state: 'attached' });
    const stage=page.locator('.spin-stage');
    // Pull record 00 (All 59) out of the wooden crate into the fullscreen 3D vinyl wheel
    await click('[data-pull-record]');
    await stage.waitFor({state:'visible'});
    const beforeSpin=await page.evaluate(()=>scrollY);
    await page.mouse.move(width/2,height/2);
    await page.mouse.wheel(0,200);
    await page.waitForSelector('.spin-stage .dial[aria-valuenow="3"]');
    assert.equal(await page.evaluate(()=>scrollY),beforeSpin);
    await stage.waitFor({state:'hidden'});
    await page.waitForSelector('.orbital[data-mode="docked"]');
    await page.waitForSelector('.screen[href*="meghalaya-mun"]');
    // Test returning to crate and pulling a category EP (06 Apps & games)
    await click('[data-return-crate]');
    await page.waitForSelector('.orbital[data-mode="crate"]');
    await page.locator('[data-dot-index="6"]').click();
    await click('[data-pull-record]');
    await stage.waitFor({state:'visible'});
    assert.equal(await dial.getAttribute('aria-valuemax'), String(WORK.filter(w=>w.cat==='app').length));
    await click('[data-back-crate]');
    await stage.waitFor({state:'hidden'});
    await page.waitForSelector('.orbital[data-mode="crate"]');
    // Pull 00 All 59 back out and land on track 3 to verify docked wheel & archive checks
    await page.locator('[data-dot-index="0"]').click();
    await click('[data-pull-record]');
    await stage.waitFor({state:'visible'});
    await page.keyboard.press('ArrowRight');
    await page.waitForSelector('.spin-stage .dial[aria-valuenow="4"]');
    await page.keyboard.press('Escape');
    await stage.waitFor({state:'hidden'});
    assert.equal(await dial.getAttribute('aria-valuenow'),'3');
    await dial.press('Home');
    await click('[data-format=phone]');
    await page.waitForFunction(() => {
      const strip=document.querySelector('.strip');
      return strip.complete && strip.naturalWidth && strip.src.endsWith('pariat-decors-m.webp');
    });
    const phone=await page.locator('.screen').evaluate(el=>({width:el.offsetWidth,height:el.offsetHeight}));
    assert.ok(Math.abs(phone.width/phone.height-390/844)<.01);
    await click('[data-format=desktop]');
    await page.waitForSelector('.strip',{state:'hidden'});
    assert.equal(await dial.locator('.ray').count(),WORK.length);
    await click('[data-clicks]');
    assert.equal(await page.locator('[data-clicks]').getAttribute('aria-pressed'),'false');
    const destinations = await page.evaluate(() => {
      const dial = document.querySelector('.dial');
      return Array.from(dial.querySelectorAll('.ray'), () => {
        const path = document.querySelector('.screen').pathname;
        dial.dispatchEvent(new KeyboardEvent('keydown',{ key:'ArrowRight' }));
        return path.split('/').at(-2);
      });
    });
    assert.deepEqual(destinations.sort(), WORK.map(w=>w.repo).sort());
    await click('[data-clicks]');
    await dial.press('End');
    assert.equal(await dial.getAttribute('aria-valuenow'),String(WORK.length));
    await dial.press('ArrowRight');
    assert.equal(await dial.getAttribute('aria-valuenow'),'1');
    await click('[data-next]');
    await page.waitForSelector('.screen[href*="gntportraits"]');
    await click('[data-next]');
    await page.waitForSelector('.screen[href*="meghalaya-mun"]');
    await click('[data-play]');
    await page.waitForFunction(() => document.querySelector('.strip').naturalWidth > 0 && Number(document.querySelector('[data-scrub]').value) > 5);
    await click('[data-play]');
    await page.locator('[data-scrub]').press('End');
    assert.equal(await page.locator('[data-scrub]').inputValue(), '1000');
    await click('[data-format=phone]');
    await page.waitForFunction(() => document.querySelector('.strip').src.endsWith('meghalaya-mun-m.webp'));
    assert.equal(await page.locator('[data-scrub]').inputValue(), '1000');
    await click('[data-format=desktop]');
    await page.waitForFunction(() => document.querySelector('.strip').src.endsWith('meghalaya-mun-d.webp'));
    await click('[data-forward]');
    assert.equal(await page.locator('.leaf h3').innerText().then(t=>t.toLowerCase()), 'brief');
    await click('[data-open-builder]');
    await page.waitForSelector('#builder-dialog[open]');
    await click('[data-close-builder]');
    await page.waitForSelector('#builder-dialog', {state:'hidden'});
    await click('.questions summary');
    await page.waitForSelector('.questions details[open] p');
    await page.evaluate(()=>document.querySelector('.earth').scrollIntoView());
    await page.waitForSelector('.earth-stage.ready');
    await click('[data-fly]');
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('.arrival')).opacity==='1');
    await click('[data-fly]');
    await page.waitForFunction(()=>Number(getComputedStyle(document.querySelector('.earth-intro')).opacity)>.96);
    await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
    await ready('.closing .khasi .near');
    await click('.work-link');
    await ready('[data-work-grid]');
    assert.equal(await page.locator('article.work-card').count(), WORK.length);
    await click('[data-layout=list]');
    await page.locator('[data-search]').fill('mynsera');
    assert.equal(await page.locator('article.work-card').count(),1);
    await page.locator('[data-search]').fill('');
    await click('[data-layout=grid]');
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
