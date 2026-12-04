# 第七版 · 拾词小屋接入与验收记录

## 实现边界

2026-12-04 最终版：App 统一固定为 pixel。所有页面路由直接指向最新像素组件，旧外观偏好仅覆盖为 pixel，登录、首页及语音设置不再展示外观选择器。下方早期接入清单保留为历史记录，最终行为以 [固定版布局说明](plans/2026-12-04-fixed-pixel-layout.md) 为准。

原生组件实现位于 [独立屏幕目录](../components/pixel/screens/)，局部展示包装位于 [PixelPrimitives](../components/pixel/PixelPrimitives.tsx)，原创 SVG 场景与图标位于 [PixelAssets](../components/pixel/PixelAssets.tsx) 和 [PixelArtwork](../components/pixel/PixelArtwork.tsx)。没有全局修改 React Native、WebView 或整页截图替代页面。相片与用户头像不像素化；昵称、统计、头像继续读取原业务。

历史基线为 ui-baseline-before-art-nouveau-20261202，对应 ed25e75052bab7b129644239611fe1e434e24b18。旧 [适配器](../scripts/pixel-baseline.cjs) 用于首轮生成，不应再覆盖当前页面：它会还原旧版本选择与已被用户要求精简的布局。最终界面在现有像素组件内维护。

## 全页覆盖清单

下表的“接入”表示源码分支已进入独立像素展示，不表示已完成真机所有状态验收。除登录、注册外，本轮没有授权会话进行动态验证。

| 页面/入口 | 接入的状态或内容 | 本轮动态验证 |
|---|---|---|
| [首页](../components/pixel/screens/tabs-index.tsx) | 真实用户、统计、成就、小屋拍照入口、工具、主题切换 | 匿名被认证拦截 |
| [六导航布局](../components/pixel/screens/tabs-_layout.tsx) | 六原创图标、中文标签、安全区底部留白、原预加载 | 待已登录真机 |
| [生词本](../components/pixel/screens/tabs-vocabulary.tsx) | 列表、空态、筛选、删除交互 | 待已登录设备 |
| [查词](../components/pixel/screens/search.tsx) | 输入、查询中、结果、错误及无结果分支 | 待已登录设备 |
| [词条详情](../components/pixel/screens/word-detail.tsx) | 翻译、例句、收藏、播放 | 待已登录设备 |
| [相机](../components/pixel/screens/camera.tsx) | 权限、实时取景、模型加载、识别、照片、结果详情、搜索/生词本弹窗 | 待原生相机权限和真实结果 |
| [跟读](../components/pixel/screens/practice.tsx) | 初始化/空态、词/句阶段、录音、停止、波形、评分、错误/重试/低音量/过短等提示、完成 | 待原生录音和评分 |
| [AI 通话](../components/pixel/screens/tabs-ai-conversation.tsx) | 会话、连接、麦克风、历史消息、错误 | 待原生音频与网络 |
| [成就](../components/pixel/screens/tabs-achievements.tsx) | 分类、详情、锁定/解锁展示 | 待真实账户数据 |
| [测评总结](../components/pixel/screens/tabs-evaluation-summary.tsx) | 评分、统计、总结和下一步 | 待真实练习记录 |
| [口语历史](../components/pixel/screens/oral-history.tsx) | 加载、空态、列表、删除 | 待真实记录 |
| [历史详情](../components/pixel/screens/oral-history-detail.tsx) | 详情、播放及错误分支 | 待真实记录 |
| [设置](../components/pixel/screens/tabs-settings.tsx) | 账户、菜单、主题选择 | 待已登录设备 |
| [设置详情](../components/pixel/screens/settings-detail.tsx) | 原有配置和确认交互 | 待已登录设备 |
| [登录](../components/pixel/screens/login.tsx) | 表单、密码可见、登录/提交、忘记密码、主题选择 | Chrome 360/390 实际渲染、主题选择和刷新持久化通过；未提交凭据 |
| [注册](../components/pixel/screens/register.tsx) | 邮箱、验证码、密码、提交 | Chrome 360/390 实际渲染通过；未发送验证码 |
| [绑定邮箱](../components/pixel/screens/bind-email.tsx) | 输入、验证码、提交及反馈 | 待已登录设备 |
| [绑定手机](../components/pixel/screens/bind-phone.tsx) | 输入、验证码、提交及反馈 | 待已登录设备 |
| [绑定微信](../components/pixel/screens/bind-wechat.tsx) | 原有绑定说明和交互 | 待已登录设备 |
| [修改昵称](../components/pixel/screens/edit-nickname.tsx) | 输入、保存及校验反馈 | 待已登录设备 |
| [通用弹层](../components/pixel/screens/modal.tsx) | 原有内容与返回 | 待已登录设备 |

