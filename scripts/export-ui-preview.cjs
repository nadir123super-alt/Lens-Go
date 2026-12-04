// Reuse only public Supabase URL + anon JWT already embedded in the prior web export.
// Never load .env or print configuration values. No business files are modified.
const { Buffer } = require('node:buffer');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
function walk(dir) { return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]); }
const bundle = walk('dist-ui-preview').filter(f => f.endsWith('.js')).map(f => fs.readFileSync(f, 'utf8')).join('');
const tokens = [...new Set(bundle.match(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g) || [])];
const anon = tokens.find(token => { try { return JSON.parse(Buffer.from(token.split('.')[1], 'base64url')).role === 'anon'; } catch { return false; } });
const urls = bundle.match(/https:\/\/[a-z0-9.-]+(?:\.pages\.dev|\.supabase\.co)/g) || [];
const url = urls.find(s => s.includes('supabase-proxy')) || urls.find(s => s.endsWith('.supabase.co'));
if (!url || !anon) throw new Error('Prior export public configuration unavailable; refusing to load environment files.');
const env = { ...process.env, EXPO_NO_DOTENV: '1', EXPO_PUBLIC_SUPABASE_URL: url, EXPO_PUBLIC_SUPABASE_ANON_KEY: anon };
console.log('Reusing prior export public URL and anon-role key; dotenv disabled; no values logged.');
const result = spawnSync('cmd.exe', ['/d', '/s', '/c', 'npx expo export --platform web --output-dir dist-ui-preview'], { env, stdio: 'inherit' });
process.exitCode = result.status ?? 1;
