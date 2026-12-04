// Real Expo export only. Fresh unauthenticated context; never fake session/data.
const { chromium } = require('C:/Users/Lenovo/Documents/Codex/2026-11-25/yue/work/browser/node_modules/playwright');
const fs = require('node:fs');
// Do not use a timeout as evidence of readiness: require the real form and a stable layout.
async function waitForForm(page, route) {
  await page.waitForURL(url => url.pathname === '/' + route, { timeout: 20000 });
  await page.getByPlaceholder('请输入邮箱', { exact: true }).waitFor({ state: 'visible', timeout: 20000 });
  await page.getByPlaceholder(route === 'login' ? '请输入密码' : '请设置密码（至少8位）', { exact: true }).waitFor({ state: 'visible', timeout: 20000 });
  await page.getByText(route === 'login' ? '密码登录' : '注册', { exact: true }).first().waitFor({ state: 'visible', timeout: 20000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => {
    const text = document.body.innerText;
    return !/正在验证身份|正在验证|正在启动|启动中/.test(text) && document.querySelectorAll('input').length >= 2;
  }, undefined, { timeout: 20000 });
  let previous = '', stable = 0;
  for (let attempt = 0; attempt < 40; attempt++) {
    const current = await page.locator('input').evaluateAll(nodes => JSON.stringify(nodes.map(n => { const r = n.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })));
    stable = current === previous ? stable + 1 : 0;
    if (stable >= 3) return;
    previous = current;
    await page.waitForTimeout(150);
  }
  throw new Error('Actual form layout did not stabilize; no screenshot saved');
}
(async () => {
  const out = 'design/pixel-v7/native-verification'; fs.mkdirSync(out, { recursive: true });
  console.log('Launching isolated local Chrome');
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, timeout: 20000 });
  console.log('Chrome ready');
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const report = { source: 'real Expo Web export; fresh unauthenticated context; no prototype', screenshots: [], pages: [], pageErrors: [], blockedExternalRequests: 0 };
  const page = await context.newPage();
  page.on('pageerror', () => report.pageErrors.push('Runtime error occurred; message suppressed to avoid configuration leakage'));
  await page.route('**/*', r => { if (!r.request().url().startsWith('http://127.0.0.1:8083') && /^https?:/.test(r.request().url())) { report.blockedExternalRequests++; return r.abort(); } return r.continue(); });
  await page.goto('http://127.0.0.1:8083/login', { waitUntil: 'domcontentloaded', timeout: 20000 });
  console.log('Login document loaded');
  await waitForForm(page, 'login');
  const pixelOption = page.getByRole('button', { name: '第七版 · 拾词小屋', exact: true });
  await pixelOption.waitFor({ timeout: 10000 });
  await pixelOption.click();
  await page.waitForFunction(() => localStorage.getItem('@lensgo/appearance/v1') === 'pixel');
  await waitForForm(page, 'login');
  for (const width of [390, 360]) {
    await page.setViewportSize({ width, height: 844 });
    for (const route of ['login', 'register']) {
      await page.goto('http://127.0.0.1:8083/' + route, { waitUntil: 'domcontentloaded' });
      await waitForForm(page, route);
      const file = `${out}/app-pixel-${route}-${width}x844.png`; await page.screenshot({ path: file }); report.screenshots.push(file);
      report.pages.push(await page.evaluate(({ route, width }) => ({ route, width, actualPath: location.pathname, documentWidth: document.documentElement.scrollWidth, persistedPixel: localStorage.getItem('@lensgo/appearance/v1') === 'pixel', inputCount: document.querySelectorAll('input').length, svgCount: document.querySelectorAll('svg').length }), { route, width }));
    }
  }
  await page.goto('http://127.0.0.1:8083/');
  await waitForForm(page, 'login');
  report.protectedHome = { actualPath: new URL(page.url()).pathname, loginVisible: await page.getByText('密码登录', { exact: true }).first().isVisible() };
  report.bundleFiles = await page.locator('script[src]').evaluateAll(nodes => nodes.map(node => new URL(node.src).pathname));
  if (report.pageErrors.length || report.pages.some(p => !p.persistedPixel || p.documentWidth > p.width || p.actualPath !== '/' + p.route)) throw new Error('Screenshot verification assertions failed');
  if (report.protectedHome.actualPath !== '/login' || !report.protectedHome.loginVisible) throw new Error('Unauthenticated home redirect assertion failed');
  await page.screenshot({ path: out + '/app-unauthenticated-home-redirect.png' });
  fs.writeFileSync(out + '/report.json', JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2)); await browser.close();
})().catch(e => { console.error('Local app capture failed:', e.name, String(e.message).slice(0, 500).replace(/eyJ\S+/g, '[redacted]')); process.exit(1); });