共享组件为 [识别覆盖层](../components/pixel/screens/detection-overlay.tsx)、[收藏按钮](../components/pixel/screens/star-button.tsx)、[成就解锁弹层](../components/pixel/screens/AchievementUnlockModal.tsx)。

原来的标签页相机/跟读/查词重导出和根测评总结重导出保持不变，最终抵达上述主题边界。根布局与认证初始化保持接入前字节不变。

## 展示约束与保护

- 纸色背景、奶油内容面、深棕文字、苔绿动作；小屋采用原创整数网格 SVG，主场景展示为 352×224，不把照片当作像素资产。
- 主题局部样式将常规正文提升到至少 16，辅助文字至少 14；常规按钮触控尺寸至少 44，主动作保留 52 高。六导航底部至少保留 16 安全留白。
- 跟读保留原按下开始、松开结束事件，录音中增加明确停止方块，不重写录音或评分逻辑。
- 相机结果详情采用正常流布局并保留真实预览图，实时取景仍使用覆盖层。
- WordBlocks 的逐词声明与原始基线完全一致；句子外容器左对齐，词内部居中不更改。
- 没有改动音频、ASR、ISE、评分、数据库、网络、认证、OTA 服务；服务目录只允许外观上下文扩展。
- 核心导航与动作采用原创像素资产；部分次要系统符号仍回退 Feather，尚未完成每个符号的逐一像素重绘。

## 备份与恢复

接入前备份：[pixel-v7-2026-12-03T04-16-26-769Z](../.local-ui-backups/pixel-v7-2026-12-03T04-16-26-769Z/RESTORE.md)。包含 220 文件，5,023,059 字节，清单与 SHA256 位于 [manifest](../.local-ui-backups/pixel-v7-2026-12-03T04-16-26-769Z/manifest.json)。排除了环境文件、凭据、依赖、数据库与构建大目录。

恢复前先另存当前改动；严格按上述恢复说明从 tree 逐个恢复清单文件，不执行 git reset/clean，不覆盖备份以外的未知文件。新增像素目录、脚本、此文档和截图不属于原备份，必要时先移到独立位置而不是批量清理。仅退出主题时，在外观选择器改回原主题即可，不需要恢复代码。

## 本轮检查结果

- TypeScript 无输出类型检查通过。
- [原主题保护](../scripts/verify-ui-theme.cjs) 全部通过；原标准未删除，仅精准逆转像素边界再检查旧逻辑。
- [像素主题保护](../scripts/verify-pixel-theme.cjs) 通过：220 份备份哈希；非允许范围原文件字节一致；21+3 确定性生成；非渲染业务语句检查；WordBlocks 精确一致；录音事件保留。
- 新主题 12 组语义前景/背景达到 4.5:1；[旧主题对比度](../scripts/verify-ui-contrast.cjs) 通过。这是静态色对检查，不是完整渲染无障碍审计。
- 范围 ESLint 退出码 0，0 errors、62 warnings。警告主要为基线未使用变量、原 hooks 依赖、类型写法与生成导入重复；未为消警告修改业务 hooks。
- [本地导出](../scripts/export-ui-preview.cjs) 成功，禁用 dotenv；未读取或输出环境凭据。复用既有预览所需 public anon 配置但不记录值。
- [真实截图脚本](../scripts/capture-pixel-app.cjs) 使用本机 Chrome headless 与隔离匿名上下文；没有使用原型、扩展登录、假 session 或假业务数据，也没有向认证服务提交内容。

