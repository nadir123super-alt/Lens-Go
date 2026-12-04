// Public loopback resources only. Never print configuration or bundle contents.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const routes = ['/', '/login', '/register', '/search', '/word-detail', '/vocabulary', '/practice', '/ai-conversation', '/camera', '/achievements', '/evaluation-summary', '/oral-history', '/oral-history-detail', '/settings', '/settings-detail', '/bind-email', '/bind-phone', '/bind-wechat', '/edit-nickname', '/modal'];
(async () => {
 const base = 'http://127.0.0.1:8083';
 let html;
 for (const route of routes) {
  const response = await fetch(base + route);
  assert.equal(response.status, 200, route);
  const body = await response.text();
  assert.ok(body.includes('<html'), route + ': HTML shell missing');
  if (route === '/login') html = body;
 }
 const scripts = [...html.matchAll(/src="([^"]+\.js)"/g)].map(m => m[1]);
 assert.ok(scripts.length > 0);
 const has = (bundle, marker) => bundle.replace(/\\u([0-9a-f]{4})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16))).replace(/\\x([0-9a-f]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16))).includes(marker);
 let combined = '';
 for (const script of scripts) {
  const res = await fetch(new URL(script, base));
  assert.equal(res.status, 200);
  const bundle = await res.text();
  assert.equal(bundle, fs.readFileSync('dist-ui-preview/' + script.replace(/^\//, ''), 'utf8'), 'HTTP bundle differs from disk');
  combined += bundle;
 }
 for (const token of ['#F5F3FA', '#7050AE', '#DDF3EB', '#343044', '#394D75', '#425B85', '#637FAE', '#F6DD65', '#A64B20', '#E89B60', '#743411']) assert.ok(combined.includes(token), 'Missing fifth-round color');
 for (const marker of ['第六版 · 马卡龙', '第五版 · 雾蓝探索', '经典原版', '原创软陶物件', '雾蓝探索', 'misty-explorer-artwork-v5', '继续你的探索', '关闭成就详情', '关于 Lens Go']) assert.ok(has(combined, marker), 'Missing fifth-round component marker: '+marker);
 console.log(`PASS: ${routes.length} routes HTTP 200; entry assets identical to disk; sixth-round palette, clay objects, three appearance choices and retained fifth-round resources found. HTTP shell checks do not imply authenticated screenshots or device acceptance.`);
})().catch(error => { console.error(error.message); process.exitCode = 1; });
