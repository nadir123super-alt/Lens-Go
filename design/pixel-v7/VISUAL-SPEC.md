# 晴日橘白猫小屋 · pixel 视觉规范

## 方向与边界

保留白天窗边小屋，原创重画，不复制参考图。只改变 pixel 展示与生成链，不改变业务或其他主题。参考已在本地阅读，未联网。

## 当前色彩角色

|角色|色值|
|---|---|
|页面 / 内容面|#F8F2E8 / #FFF9EF|
|正文 / 辅助|#493A35 / #695C52|
|森林绿动作 / 暗边|#40634F / #2D4B3A|
|浅叶面|#DDE7D6|
|蜂蜜木 / 木阴影|#D79A5F / #7A4B36|
|玻璃 / 天空|#B7D6CB / #DCEBE5|
|远 / 中 / 近叶|#B2C9BF / #7E9F8A / #40634F|
|猫橘斑 / 橘影 / 奶白|#D78A47 / #A65F35 / #FFF3DB|

正文、辅助和动作绿在页面/内容面/叶面，加浅字在动作/暗边/错误底的12组实际语义对比度均至少4.5，实测最小5.06。验证读取真实原生色板而非维护另一份假色对。

## 原创像素资产

[小屋](assets/cottage.svg)保留176×112原始网格、352×224展示。360宽只裁外围，不缩放像素网格。奶油墙上为大块硬边窗光；厚木窗框、冷灰绿三层窗景、水蓝玻璃、两级亚麻窗帘、细叶植物、桌边接触阴影和向右下的猫落影分明。桌面只留一条有意义的拼板缝，不堆平行碎线。

[橘白猫](assets/mascot.svg)保留38×40画布，实际轮廓36原始像素宽。尖耳、圆颊、奶白胸腹、两只短前爪、后脚、橘斑和弯尾；无触角、人形身体或 emoji。首页与登录/注册专属插图共用同一猫源，原品牌组件及真实头像不变。

[绘图入口](tools/draw.py)与[精绘入口](tools/refine-art.py)均生成同一最终资产；原生资产生成先运行精绘，再转换SVG。无需旧生成后补救；反复运行不恢复怪物，不重新裁切照片。38项资产与原生输出可复现记录见[哈希](cat-verification/reproducible.json)。

## 组件与排版

辅助文字至少14，触达至少44。主按钮52，左上硬高光、右下暗边，无渐变、模糊与噪点。录音/播放/停止继续使用浅底承载固定色图标。

首页头像和昵称为稳定的一行，提示单独一行，360/390不自动切换布局。主标题与拍照动作优先；三统计及四工具紧凑。真实原生计数、昵称和头像仍来自原有业务，原型示例数据不注入生产。

六导航、跟读tab包装、WordBlocks、录音按下/松开事件、锁定成就整卡不透明全部保留。21页共用当前主题映射，原生页只经展示适配器重新生成。

## 视觉证据与限制

本轮[360首页](cat-verification/cat-b-360.png)、[390首页](cat-verification/cat-b-390.png)、[场景4倍图](cat-verification/cat-scene-4x.png)已实际读取查看：猫的尖耳/脸/前爪/尾巴可辨，冷暖分离，提示独行，四工具可见。[渲染报告](cat-verification/render-report.json)涵盖首页/结果/练习360与390，无外网请求、无脚本错误、无横向溢出、无缺图。

这些是本地原型截图，不是登录后原生或真机证据。未修改认证、未伪造登录。历史截图保留但不代表本轮。旧主题220文件检查保留原始备份哈希；仅对明确授权的像素展示文件增加本轮前置快照连续性验证，其他文件继续逐字节保护。


## 2026-12-03 原创猫咪观察室：空间深度返工

本节为最新场景规范，取代此前正面横窗/直线桌构图描述；此前完成记录仅作历史。已实际查看三张场景参考板及植物详情，仅学习空间/材质，不复制参考图，不新增联网浏览。

Canonical：design/pixel-v7/tools/refine-art.py 的 depth_scene；Pillow 整数176×112平涂，按行合并同色段输出硬边SVG矩形；无位图嵌入、渐变、模糊。运行 generate-pixel-art 同步 cottage.svg 和 PixelAssets，draw/refine 两入口均不会退回旧景。生成依赖为现有Python/Pillow，无新增安装。

双墙转角、厚木地板与桌面/侧面/桌腿建立三空间面；4:1阶梯地面轴。左后书架有纸页/书脊/电台，右后冷青采光窗，中景相机/展开手帐/茶杯，右前簇叶陶盆，前景地毯旁橘白猫。四层为窗外→墙书架→桌植物→猫地板。木材蜂蜜受光/固有色/灰栗冷影，植物三色簇，不随机铺条纹。

猫保留独立orange-white-cat标记、36px宽、尖耳圆脸短爪奶白胸腹橘斑弯尾；本轮未改猫本体，首页和登录/注册仍共用。场景展示352×224。室内轮廓接近全画布，顶部与边缘留呼吸。

仅应用资产PixelAssets变化；137个受保护应用/业务源码逐字节不变，包括PixelArtwork、真实头像、昵称/提示同一右侧flex:1左对齐分组、21页、服务、录音事件、WordBlocks、6导航、动作浅底和锁定卡。原型app.js/refinements.css只同步既有分组与整数场景展示，不改认证。原型昵称/统计和头像占位只是演示，不是真实账号证据。

前置备份.local-ui-backups/scene-depth-2026-12-03：30文件逐项SHA-256及137受保护源码基线；旧备份和全部原有未提交内容保留。scope-and-backup.json记录manifest哈希、精确变化前后哈希。

通过：verify-pixel-reproducible（38输出两完整生成链哈希不变）、verify-pixel-theme（220历史备份/业务/六导航等）、verify-ui-theme、verify-pixel-cat（真实PIXEL 12色对最低5.06:1）、verify-ui-contrast（旧主题）、tsc --noEmit、范围eslint（PixelArtwork/PixelAssets/PixelPrimitives）、verify-scene-depth（30备份及137受保护源码）。现有Git LF/CRLF提示不是校验失败。

证据：scene-depth-verification/scene-4x.png、scene-b-360.png、scene-b-390.png，均实际read_file看图；墙/地板/家具厚度清楚、猫脸可辨、物件有承托、窗光统一。render-report.json：两个宽度无横溢、场景352×224、零缺图/脚本错误/外网请求、工具可见。仅本地原型，不是认证后真实应用、Android或真机验收；最终真实应用隔离截图由用户负责。

仅由scripts/export-ui-preview.cjs导出更新既有8083，禁读dotenv且不输出配置值；HTTP 200，首页和新entry包逐字节等于本地导出。entry：_expo/static/js/web/entry-27821252cab95ac8143226fa36911fd6.js。未重启服务、未停止已有Chrome或两个旧截图进程，未新跑真实app截图；无commit/push/OTA/发布/APK/云构建。

完整精确文件及哈希见scene-depth-verification/changed-files.json；备份报告scope-and-backup.json，导出报告export-report.json。
