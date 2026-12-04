"""Offline documentation and scoped hash inventory; no generation, export or network."""
from pathlib import Path
import hashlib
import json

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'design/pixel-v7/quality-reset-verification'
BACKUP = '.local-ui-backups/quality-reset-stage2-20261203-145913'

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

section = '''

## 2026-12-03 薄荷像素质量重置阶段 2–5（当前规范）

本节取代上文历史的 176×112 场景、36px 猫、旧色板及运行时字体图标说明；历史记录与全部旧备份保留。已按父代理审阅稿接入，不代表用户认可最终审美。

### 当前资产、组件与生成契约

- [主生成器](../design/pixel-v7/tools/quality-art.py) 使用项目相对路径生成 144×160 小屋，显示 288×320，不压扁，页面允许滚动。[旧 refine 入口](../design/pixel-v7/tools/refine-art.py) 和 [draw 入口](../design/pixel-v7/tools/draw.py) 均进入当前生成链，不再回退旧景。
- 睁眼趴猫取自 [用户选猫源](../design/pixel-v7/references/user-quality-target/cat-2.png)，画布实际 34×28。[正式选猫](../design/pixel-v7/quality-reset-verification/refined-study/cat-selected-34.png) 与保留的旧 32 命名兼容文件均是该尺寸；不使用 front 研究稿。首页及登录/注册共用同一猫，独立插图显示 68×56。
- [真实色板边界](../components/pixel/PixelPrimitives.tsx)：background #F2F7F2、surface/white #FFFEF8、ink #283F3A、muted #566B62、primary #27685F、primaryEdge #1E514A、leaf #D8EEE4、outline #A8C0B2、wood #BBA17F。正文按真实语义前景/背景检查，不以装饰图颜色代替。
- [图标组件](../components/pixel/PixelArtwork.tsx) 使用彩色主资产与 [287 种离线像素语义字典](../components/pixel/pixel-glyph-paths.json)，无运行时字体图标回退。未知键为问号帮助符号，不借星星替代；混合字体图标导入也经像素边界，收藏实心/空心不同。次要图标为 16/32、大图为 64 整数像素；保留原布局间距。离线重建使用 [相对路径 builder](../scripts/build-pixel-glyphs.py)。
- 首页统计基于真实样式键定点生成：图标底 32、数字 22、标签 14、内距 10；真实头像 48，右侧昵称/提示保持 flex:1 左对齐分组。卡片、按钮、输入采用直角薄边及局部硬影，而非全页粗边与模糊影。
- 仅像素主标签页、标签栏及登录/注册为最大 480 居中阅读列，不改根认证或其他主题。全部 21 屏与 3 共享组件仍由 [页面适配器](../scripts/pixel-baseline.cjs) 生成，禁止手改生成屏。六导航、跟读包装/成绩、逐词组件、录音事件、锁定卡文字、浅底动作图标保留。
- [一次性迁移记录](../scripts/quality-reset-integrate.py) 不是可重复生成入口，禁止再次执行；日常修改应改上述正式生成器及适配器。

### 备份、精确清单与检查

阶段 2 前置备份 248 文件与 92 受保护文件：[备份指针](../design/pixel-v7/quality-reset-verification/stage2-backup.json)。另保留 [主代理最终图标修正前快照](../.local-ui-backups/mint-visual-review-final/manifest.json) 和原始 220 文件备份。新 [精确变更清单](../design/pixel-v7/quality-reset-verification/changed-files.json) 以阶段 2 快照逐项比较 SHA256，新增文件单列；不把整个工作区既有未提交差异算作本轮。

- 类型检查通过；范围静态检查 0 errors、62 warnings，主要为生成屏继承的未使用项、导入及原业务 Hook 依赖；未为消警告改业务。
- [主题与业务保护日志](../design/pixel-v7/quality-reset-verification/theme-check.log)：原 220 文件备份、92 受保护文件、21+3 确定性、原主题、六导航、跟读包装、逐词组件及录音事件检查通过；混合图标导入、大图和收藏状态保护保留。
- [质量结果](../design/pixel-v7/quality-reset-verification/quality-checks.json)：485 个猫不透明像素与源精确一致，正式 SVG 独立栅格化与 PNG 完全一致；真实色板 12 组语义色对最低 4.70:1，均至少 4.5。
- [可复现日志](../design/pixel-v7/quality-reset-verification/reproducible.log)：50 项完整输出在主生成器、draw、refine 三入口完整链重跑后哈希一致。日志尾部历史措辞“both”指代不准确，实际循环覆盖三个入口。

### 最终导出与视觉证据边界

主代理报告已仅通过 [安全导出脚本](../scripts/export-ui-preview.cjs) 更新既有 8083，最终入口为 [当前 bundle](../dist-ui-preview/_expo/static/js/web/entry-508b067d4ae61ae053129813a4effb35.js)。收尾未重复导出、截图或启动服务；未读取环境文件或输出配置值。

主代理报告：匿名登录/注册 360/390 检查通过，但使用前一次 bundle，最后定点补丁不涉及这些页面功能。最终隔离真实组件首页、成就、生词本、通话、设置在 360/390 无运行时错误或横向溢出，首页动作色实际为 rgb(39,104,95)，场景 288×320，跟读入口保留六导航；1200 宽视窗实际阅读列为 480。隔离采用明确示例数据，不是真实账号、业务 E2E 或安卓真机验收。截图由主代理执行和保管，收尾代理没有亲自拍摄或重新审图，不用旧原型冒充当前应用证据。

相机、真实录音/评分、通话、真实成就与账号链路、原生键盘/安全区等仍需授权账户和设备逐状态验收。最终审美仍待用户确认。未停止既有截图进程、浏览器或服务；未提交、推送、发布、OTA、APK 或云构建。
'''

