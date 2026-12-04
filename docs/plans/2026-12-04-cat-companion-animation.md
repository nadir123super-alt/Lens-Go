# 个人像素猫造型与动作 Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 将直接缩小的头像改为统一造型、统一表情、可做日常动作的个人猫，按用户标记固定在房间前方，去掉脚下阴影。

**Architecture:** 头像原图只用于提取毛色、脸部色块、花纹及帽子、项圈等特征；使用共享像素骨架绘制全部动作。小猫保持独立图层，共用固定落点，走动和跳跃只在很小范围内偏移并返回。按账号与绘制版本缓存，复用原始头像，不继承原头像表情或侧脸姿势。

**Tech Stack:** TypeScript、React Native、react-native-svg、现有 PNG 解码与 AsyncStorage。

---

### Task 1: 特征与动作规范

- 新增 `shared/catCompanion.ts`，定义色板、脸部色块、配饰，以及六类动作。
- 真实头像只影响身份特征，眼睛、鼻口、身体比例与动作轨迹对所有猫相同。
- 用三个既有真实头像样本检验帽子、毛色与项圈的差异；禁止另取随机毛色。

### Task 2: 绘制逐帧小猫

- 在同一 32 × 32 原生网格上逐件绘制头、耳、胸腹、爪子与尾巴。
- 主待机正面；用受光、胸腹和侧面色阶形成像素体积感，脚下完全透明。
- 六类动作分别绘制关键帧，不使用单张图片平移来代替睡觉、趴卧或舔毛。
- 小范围走动结束后回到落点；跳跃具有下蹲、腾空、落地与恢复关键帧。

### Task 3: 缓存与动画接入

- 修改 `shared/userCat.ts` 和 `services/userCatClient.ts`，将绘制版本升级，保存特征和默认帧；复用旧缓存中的原始 PNG 离线迁移。
- 新增 `hooks/useCatAnimation.ts`，有权重地选择动作。正面安静动作占多数；切后台、页面离焦及减少动态效果时停止计时器。
- 修改 `components/pixel/UserPixelCat.tsx` 与 `PixelRoomCarousel.tsx`：移除阴影，五间房共用用户标记的前方落点，保持整数像素与可读轮廓。

### Task 4: 检查与交付

- 扩充 `scripts/test-user-cat.cjs`，检查特征来自头像、统一表情、动作帧差异、轨迹有界且回到原点、旧缓存迁移及账号隔离。
- 导出原生逐帧图、动作表、动图和房间内预览，放大与手机尺寸分别审图。
- 运行 `node scripts/test-user-cat.cjs`、`npx tsc --noEmit`、相关 ESLint 与安卓导出。
- 更新 `docs/PERSONAL_CAT.md`，明确采用统一造型与像素体积感，不再说明为直接图像缩小。

本轮在现有已授权会话直接实施，不新增子代理、不提交整棵已有改动、不构建或发布 APK。
