# 安卓声网接入验证

- 原生依赖：react-native-agora 4.6.4；原包名与签名沿用，版本及运行版本 1.1.0，通道 preview。
- 认证后端：mobile-voice，密钥仅在 Supabase secrets；按用户校验所有权，数据库锁限制一个活跃会话并原子预留额度。重复 start 返回 409。
- 音频：麦克风持续发布与接收 AI 音频，普通人声打断开启；不使用轮流录音，不启用额外付费语义打断。
- 音色：MiniMax speech-2.8-turbo / Sweet_Girl，语速 0.95。单词朗读使用 minimax-tts，客户端缓存/取消，网络失败可回退系统语音。
- 当前试用每次最多 120 秒，移动端独立累计预留上限 600 秒；验证预留 240 秒（其中一次测试浏览器未启动，无创建智能体），保守保留计数。没有清零。
- 数据库 cron 每分钟执行，丢失 30 秒心跳、到达过期时间或要求结束时回收；停止失败保留状态阻止用户再开会话，并继续重试。cron 的 HTTP 响应已确认 200。
- 通过：TypeScript、ESLint、Deno 云函数检查、安卓 Hermes 导出；6 组原生生命周期模拟与字幕解析；13 组已有浏览器服务生命周期测试。
- 真实后端测试通过：无效登录拒绝、凭据隔离、重复会话拒绝、跨用户结束拒绝、部署函数返回真实 MiniMax MP3；使用预录输入在浏览器 RTC 验证 2 次打断和实时字幕，麦克风始终发布，智能体最终 ended。临时测试账户已删除。
- 上述真实语音测试不是安卓实机测试。手机音频路由、硬件回声消除、蓝牙及切后台须安装新包验证。
- 构建上传排除 supabase、tools、本地 env、原始语料和 UI 备份，保留应用必要词典/图片。未发布 OTA。

工作区证据：outputs/LensGo-native-voice/live-backend-report.json、deployed-agent.webm、deployed-sweet-girl.mp3、android-export。

## 构建跟踪

构建 ID：61e82cbe-a839-4af8-a792-6ef4c657689c。云端已确认 IN_QUEUE，appVersion/runtimeVersion=1.1.0，preview 通道，沿用原签名。EAS CLI 在创建请求回执时网络异常；通过直接只读 GraphQL 查明创建成功，没有重复提交。原生包中不含声网项目证书、MiniMax 密钥与清理任务私密令牌。

独立定时清理实测通过：插入过期的 starting 会话后，不向手机请求任何清理，等待数据库 cron 自行将其置为 ended，stop_requested=true；未创建计费智能体，临时账号已删除。证明清理不依赖 App 保持运行。MiniMax 播放服务另通过 4 组取消、完成、缓存、混合语言/外部停止测试。

## 上传修正与最终任务

旧任务 61e82cbe-a839-4af8-a792-6ef4c657689c 排队未编译时，发现 design 目录存在实际运行时引用（卧室/厨房图片、theme-sunlit.json）；恢复该目录并取消旧任务。使用独立安装的 EAS CLI 27.11.0 正常读取原云端变量、沿用原签名并提交新版任务 eb0d00ba-9799-4e39-ab4f-1d892d97530f。实际上传副本 20 项静态素材引用全部存在，服务端密钥与工具目录均未进入上传副本。
