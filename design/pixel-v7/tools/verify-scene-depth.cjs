// Narrow scene-only audit. Never reads environment/configuration or changes business code.
const fs = require('node:fs');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const out = 'design/pixel-v7/scene-depth-verification';
const backup = '.local-ui-backups/scene-depth-2026-12-03';
const hash = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const manifest = JSON.parse(fs.readFileSync(backup + '/manifest.json', 'utf8'));
for (const f of manifest.files) assert.equal(hash(backup + '/tree/' + f.path), f.sha256, 'Backup integrity: ' + f.path);
for (const [f, sha] of Object.entries(manifest.protected)) assert.equal(hash(f), sha, 'Scene must not alter: ' + f);
const svg = fs.readFileSync('design/pixel-v7/assets/cottage.svg', 'utf8');
assert.ok(svg.includes('id="cutaway-study-room" data-grid="176x112" data-axis="4:1"'));
assert.ok(svg.includes('id="orange-white-cat" data-width="36"'));
assert.ok(svg.includes('translate(75 70)'));
assert.ok(!/image|filter|gradient/.test(svg));
const changed = manifest.files.filter(f => hash(f.path) !== f.sha256).map(f => ({ path: f.path, before: f.sha256, after: hash(f.path) }));
const report = { backup, manifestSha256: hash(backup + '/manifest.json'), backupFiles: manifest.files.length, protectedFiles: Object.keys(manifest.protected).length, protectedByteIdentical: true, changedExistingFiles: changed, scene: { grid: [176,112], display: [352,224], axis: '4:1', catWidth: 36, semanticLayers: ['outside-window','walls-bookcase','desk-plants','cat-floor'] }, scope: 'Local prototype and source checks only, not authenticated application or Android device evidence' };
fs.writeFileSync(out + '/scope-and-backup.json', JSON.stringify(report, null, 2));
console.log('PASS: ' + manifest.files.length + ' backup hashes, ' + report.protectedFiles + ' protected source files byte-identical; scene-only contract retained.');