## 实际截图和限制

[机器报告](../design/pixel-v7/native-verification/report.json) 记录当前真实导出 bundle、路径、输入数量、SVG 数量、主题持久化和页面宽度。

- [登录 390×844](../design/pixel-v7/native-verification/app-pixel-login-390x844.png)
- [登录 360×844](../design/pixel-v7/native-verification/app-pixel-login-360x844.png)
- [注册 390×844](../design/pixel-v7/native-verification/app-pixel-register-390x844.png)
- [注册 360×844](../design/pixel-v7/native-verification/app-pixel-register-360x844.png)
- [匿名首页回登录](../design/pixel-v7/native-verification/app-unauthenticated-home-redirect.png)

以上链接为前一轮遗留产物，本次补丁未重新截图、未重新核验其页面就绪状态，不能将其当成本次通过证据。旧截图脚本存在固定延时和启动阶段诊断截图风险；即使文件存在，也必须核对实际表单内容与对应报告，不能将认证等待或 LensGo 启动画面算作完成页，更不能扩大为登录后全页或 Android/iOS 真机验收。

尚需授权测试账户与原生设备完成：所有登录后页、相机权限/识别/长词详情、原生录音/ASR/ISE/评分、AI 通话、真实成就解锁、软键盘遮挡、系统字体缩放和不同刘海/手势安全区的逐状态验收。当前没有声称完成全应用逐屏视觉精修验收；独立接入与静态业务保护已完成，动态证据只覆盖上述可访问页面。

本轮没有 commit、push、发布、OTA 或云构建。

## 2026-12-03 定点补丁（不重做设计）

### 精确修改

- [工具入口](../components/pixel/PixelArtwork.tsx:33) 的跟读、查词显式指向对应标签页；生词本、AI 通话已为标签页路径。[生成适配器](../scripts/pixel-baseline.cjs:29) 将新增小屋拍照入口也指向相机标签页。六主导航继续使用同一套像素资产，不改原有业务入口包装。
- [跟读业务包装](../app/(tabs)/practice.tsx) 未修改；成绩页保留、练习会话键更新与标签导航仍由它处理，不绕到独立根跟读页。
- [动作图标](../components/pixel/PixelArtwork.tsx:11) 对扬声器、麦克风、停止方块统一增加奶油浅底和深棕轮廓，避免固定调色板图案混入苔绿按钮；工具麦克风复用相同图标组件。
- [成就生成规则](../scripts/pixel-baseline.cjs:47) 移除整卡锁定透明度，只淡化奖章图案，名称及未解锁说明为深棕，进度不随整卡变灰；详情奖章也仅局部淡化。勋章定义、解锁状态、计数、条件及进度公式不改。修改适配器后重新生成，未手改生成屏。
- [截图脚本](../scripts/capture-pixel-app.cjs:4) 精确定位外观按钮，不取父子文本匹配或首个结果；等待目标路径、可见邮箱/密码字段、提交文案、字体就绪、无认证等待文案及连续稳定输入框布局后才截图。去掉启动诊断截图与整页文字输出；等待失败则报错，不把启动页当证据。不伪造登录、不注入账户数据。

### 备份与检查

保留全部原备份；新增 [31 文件补丁前快照及 SHA256 清单](../.local-ui-backups/pixel-targeted-2026-12-03T04-50-49-751Z/manifest.json)。本次实际修改为三个脚本、像素图标组件、两个重新生成的屏幕及本文档，其余生成屏未变化。

