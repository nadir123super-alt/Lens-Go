"""Offline scoped checkpoint; never reads environment files."""
from pathlib import Path
import hashlib, json, shutil, datetime

dest = Path('.local-ui-backups') / ('quality-reset-stage2-' + datetime.datetime.now().strftime('%Y%m%d-%H%M%S'))
paths = set()
for scope in ['components/pixel', 'design/pixel-v7', 'dist-ui-preview']:
    paths.update(p for p in Path(scope).rglob('*') if p.is_file())
paths.update(p for p in Path('scripts').glob('*') if p.is_file() and any(k in p.name for k in ['pixel', 'contrast', 'export-ui', 'quality-reset']))
paths.add(Path('docs/PIXEL_THEME_GUIDE.md'))
rows = []
for p in sorted(paths):
    if not p.exists():
        continue
    target = Path('\\\\?\\' + str((dest / 'tree' / p).resolve()))
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(p, target)
    rows.append({'path': p.as_posix(), 'sha256': hashlib.sha256(p.read_bytes()).hexdigest()})
protected = []
for scope in ['app', 'services', 'components/macaron', 'components/ui', 'constants', 'hooks']:
    for p in Path(scope).rglob('*'):
        if p.is_file():
            protected.append({'path': p.as_posix(), 'sha256': hashlib.sha256(p.read_bytes()).hexdigest()})
(dest / 'manifest.json').write_text(json.dumps({'files': rows, 'protected': protected}, indent=2), encoding='utf-8')
Path('design/pixel-v7/quality-reset-verification/stage2-backup.json').write_text(json.dumps({'backup': dest.as_posix(), 'files': len(rows), 'protected': len(protected)}, indent=2), encoding='utf-8')
print(dest.as_posix(), len(rows), len(protected))
