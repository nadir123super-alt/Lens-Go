# Room Corner Turn Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 左右箭头触发以房间后墙角竖线为轴的连续转场，小猫保持原落点并向相反方向原地走，结束后恢复正面待机。

**Architecture:** 用现有原创房间绘制代码生成围绕同一竖轴旋转的连续中间帧，裁切在固定单间房轮廓与 320 × 352 画布内。五段相邻房间转场作为离线像素图集，反向切换倒放同一段。房间与猫分层；猫使用专门的左右侧向踏步帧，关闭位置偏移。转场仅由一个进度控制，不允许快速连点叠加。

**Tech Stack:** Python / Pillow 离线绘制、TypeScript、React Native Image 图集、react-native-svg 小猫帧、现有头像特征和动画系统。

---

### Task 1: 转场画作

- 复制已确认的房间绘制源到 `design/room-turn/source/`，保留可重现入口。
- 新建 `scripts/generate-room-turns.py`：同一投影、墙角轴 `(160, 180)`，生成五段相邻转场，首末帧与当前房间 PNG 一致。
- 检查中间帧的房间朝向、遮挡、固定裁切范围，生成 GIF 审图。

### Task 2: 统一进度与侧向走路

- 新增 `shared/roomTurn.ts`，定义房间顺序、时长、图集位置、左右转场索引、步态帧与相反方向。
- 在 `shared/catCompanion.ts` 中绘制专门的左右走路姿势，保留相同身份特征，不平移角色根节点。
- `UserPixelCat.tsx` 支持转场期间的受控姿势，暂停随机动作，结束后恢复正面待机。

### Task 3: 原生与预览接入

- `PixelRoomCarousel.tsx` 添加上一个房间按钮；两侧按钮点击区域足够大，转场期间禁用并设置无障碍忙碌状态。
- 房间先加载图集后播放，猫与房间使用相同帧进度。结束后切换到目标静态背景；取消或离焦时回到安全的静态场景。
- 开启减少动态效果时即时切换并保持猫正面静止。
- 提供复用真实组件的本地预览，左右两种转场都可直接查看。

### Task 4: 验证

- 检查图集首尾、逆向复用、裁切范围与轴线；检查猫的根位置不随进度变化，侧向姿势相反，转完恢复正面。
- 检查连点锁定、循环顺序、图集加载失败、后台取消和减少动态效果。
- 运行相关行为测试、TypeScript、ESLint、实际组件播放检查及安卓导出。

在已授权的当前会话直接完成。保留已有房间和身份逻辑，不批量改数据库、不推送、不发布安装包。