- [像素主题验证](../scripts/verify-pixel-theme.cjs) 与 [原主题保护](../scripts/verify-ui-theme.cjs) 通过。新增入口标签语义、六主导航图标、整卡不透明/仅奖章淡化、深棕锁定文案、原进度公式和截图就绪门槛回归断言。
- 动作图标断言对真实图标源码进行隔离转换和渲染树检查，验证三种图标的浅底、深棕边框及正确资产；原生视图与图形依赖使用桩，不连接账户/服务。这不是设备渲染，也不是 E2E。
- TypeScript 无输出检查通过；范围 ESLint 为 0 errors、2 warnings，均来自成就基线已有未使用导入与动态导入写法，未修改业务以消警告。日志：[类型检查](../.local-ui-backups/pixel-targeted-2026-12-03T04-50-49-751Z/tsc.log)、[范围 lint](../.local-ui-backups/pixel-targeted-2026-12-03T04-50-49-751Z/lint.log)。截图脚本语法检查通过。
- 220 份接入前备份哈希、受保护服务/旧主题/原包装的字节与业务检查通过；本次补丁前快照哈希也已复核。

### 截图证据边界

已阅读用户提供的 [成就截图](../../../../../Documents/Codex/2026-11-25/yue/work/roo-control/native-fixture/achievements-390.png)：390 宽、顶部明确标注“隔离界面测试 · 示例数据”，锁定名称/进度被整卡淡化。它是用于定位问题的隔离真实组件夹具，**隔离夹具 ≠ E2E**，不是实际账户成绩、不是本补丁后截图，也不能证明真实登录、服务或勋章解锁链路成功。

本次没有启动新的截图任务：已有两个截图进程，未终止它们或其他服务，未覆盖截图证据。修订后的截图脚本尚未实际运行；登录后导航、设备上的图标清晰度及成就页修复后视觉仍需后续授权验证。本次未读环境文件、未输出配置/密钥，未进行提交、推送、OTA 或发布。

## 2026-12-03 补丁后本地复核

以上为 Roo Code 各阶段的历史记录。补丁完成后已再次执行 export-ui-preview.cjs，成功生成最终 Web 预览（entry-f31f4faf9cb843d60849758200688b23.js）；原主题和像素主题保护检查再次通过。

修订后的 capture-pixel-app.cjs 已实际运行完成。native-verification/report.json 及其中列出的登录、注册 360/390 截图现为最终导出的新证据：真实表单可见，主题刷新持久化、无横向溢出、无页面运行时错误、匿名首页回到登录页均通过。未提交登录或注册凭据。

另以独立浏览器、阻止全部真实外部服务、使用明确示例账号的夹具检查实际组件：首页、成就、生词本、通话、设置、首页跟读入口和跟读空态。360/390 两宽度均无横向溢出和页面错误；首页跟读入口保留六导航并选中跟读。亲自查看截图确认成就文字恢复深棕可读，锁定状态只淡化奖章图案。截图顶部均带“隔离界面测试 · 示例数据”水印，不属于真实账户或业务 E2E 证据。

最终预览图、两宽度隔离报告和匿名报告另存于 Codex 当前工作目录 outputs/LensGo-拾词小屋-验收截图。实际设备的相机、录音、评分、通话、真实勋章解锁及键盘安全区限制仍如上文；本次复核没有扩大为安卓真机验收，未发布或更新手机安装版。


## 2026-12-03 晴日橘白猫返工完成记录

### 备份与保护

本轮前置备份 `.local-ui-backups/pixel-cat-2026-12-03T05-19-38Z`：142文件，含旧dist预览；manifest SHA256 `ebc5bcaf1d80ce2504b128c17a494db3b569b2810e35d3d2da00ffb4b024a4a3`。保留全部既有未提交内容。原220文件备份逐一验hash；对授权修改的pixel设计文件用本轮前置快照与原220哈希连验，非授权文件仍字节一致，不删保护断言。

### 实施

原创36px橘白猫：尖耳圆颊、短前爪、奶白胸腹、橘斑、后脚和弯尾；首页和登录/注册共用。176×112小屋与352×224显示契约保持，奶油墙大块左上光、蜂蜜木厚窗框、冷灰绿三层窗景、水蓝玻璃、窗帘折面、猫落影、桌沿接触影；移除无意义平行碎线。原品牌与真实头像不动。

