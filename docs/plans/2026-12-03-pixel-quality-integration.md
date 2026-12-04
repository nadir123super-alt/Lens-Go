# 阶段2–5接入指令（主代理已审实际图）

主代理已亲自查看 refined-study/mint-study-room-4x.png。按这张继续接入本轮，不把“主代理接受方向”说成用户已经确认最终审美。用户只明确选了右边睁眼趴猫。最终图路径指 design/pixel-v7/quality-reset-verification/refined-study/；猫选 cat-selected-34.png（34×28），保持像素不改，登录/注册直接也用同一睁眼趴猫，不再用另一只front造型。

优先完成剩余实际修改，不重复重新选版或大段研究：

1. canonical quality-art.py保持相对路径可重生所有144×160场景/猫输出，不能依赖work外部路径或临时父目录旧front图；新场景288×320展示。接管refine-art.py/asset generator，避免执行draw/refine恢复旧图。旧图先备份，所有旧备份继续有效。
2. 新主题色：background#F2F7F2 surface/white#FFFEF8 ink#283F3A muted#566B62 primary#27685F primaryEdge#1E514A leaf#D8EEE4 outline#A8C0B2 wood#BBA17F error深陶土可自定。精确同步PixelPrimitives/PixelArtwork和pixel-baseline的颜色与tabbar（保留全部JSX业务包装、昵称提示分组与真实数据）。正文对比至少4.5；图稿装饰色不用强行4.5。别用旧硬编码对比色冒充新主题通过。
3. 主导航与相机/书/电台等彩色艺术图标使用新palette染色（旧woodlight黄棕改浅木，旧墨棕改深墨绿），同一像素网格。次要图标已有主代理完整素材：quality-reset-verification/main-study/pixel-glyph-paths.json（287种Feather语义，16×16像素SvgPath），build-glyphs.py可在项目既有MIT Feather字体上重生。必须先看secondary-pixel-glyph-study.png；可以直接复用字典，不必重绘287个。PixelIcon用Svg Path/fill渲染，常用小图16px/大图32px整倍显示，彻底删除运行时<Feather...>线性回退，不可用星星代替不同功能。缺失key仅用help-circle明示未知。TS类型仍可用React.ComponentProps<typeof Feather>，但不要真的绘制它。字典放components/pixel中/新生成脚本相对项目路径，非work绝对路径。
4. UI统一：默认卡片和输入框直角或非常小的阶梯感转角、1px薄边、局部亮边+1–2px硬底影；不要大圆角/模糊阴影/每卡粗框。CTA青绿，次要工具浅薄荷；统计卡收紧：图标底32px、数字20–22、标签14、paddingVertical约10–12，让320高插画也不把统计/入口挤走。原本48头像及右侧两行真实昵称提示保留；文字不要缩小/加装饰英文。
5. 桌面浏览器实际App预览需控制在手机阅读列，防止场景只288宽而CTA/统计横铺900宽。仅在pixel主题的布局/展示边界给主内容及底导航一致的maxWidth480、width100%、alignSelf center（可通过pixel-baseline的tabs布局根JSX包一层View；不改原Root或其他主题业务；360/390不变）。登录/注册的pixel容器也可同样maxWidth480。外侧背景用同主题浅底，别引入新设备边框。若此项确实容易牵连其他主题，先保最小可逆的pixel局部展示，不碰全局CSS/认证。
6. 核心保护不变：新旧主题保护、220备份哈希/本轮备份、真实头像/统计/账户、6导航与跟读tab包装、WordBlocks、录音事件、锁定成就可读性、服务源码保护继续保持。允许精确更新旧猫id/36px/176×112/旧色视觉断言为这轮真实规格，不能delete业务检查。新猫可通过导出PNG中每个不透明像素和用户选猫源精确比较，不能只有标记名而画面不同。
7. 静态/TS/范围lint、实际新色板、生成可复现完成后，只用scripts/export-ui-preview.cjs更新既有8083，不读.env/密钥，不提交推送、OTA、发布、云构建/APK，不终止未知Chrome和已有服务。先保留旧App及素材备份。主代理负责真实App360/390与大屏最终隔离视觉复查；你可检查离线原型，不伪造真实账号/认证。不让旧原型截图冒充最新App。

请直接连续完成以上工作并报告精确文件与检查，本轮最终质量仍需用户看成品，不声称已达到大师级/完全复刻参考。

## 中途代码审阅提醒

首页statStyles真实键为card/iconBg/value/label，不是statCard/statIconBg/statValue/statLabel；仅增加后者匹配会无效。请通过pixel-baseline仅精确修改首页statStyles对象（paddingVertical10、iconBg32×32及marginBottom4、数字22和标签14），或以完整原始样式形状作局部映射。不要手改生成屏，也不要把所有页面名为card的样式强制同高度。
