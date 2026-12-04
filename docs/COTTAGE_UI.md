# 像素小屋界面与配色

后续更新：“我的成就”已根据用户新要求改为“小咪资产”，详见 `docs/CAT_ASSETS.md`。下面关于成就页暂时保留的内容描述的是此前全页面配色阶段。

本轮改动已写入真实 App 的像素主题。外观选择与账号设置仍使用原来的持久化逻辑，没有切换默认主题。

## 配色原则

背景使用暖纸色，正文使用深棕色。主体色、阴影和高光分工，避免给全部物品统一加粗描边。图标增加湖蓝、珊瑚红、叶绿和金黄，操作符保持单色，避免颜色影响识别。

| 区域 | 配色 |
| --- | --- |
| 书房 | 湖蓝、橡木、不同颜色的书脊 |
| 卧室 | 紫藤墙面、嫩绿床品、金色木材 |
| 厨房 | 蜂蜜黄、湖蓝冰箱、陶土色 |
| 浴室 | 水蓝瓷砖、青绿、黄铜 |
| 客厅 | 珊瑚沙发、靛蓝地毯、暖金 |
| 查词/对话 | 蓝色操作和浅蓝辅助面板 |
| 生词本 | 绿色标记与暖白卡片 |
| 跟读 | 陶土强调、暖桃色录音键、蓝色发音键 |
| 账号 | 少量莓紫色强调 |

小猫的真实毛色、花纹、帽子与项圈继续从用户头像提取；本轮只改统一骨架的材质明暗。离开页面时也用当前材质重新绘制静止帧，避免显示旧缓存里的旧色板。

## 页面与文件

- 设计变量：`components/pixel/CottageTheme.ts`。
- 页面样式：`components/pixel/CottagePageStyles.ts`。
- 新像素图标：`design/cottage-ui/draw_icons.py`、`components/pixel/CottageIcons.tsx`、`cottage-control-paths.ts`。
- 实际页面：`components/pixel/screens/`，除成就页面及解锁弹窗之外已迁移。
- 房间绘画源：`design/room-turn/source/`。原始尺寸 320×352，保留等距投影和所有家具布局。
- 房间图片与转场图集：`assets/images/personal-rooms/`、`assets/images/room-turns/`。
- 小猫材质：`shared/catCompanion.ts`；显示组件：`components/pixel/UserPixelCat.tsx`。

正文 16–18，辅助文字通常 14–15；常用操作触控区至少 44，主按钮通常 52–56。登录注册可以滚动，验证码输入和发送按钮在 320 宽度仍可同时使用。语速条依据实际布局宽度处理点击，兼容原生与浏览器的事件坐标。

“我的成就”页面、其解锁弹窗及其原有共享主题文件保持原字节内容。没有修改服务端、数据表、鉴权或录音评分服务。

## 预览与验证

页面预览位于本机 Codex 工作目录的 `outputs/LensGo-cottage-ui/live/index.html`。预览复用真实页面代码，仅将数据、原生服务与导航容器换成隔离演示环境；统计、单词、头像为演示数据。不会调用真实账号、相机、录音、图片生成或后端服务。

验证报告位于同一输出目录：`page-checks.json`、`interaction-checks.json`、`preservation-checks.json`。安卓资源导出只验证打包，并非新的 APK，也不代表真机相机、录音和远程服务已经测试。

改前文件保存在项目已忽略的 `.local-ui-backups/cottage-page-polish/`，其中 `color-original/` 保存房间源文件、图片、图集与猫材质的改前副本。