PixelPrimitives真实色板改为页面#F8F2E8、surface#FFF9EF、ink#493A35、action#40634F、leaf#DDE7D6，辅助#695C52；21页映射共用。首页真实头像昵称稳定一行，提示单独一行，标题/拍照层级与紧凑统计/四工具保留。仅通过pixel-baseline重新生成原生页。

生成链统一：draw.py → refine-art.py；generate-pixel-art.cjs先调用refine-art.py再输出PixelAssets；两入口重跑hash一致，照片不再从外部路径重裁。

### 检查结果

- verify-pixel-theme：通过，220原始备份完整、21页+3共享页确定性、业务非渲染代码/WordBlocks/录音事件精确保留、六tab语义/跟读包装/浅底mic speaker stop/锁定整卡不透明。
- verify-ui-theme：通过，classic/heritage/macaron及受保护服务不变。
- verify-pixel-cat：读取真实PIXEL导出，12组语义色对均≥4.5，最低5.06；结果见design/pixel-v7/cat-verification/contrast.json。
- verify-ui-contrast：既有主题检查通过（不冒充pixel对比度检查）。
- tsc --noEmit：通过；范围eslint：PixelArtwork/PixelPrimitives/PixelAssets通过。
- verify-pixel-reproducible：38项SVG/原生输出在draw与refine两条完整链重跑后hash不变；见reproducible.json。

### 截图与导出

独立本地headless进程，仅file资源，拦截所有http外网请求，不触生产认证；没有停止既有8083、未知Chrome或两个旧capture进程。cat-verification包含b/practice/result各360与390、cat-scene-4x及render-report。已实际读取查看cat-b-360.png、cat-b-390.png、cat-scene-4x.png：猫耳脸爪尾可辨，暖木与冷窗分离，提示同在y108独行，两宽四工具首屏可见；零外网、零脚本错误、零缺图、无横向溢出。这是原型视觉验收，不是登录后原生/真机证据；本轮未获得登录后真机截图。

仅通过scripts/export-ui-preview.cjs安全更新dist-ui-preview，禁用dotenv、不输出配置；新entry为entry-36bff5cb4167fa3feb4812f6877b3156.js。既有127.0.0.1:8083返回200，首页字节与新dist一致。没有提交、推送、发布、OTA、APK或云构建。

### 精确变更清单

机器清单：design/pixel-v7/cat-verification/changed-files.json。其余21页通过共享映射获得新主题，只有列出的生成页字节变化。

- components/pixel/PixelArtwork.tsx
- components/pixel/PixelAssets.tsx
- components/pixel/PixelPrimitives.tsx
- components/pixel/screens/practice.tsx
- components/pixel/screens/tabs-_layout.tsx
- components/pixel/screens/tabs-achievements.tsx
- components/pixel/screens/tabs-index.tsx
- design/pixel-v7/app.js
- design/pixel-v7/assets/award.svg
- design/pixel-v7/assets/book.svg
- design/pixel-v7/assets/camera.svg
- design/pixel-v7/assets/cottage.svg
- design/pixel-v7/assets/home.svg
- design/pixel-v7/assets/mascot.svg
- design/pixel-v7/assets/mic.svg
- design/pixel-v7/assets/outdoor.svg
- design/pixel-v7/assets/radio.svg
- design/pixel-v7/assets/search.svg
- design/pixel-v7/assets/settings.svg
- design/pixel-v7/assets/speaker.svg
- design/pixel-v7/assets/stop.svg
- design/pixel-v7/native-verification/app-pixel-login-360x844.png
- design/pixel-v7/native-verification/app-pixel-login-390x844.png
- design/pixel-v7/native-verification/app-pixel-register-360x844.png
- design/pixel-v7/native-verification/app-pixel-register-390x844.png
- design/pixel-v7/native-verification/app-unauthenticated-home-redirect.png
- design/pixel-v7/native-verification/report.json
- design/pixel-v7/README.md
- design/pixel-v7/refinements.css
- design/pixel-v7/style.css
- design/pixel-v7/tools/draw.py
- design/pixel-v7/tools/refine-art.py
- design/pixel-v7/tools/refine-prototype.cjs
- design/pixel-v7/VISUAL-SPEC.md
- scripts/generate-pixel-art.cjs
- scripts/pixel-baseline.cjs
- scripts/verify-pixel-theme.cjs
- design/pixel-v7/tools/apply-cat-theme.py
- design/pixel-v7/tools/capture-cat.cjs
- scripts/verify-pixel-cat.cjs
- scripts/verify-pixel-reproducible.cjs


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