guide = ROOT / 'docs/PIXEL_THEME_GUIDE.md'
if '## 2026-12-03 薄荷像素质量重置阶段 2–5（当前规范）' not in guide.read_text(encoding='utf-8'):
    with guide.open('a', encoding='utf-8') as f:
        f.write(section)
readme = ROOT / 'design/pixel-v7/README.md'
marker = '## 2026-12-03 薄荷质量重置（当前）'
if marker not in readme.read_text(encoding='utf-8'):
    with readme.open('a', encoding='utf-8') as f:
        f.write('\n\n' + marker + '\n\n此前 176×112 / 36px 猫及旧色板内容均为历史。当前场景原生 144×160、展示 288×320；睁眼趴猫实际 34×28，与用户源逐像素一致，登录/注册共用，不使用 front 研究稿。\n\n正式入口为 [quality-art](tools/quality-art.py)，[draw](tools/draw.py) 与 [refine](tools/refine-art.py) 均转入当前链；次要图标由 [相对路径离线 builder](../../scripts/build-pixel-glyphs.py) 重建 287 语义字典。不要重跑一次性迁移脚本。原型只是示例，不代表真实账户；主代理完成的隔离组件检查也不是业务 E2E 或真机验收。\n\n当前色板、生成规则、备份、完整检查和最终导出边界见 [最新接入记录](../../docs/PIXEL_THEME_GUIDE.md)；本轮 [精确哈希清单](quality-reset-verification/changed-files.json) 以阶段 2 前置备份为准，不覆盖旧历史记录。用户最终审美尚未确认。\n')

manifest = json.loads((ROOT / BACKUP / 'manifest.json').read_text(encoding='utf-8'))
before = {r['path']: r['sha256'] for r in manifest['files']}
paths = set(before)
for scope in ['components/pixel', 'design/pixel-v7', 'dist-ui-preview']:
    paths.update(p.relative_to(ROOT).as_posix() for p in (ROOT / scope).rglob('*') if p.is_file())
paths.update(p.relative_to(ROOT).as_posix() for p in (ROOT / 'scripts').glob('*') if p.is_file() and any(k in p.name for k in ['pixel', 'contrast', 'export-ui', 'quality-reset']))
paths.add('docs/PIXEL_THEME_GUIDE.md')
excluded = {'design/pixel-v7/quality-reset-verification/changed-files.json'}
changes = []
for name in sorted(paths - excluded):
    p = ROOT / name
    after = digest(p) if p.is_file() else None
    if before.get(name) != after:
        changes.append({'path': name, 'status': 'added' if name not in before else 'removed' if after is None else 'modified', 'beforeSha256': before.get(name), 'afterSha256': after})
protected = all(digest(ROOT / r['path']) == r['sha256'] for r in manifest['protected'])
assert protected, 'Protected source changed'
result = {'baseline': BACKUP + '/manifest.json', 'baselineManifestSha256': digest(ROOT / BACKUP / 'manifest.json'), 'protectedFilesUnchanged': len(manifest['protected']), 'scope': 'Stage-2 scoped checkpoint comparison, not complete git diff. Includes generated evidence and final export reported by parent agent.', 'selfExcluded': sorted(excluded), 'changes': changes}
(OUT / 'changed-files.json').write_text(json.dumps(result, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
print('Documentation current; scoped changed files:', len(changes), '; protected unchanged:', len(manifest['protected']))
