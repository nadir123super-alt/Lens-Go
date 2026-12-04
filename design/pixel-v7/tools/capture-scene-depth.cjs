/* global __dirname */
// Standalone file-only visual inspection. Own headless process; no app auth or services.
const { chromium } = require('C:/Users/Lenovo/Documents/Codex/2026-11-25/yue/work/browser/node_modules/playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
(async () => {
 const root=path.resolve(__dirname,'..'), out=path.join(root,'scene-depth-verification'); fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try {
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1}); const report={externalRequests:[],errors:[],layouts:[]};
  page.on('pageerror',e=>report.errors.push(e.message));
  await page.route('**/*',r=>{if(/^https?:/.test(r.request().url())){report.externalRequests.push(r.request().url());return r.abort();}return r.continue();});
  for(const width of [360,390]) for(const view of ['b']) {
   await page.setViewportSize({width,height:844}); await page.goto(pathToFileURL(path.join(root,'index.html')).href+`?view=${view}&phone=1`);
   await page.evaluate(async()=>{await document.fonts.ready; await Promise.all([...document.images].map(i=>i.decode()));});
   await page.screenshot({path:path.join(out,`scene-${view}-${width}.png`)});
   const layout=await page.evaluate(()=>({width:innerWidth,documentWidth:document.documentElement.scrollWidth,brokenImages:[...document.images].filter(i=>!i.naturalWidth).length,toolsVisible:[...document.querySelectorAll('.tool-grid button')].every(e=>e.getBoundingClientRect().bottom<=document.querySelector('.bottom-nav').getBoundingClientRect().top),hint:document.querySelector('.profile-hint')?.getBoundingClientRect().toJSON()}));
   const scene = await page.locator('.home.b .hero .scene').boundingBox();
   assert.equal(scene.width,352); assert.equal(scene.height,224);
   assert.equal(layout.width,layout.documentWidth); assert.equal(layout.brokenImages,0); if(view==='b')assert.ok(layout.toolsVisible); report.layouts.push({view,...layout,scene});
  }
  await page.setViewportSize({width:704,height:448}); await page.goto(pathToFileURL(path.join(root,'assets/cottage.svg')).href); await page.screenshot({path:path.join(out,'scene-4x.png')});
  assert.deepEqual(report.errors,[]); assert.deepEqual(report.externalRequests,[]);
  fs.writeFileSync(path.join(out,'render-report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
