# Lens Go v7 · B 窗边小屋第二轮精修

B 已选定。本目录提供下一阶段原生 pixel 实现的稳定视觉资产与可交互浏览器原型；本轮没有修改应用、认证、存储、设备或服务代码。A/C 继续保留对比，不再重点扩展。

## 打开方式

打开 [本地原型](index.html)。桌面默认五屏对比；手机默认 B。纯手机模式在地址末尾添加以下参数（保留问号）：

- B 首页：?view=b&phone=1
- B 拍照结果：?view=result&phone=1
- B 跟读：?view=practice&phone=1
- 压力模式：在以上地址后再加 &stress=1
- 对比板：?view=all（不加 phone）

纯手机模式隐藏设计板标题、方案开关、方案标题和外层页尾。390×844 / 360×844 均为真实视口截图，不是裁剪长对比板。内容独立滚动，底部六导航固定留在内容区之外；下边距至少16px，并兼容设备安全区。使用本地文件即可，不需要启动服务、登录或联网。切换首页、结果、练习后保留纯手机参数。

## 第二轮实际改进

1. 小屋：窗框外沿、暗窗洞、亮内沿与窗台前后层；窗外远/中/近三层植物；有折叠阶梯的窗帘、束带；左上硬边光斑；桌面三道拼板接缝、错缝及物件接触阴影。使用176×112整数网格，B以2倍显示，360只裁外围。
2. 物件：镜头高光、双页书脊及页线保持清楚。原创吉祥物对照原标志的卷曲双触角、头顶芽、宽眼、倒弧小嘴、伸展手臂和分开的脚重塑，不作为用户头像。新增独立发音扬声器与停止方块，发音不使用电台。
3. 组件：浅纸底与亮纸阅读面、局部浅叶绿工具/录音面板、苔绿动作、场景暖木结构分工。主按钮阶梯切角、双边硬高光与按压位移；不为每块内容增加粗框。
4. 文案：首页保留 Lens Go 产品名、头像昵称、128/12/6三统计、四个紧凑工具、成就与设置及六导航。App 内去除装饰英文和重复小标签；说明集中为页末一处可点击「样稿说明」。辅助文字至少14px，正文16–18px。产品名、单词、音标及例句正常保留。
5. 阅读：例句逐词下划线、左对齐、自然换行。按钮采用「播放」「开始录音」「停止录音」「重新拍照」等正常文案。

## 最新截图（本轮验收依据）

| 页面 | 390×844 纯 App | 360×844 纯 App |
| --- | --- | --- |
| B首页 | [首页390](screenshots/r2-phone-b-390x844.png) | [首页360](screenshots/r2-phone-b-360x844.png) |
| B识别结果 | [结果390](screenshots/r2-phone-result-390x844.png) | [结果360](screenshots/r2-phone-result-360x844.png) |
| B跟读 | [跟读390](screenshots/r2-phone-practice-390x844.png) | [跟读360](screenshots/r2-phone-practice-360x844.png) |

- [录音中390](screenshots/r2-phone-practice-recording-390x844.png)
- [更新后的五屏对比板](screenshots/r2-desktop-comparison.png)
- [B360长昵称顶部](screenshots/r2-phone-b-360-stress-top.png) / [底部](screenshots/r2-phone-b-360-stress-bottom.png)
- [结果360长词长句顶部](screenshots/r2-phone-result-360-stress-top.png) / [底部](screenshots/r2-phone-result-360-stress-bottom.png)
- [跟读360压力顶部](screenshots/r2-phone-practice-360-stress-top.png) / [底部](screenshots/r2-phone-practice-360-stress-bottom.png)
- [首页360滚动到底](screenshots/r2-phone-b-360-bottom.png)
- [本轮实际布局/交互记录](screenshots/r2-verification.json)

**旧截图说明**：不带 r2 前缀的截图均为第一轮历史产物，其中手机截图把外层对比板标题与切换控件一起截入，不能代表纯 App 屏高或本轮代码。本轮所有验收链接只指向 r2 文件；保留旧文件仅供历史比较。

## 实际检查与修正

使用 [现有本地Chrome无头截图工具](tools/capture.cjs)，DPR=1，等待字体和图片解码，禁止所有HTTP(S)请求。执行方法：项目根目录运行 node design/pixel-v7/tools/capture.cjs。

