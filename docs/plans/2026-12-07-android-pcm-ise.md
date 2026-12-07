# Android PCM 跟读录音实施计划

## 目标与边界

只替换跟读页面的 Android 麦克风采集；点击读音、用户音色选择和 AI 通话播放不改。Android 新包用 `AudioRecord` 采集 16 kHz、单声道、16 位小端 PCM，原样交给讯飞 ISE。旧包仍用 AMR/IAT 内容反馈，绝不冒充正式发音分。

## 实施

1. 在 `modules/lensgo-pcm-recorder` 添加本地 Expo Android 模块：申请过的录音权限检查、启动/停止、缓存目录 `.pcm` 文件、采样峰值音量、超时及异常释放。模块缺失时 JS 可检测。
2. 在 `services/recordingService.ts` 仅对 Android 跟读选用 PCM 模块，保留 iOS 与旧包的 `expo-av` 路径。用实际 PCM 样本读数驱动音量；切后台或离开页面时停止并丢弃录音。
3. 在 `services/iflytekService.ts` 按录音 URI 判断音频格式：`.pcm` 用 `aue=raw`、`auf=audio/L16;rate=16000`，`.3gp` 走原 IAT 降级。禁止把容器或任意文件字节当 PCM；完成评测后安全删除临时录音。
4. 更新 Android runtimeVersion，防止旧 APK 收到依赖新原生模块的 OTA。保留 preview 通道及原签名配置，不改变 TTS 与 AI 通话。

## 验证与交付

1. 回归测试覆盖 PCM 分流、AMR 旧包降级、静音、短录音、后台清理和重复停止；类型检查与 Metro 导出通过。
2. Expo autolinking 能发现本地模块，Android 原生编译通过；构建 preview APK，核对签名和运行时版本。
3. 若无连接的真实手机，明确标记麦克风/ISE 真机验证未完成；不以合成语音或编译成功替代真机结论。正式发布与 OTA 以可核实的远端状态为准。