## 2026-12-03 晴日花园：全 App 像素主题配色（最新）

本节替代上文薄荷配色规范，历史记录与备份保留。用户明确要求调整整个 App，已覆盖当前像素主题全部页面的背景、标题栏、卡片、输入框、按钮、导航、例句、进度和弹层。经典、雾蓝、马卡龙主题与业务继续保留；本记录不代表用户已认可最终审美。

### 色板与生成来源

- 单一色板：`design/pixel-v7/theme-sunlit.json`，分 UI、房间材质、图标及功能强调色；`components/pixel/PixelTheme.ts` 与 Python 绘图入口共同读取。
- 奶油背景 #FFF6E5、纸面 #FFFEF8、深色正文 #3D4238、辅助文字 #666754、珊瑚主按钮 #B74F3D。叶绿生词本、杏色跟读、晴空蓝通话与例句、奶油黄查词/成就、玫瑰色设置/表单。颜色用于功能层级，正文不随意多色化。
- 共用适配器 `PixelPrimitives.tsx` 按页面映射语义颜色；`PixelAppearancePicker.tsx` 仅为像素主题提供外观选择，保留四主题和切换行为。
- 修改 `scripts/pixel-baseline.cjs` 后重新生成 21 屏与 3 共享组件；未直接手改生成屏。实际相机预览保留黑底，权限页面使用奶油底。
- 小屋仍为 144×160 整数像素、2:1 等距，所选 34×28 睁眼趴猫像素保持原样。奶油墙、蜂蜜木、蓝窗景、珊瑚花盆、粉色软装和彩色书脊建立冷暖层次。图标采用相同材料与功能色；麦克风无额外黑框。
- 实际查看本地用户参考 `references/user-quality-target/user-scene-reference.png` 与 Pinterest 场景研究板 `references/scenes-study/selected-detail-study.png`，用于色彩、空间和材料研究。

### 检查与证据边界

- 本轮快照 `.local-ui-backups/sunlit-colors-20261203-181638`：63 个文件；101 个受保护文件 SHA256 不变，包括原业务、服务、Supabase 与其他主题。原备份逐项哈希也保持完整。
- 类型检查与共用组件 ESLint 通过；`verify-pixel-theme`、`verify-ui-theme` 通过；原始备份、六导航、WordBlocks、录音事件、所选猫及图标保护保持。
- `verify-pixel-cat` 检查实际 JSON 色板的 30 对语义文字颜色，最低对比度 4.57:1；未把装饰素材的颜色当正文对比度证据。
- `verify-pixel-reproducible` 覆盖主生成器、draw、refine 三条完整入口，50 项资产与生成屏重跑后哈希完全一致。
- 360/390 两种宽度检查：首页、成就、生词本、通话、设置、首页跟读导航，以及有词生词本、跟读卡片、查词空态/无结果、单词详情、登录/注册和相机权限；无横向溢出、无页面运行时错误。最终 390 主页面与两宽内容状态来自当前最终 bundle。360 主页面截图早于最后的像素专属外观选择器调整，随后两宽登录状态已使用最终版本。
- 隔离浏览器使用明确示例账号与词条、拦截外部请求；相机权限检查仅模拟扫码依赖加载，单词配图服务模拟 skipped。截图不是实际账号数据、真实录音/通话、生成接口或 Android 真机验收证据。
- 已亲自查看最终首页、通话、设置、成就、跟读卡及内容状态拼图；最终主要功能页总览和原始截图保存于 Codex 工作目录 `outputs/LensGo-晴日花园配色`。
- 本地 8083 的首页与 bundle 字节等于最终 `dist-ui-preview` 导出，入口为 `_expo/static/js/web/entry-85e341a206cdd2b94baab10d1a6e49c0.js`；导出仍只使用 `scripts/export-ui-preview.cjs`。
- 未读取环境密钥；未改远端像素图生成、缓存或部署；未构建或更新安卓安装包。精确变更、新增文件与范围报告见 `design/pixel-v7/sunlit-verification/`。

