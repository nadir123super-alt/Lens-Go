// Final local-export evidence and append-only documentation for this isolated art round.
const { Buffer } = require('node:buffer');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const out = 'design/pixel-v7/scene-depth-verification';
(async () => {
  const response = await fetch('http://127.0.0.1:8083');
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.equal(html, fs.readFileSync('dist-ui-preview/index.html', 'utf8'));
  const entry = html.match(/_expo\/static\/js\/web\/entry-[a-f0-9]+\.js/)[0];
  const bundle = await fetch('http://127.0.0.1:8083/' + entry);
  const bytes = Buffer.from(await bundle.arrayBuffer());
  assert.equal(bundle.status, 200);
  assert.ok(bytes.equals(fs.readFileSync('dist-ui-preview/' + entry)));
  const report = { method: 'scripts/export-ui-preview.cjs only; dotenv disabled; no values logged', status: 200, indexMatchesExport: true, entry, entryMatchesExport: true, entrySha256: crypto.createHash('sha256').update(bytes).digest('hex'), serverRestarted: false, realAppCaptureStarted: false };
  fs.writeFileSync(out + '/export-report.json', JSON.stringify(report, null, 2));
  const heading = '## 2026-12-03 原创猫咪观察室：空间深度返工';
  const section = '\n\n' + heading + '\n\n' + [
    '本节为最新场景规范，取代此前正面横窗/直线桌构图描述；此前完成记录仅作历史。已实际查看三张场景参考板及植物详情，仅学习空间/材质，不复制参考图，不新增联网浏览。',
    'Canonical：design/pixel-v7/tools/refine-art.py 的 depth_scene；Pillow 整数176×112平涂，按行合并同色段输出硬边SVG矩形；无位图嵌入、渐变、模糊。运行 generate-pixel-art 同步 cottage.svg 和 PixelAssets，draw/refine 两入口均不会退回旧景。生成依赖为现有Python/Pillow，无新增安装。',
    '双墙转角、厚木地板与桌面/侧面/桌腿建立三空间面；4:1阶梯地面轴。左后书架有纸页/书脊/电台，右后冷青采光窗，中景相机/展开手帐/茶杯，右前簇叶陶盆，前景地毯旁橘白猫。四层为窗外→墙书架→桌植物→猫地板。木材蜂蜜受光/固有色/灰栗冷影，植物三色簇，不随机铺条纹。',
    '猫保留独立orange-white-cat标记、36px宽、尖耳圆脸短爪奶白胸腹橘斑弯尾；本轮未改猫本体，首页和登录/注册仍共用。场景展示352×224。室内轮廓接近全画布，顶部与边缘留呼吸。',
    '仅应用资产PixelAssets变化；137个受保护应用/业务源码逐字节不变，包括PixelArtwork、真实头像、昵称/提示同一右侧flex:1左对齐分组、21页、服务、录音事件、WordBlocks、6导航、动作浅底和锁定卡。原型app.js/refinements.css只同步既有分组与整数场景展示，不改认证。原型昵称/统计和头像占位只是演示，不是真实账号证据。',
    '前置备份.local-ui-backups/scene-depth-2026-12-03：30文件逐项SHA-256及137受保护源码基线；旧备份和全部原有未提交内容保留。scope-and-backup.json记录manifest哈希、精确变化前后哈希。',
    '通过：verify-pixel-reproducible（38输出两完整生成链哈希不变）、verify-pixel-theme（220历史备份/业务/六导航等）、verify-ui-theme、verify-pixel-cat（真实PIXEL 12色对最低5.06:1）、verify-ui-contrast（旧主题）、tsc --noEmit、范围eslint（PixelArtwork/PixelAssets/PixelPrimitives）、verify-scene-depth（30备份及137受保护源码）。现有Git LF/CRLF提示不是校验失败。',
    '证据：scene-depth-verification/scene-4x.png、scene-b-360.png、scene-b-390.png，均实际read_file看图；墙/地板/家具厚度清楚、猫脸可辨、物件有承托、窗光统一。render-report.json：两个宽度无横溢、场景352×224、零缺图/脚本错误/外网请求、工具可见。仅本地原型，不是认证后真实应用、Android或真机验收；最终真实应用隔离截图由用户负责。',
    '仅由scripts/export-ui-preview.cjs导出更新既有8083，禁读dotenv且不输出配置值；HTTP 200，首页和新entry包逐字节等于本地导出。entry：' + entry + '。未重启服务、未停止已有Chrome或两个旧截图进程，未新跑真实app截图；无commit/push/OTA/发布/APK/云构建。',
    '完整精确文件及哈希见scene-depth-verification/changed-files.json；备份报告scope-and-backup.json，导出报告export-report.json。'
  ].join('\n\n') + '\n';
  for (const file of ['design/pixel-v7/VISUAL-SPEC.md', 'design/pixel-v7/README.md', 'docs/PIXEL_THEME_GUIDE.md']) {
    const text = fs.readFileSync(file, 'utf8');
    if (!text.includes(heading)) fs.appendFileSync(file, section);
  }
  console.log('PASS: existing 8083 index + new bundle byte-identical; append-only specs/guide updated.');
  console.log(JSON.stringify(report, null, 2));
})().catch(error => { console.error(error); process.exitCode = 1; });
