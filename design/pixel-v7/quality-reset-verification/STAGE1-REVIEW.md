# 阶段1图稿交接（未接入 App）

## 当前审图主稿

- refined-study/mint-study-room.png：144×160 原图。
- refined-study/mint-study-room-4x.png：576×640 最近邻放大。
- refined-study/mint-study-room.svg：2841 个横纵合并像素矩形，无 PNG 内嵌。
- refined-study/cat-selected-34.png 与 -4x.png：用户选择的睁眼趴猫，真实透明画布 34×28；与 references/user-quality-target/cat-2.png 完整像素一致，不裁切、不改脸。
- refined-study/cat-front-48.png 与 -4x.png：独立正面研究稿，尚未获用户选择，不应替代睁眼趴猫。
- refined-study/palette.png 与 mint-palette.json：材质色角色（别名共享颜色），场景连同原猫共 32 个实际 RGB 色。
- refined-study/verification.json：连续重生成哈希一致；原图与四倍最近邻一致；选猫像素完整一致。

## 来源与本轮实际修正

首先实际读完任务书，并通过 read_file 逐张查看用户总参考、mint-bathroom、garden-room、cat-form-study。最初独立画了 160×176 房间、闭眼猫和正面猫；后收到父审图反馈，闭眼方案作废，改以父代理原创 main-study/build-study.py 的构图为主。main-study 目录未被修改。

最终新源为 tools/quality-art.py；采用相对路径，Pillow 离线运行，无网络或密钥。基础室内构图与选猫来自父代理原创，不声称为本子代理全部独立原创。精修收细了窗内高光、断开桌面强白描，补充局部台面与书柜木纹、短书脊标签、折页、帘缝、笔与接触暗线，并将 39 色合并为 32 色，原选猫颜色不动。实际再次 read_file 查看精修主场景及选猫四倍图。

## 自审与尚存差距

- 近方房间、家具与地板使用同一 2:1 投影；不再沿用 176×112 或 4:1。
- 原先自画房间的大片紫灰桌影、细枝植物问题已在过程稿迭代中修改，但该场景最终不是主方案。
- 当前主稿比过程稿具有更完整书柜、抽屉、瓷砖和前后景层次；但仍未达到用户16格参考的细腻程度，不能作为审美已通过证据。
- 目前窗外仍是较大块树影，缺少参考的通透叶影层次；左右帘褶还偏直。
- 书柜暗背和椅背仍偏大平色块，木材断面与抽屉接合还可细修。
- 地砖较规则，墙板也偏规则，需进一步控制重复节奏；不能用增加噪点代替材质。
- 合并色板后冷暖分离偏弱，尚未充分做到要求的灰紫冷影；后续需在总色预算内调整，而非重新泛黄/灰绿。
- 选猫保持用户图不变。正面研究猫是另一研究稿，是否沿用需父代理判断，本阶段没有将其接入登录。

## 备份及生成链交接

备份：.local-ui-backups/quality-reset-stage1-20261203-143811/。包含原 tools 完整副本、原已存在阶段输出（若有）、第一版新绘源 quality-art-first-original.py，以及父主稿精修前副本 main-study-before-refine。原未提交内容没有 reset、清理或覆盖业务文件。

运行：python design/pixel-v7/tools/quality-art.py。
当前输入：references/user-quality-target/cat-2.png；独立正面研究图重导出另依赖 quality-reset-verification/cat-front-48.png。后者目前只是评审附图，接入前应将其像素源内聚或移出生产生成依赖。

后续获审美确认后，refine-art.py 应明确调用或导入本新源，使用 refined-study 的真实144×160规格和新猫语义，禁止重新调用旧场景路径覆盖新资产。本次未修改 refine-art.py、真实资产、业务组件、8083 或服务。

## 边界

未读取 .env；未改认证、录音、统计、头像、主题、导航等业务；未停止服务器、Chrome 或两个旧 capture 进程；未发布、提交、推送、OTA 或构建 APK。阶段1到此返回父审图，不自行开始阶段2。