已经实际读取截图：三张390主页面、390录音中、B360、跟读360、结果360压力顶部、跟读360压力底部和更新的桌面对比板。首轮读取发现390结果页下方重新拍照/分析按钮只露半截，已缩减照片展示高度到176px（360窄屏144px）并调整纵向间距，重新生成全部r2截图并读取结果390复核，四个动作完整呈现。真实照片未像素化，阅读卡不覆盖照片。

自动检查的9组普通/压力布局均无横向溢出、无破图、无脚本错误、无外层标题泄漏。390与360文档高度均844px、宽度等于视口，底栏始终在y=755到844。首页四工具首屏可见。360内容区实际滚动79px后，导航坐标不变。压力长词允许断行、长句与后续操作可滚动到达，不压缩文字。

真实点击验证：录音中状态/停止方块→停止后麦克风恢复；常速选择；收藏状态；占位入口说明弹窗；返回首页及纯手机参数保留。没有用编译、HTTP响应或文件存在冒充视觉检查。尚未进行原生或真实设备安全区验收。

## 资产再生成与原生交接

- [第二轮资产生成器](tools/refine-art.py)：只生成小屋、吉祥物、扬声器、停止图标，执行 python design/pixel-v7/tools/refine-art.py。
- [旧第一轮生成器](tools/draw.py)保留历史；若执行它会覆盖部分第一轮资产，之后必须再执行第二轮生成器恢复最终B。
- [最终组件精修样式](refinements.css)、[页面与交互](app.js)、[视觉规范](VISUAL-SPEC.md)。
- 第二轮原型迁移脚本是一次性开发记录，不要重复执行；最终文件已落实修改。

后续原生实现应使用当前B布局和独立资产，不把浏览器整页截图贴入应用。继续保留 classic / heritage / macaron、真实头像与业务结构。本子任务未提前实施原生接入。

## 数据与设备边界

128词汇量、12学习天数、6勋章和小林均为样例。默认头像为通用占位，点击可选本地图片仅在内存预览，不上传不保存。发音/重拍/分析只提示；录音仅切换状态与静态波形，不调用真实麦克风，不发声、不评分；收藏仅内存状态。没有请求设备服务或外部网络。

真实照片来源：授权参考目录中的原相机截图，1080×2373，裁切范围(540,148)至(1080,560)，得到540×412连续照片，未做马赛克或覆盖旧UI。见 [照片资产](assets/window-photo.jpg)。


## 2026-12-03 晴日橘白猫返工（当前）

以 VISUAL-SPEC.md 当前规范为准；历史第二轮说明和截图仅留档，不再代表当前动物或色板。尖耳圆脸橘白猫实际宽36像素，同步首页、登录/注册专属插图与户外比较图。生成入口 draw.py / refine-art.py / scripts/generate-pixel-art.cjs 均输出同一最终资产，不再需要补跑以修复怪物。照片不重裁，原品牌和用户头像不变。

本轮截图与检查：cat-verification/。实际查看了360、390首页与4倍场景；提示均独行，四工具可见，猫脸/耳/前爪/弯尾明确。原型示例资料仍只是样稿，未注入业务。没有登录后真机验收证据。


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


## 2026-12-03 薄荷质量重置（当前）

此前 176×112 / 36px 猫及旧色板内容均为历史。当前场景原生 144×160、展示 288×320；睁眼趴猫实际 34×28，与用户源逐像素一致，登录/注册共用，不使用 front 研究稿。

正式入口为 [quality-art](tools/quality-art.py)，[draw](tools/draw.py) 与 [refine](tools/refine-art.py) 均转入当前链；次要图标由 [相对路径离线 builder](../../scripts/build-pixel-glyphs.py) 重建 287 语义字典。不要重跑一次性迁移脚本。原型只是示例，不代表真实账户；主代理完成的隔离组件检查也不是业务 E2E 或真机验收。

当前色板、生成规则、备份、完整检查和最终导出边界见 [最新接入记录](../../docs/PIXEL_THEME_GUIDE.md)；本轮 [精确哈希清单](quality-reset-verification/changed-files.json) 以阶段 2 前置备份为准，不覆盖旧历史记录。用户最终审美尚未确认。