## 2026-12-03 五房间轮换与卧室逐间修订（最新）

用户最新要求逐间完成，不批量交付；当前重点为卧室。首页已接入书房、卧室、厨房、浴室、客厅五项循环，每次仅挂载一个场景，右下 48×48 点击区切到下一项，末项回到书房；默认书房，不自动播放。保留拍照回调和六导航，切换不会改变 288×320 场景框尺寸。

### 卧室最终来源与处理

用户先提供多张布局、材质、色彩参考，之后明确否定程序化卧室试稿并要求“照着抄”。当前卧室直接复用用户提供的地图、双窗、蓝色床品房间图，项目源 `design/pixel-v7/references/user-quality-target/bedroom-reference.png`；`tools/import-bedroom-reference.py` 提取室内主体、去除外围截图按钮，并清除透明区域 RGB。正式资产 `assets/room-bedroom-reference.png` 为 660×589 RGBA，未重采样、未重画床、被子或家具。288,349 个不透明像素逐一比对源 RGB 相同。该图是用户提供素材的处理和复用，不称为原创插画。

`PixelRoomCarousel.tsx` 管理顺序与中文无障碍标签；`PixelAssets.tsx` 对卧室使用 React Native Image 等比例显示，其余场景继续使用 SVG。旧程序化卧室 SVG/PNG 与研究代码只属被否定的过程稿，不参与当前卧室显示。

### 当前阶段与生成约束

早期一次性生成与反复配色稿仅作历史。最新指令要求“一间一间完成”，现有 `room-scenes.py --room bedroom` 只重建参考图处理结果；其他房间也必须显式选择。`generate-pixel-art.cjs --bundle-only` 只重新打包已有素材，不绘制场景。`verify-pixel-reproducible.cjs --room bedroom` 已验证卧室处理可重现，59 项资产与原生输出哈希不变，未生成其他房间。

此前彩色方案与布局稿仍保留在其他四间；它们尚未按最新细像素、自然边缘和空间标准逐间完成，不能称为用户认可的最终整套设计。当前书房保留所选睁眼猫源像素，其余场景不泛化加入同一猫或大量植物。参考图卧室的固定配色优先于此前莓紫方案。

### 检查与证据

- 快照：`five-rooms-verification/backup.json`、`material-backup.json`、`layout-backup.json`，保留原有工作树和全部历史备份。第二快照 111 个业务/服务保护文件不变；第一快照 137 个保护文件不变，仅 UI 色板及两个自动生成的色值输出符合用户后续调色授权。
- 类型检查、范围 ESLint、主题/原业务保护检查通过；30 对正文语义颜色对比度最低 4.88:1，原猫像素保持。
- 360/390 隔离真实组件浏览器验证：每次一幅场景、五项前向循环、Enter/空格切换、刷新默认书房、拍照入口保留；无横向溢出、无页面运行时错误；场景框在切换前后尺寸与位置相同。最终截图已亲自查看，卧室是参考图房间且外围按钮不可见。
- 使用明确示例账号并拦截外部请求，证据不是实际账号数据、真实相机/录音/通话或安卓真机验收。未读取环境密钥、未部署、未提交推送、未重打 APK。
- 本地预览仍为 http://127.0.0.1:8083/，用户交付位于当前 Codex 工作目录 `outputs/LensGo-卧室参考图版`。

