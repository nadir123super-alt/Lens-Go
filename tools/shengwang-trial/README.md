# 声网对话式 AI 本机试用

这版替换本机浏览器试用。手机 App 尚未切换，不构建 APK、不发布 OTA。需要在 App 内集成声网原生 SDK 时，必须另行处理安装包。

当前方案：声网 RTC + 对话式 AI 引擎 + 凤鸣识别 + 现有 DeepSeek + MiniMax Speech 2.8 Turbo。自动语音打断开启，额外收费的语义优雅打断关闭。AI 播放期间麦克风持续发布。

## 启动

项目根目录：

```powershell
npm run voice:trial
```

打开启动输出中的完整链接。页面刷新可以继续使用当前本机会话，服务重启后需使用新的启动链接。服务只监听 `127.0.0.1:8793`。

凭据保存在 `supabase/.env.shengwang.local`，已被 Git 忽略。App ID 和项目证书用于签发短时 Token；新版本声网 API 支持带 ConvoAI 权限的 Token，因此不必额外创建 REST 客户密钥。DeepSeek 密钥从原 App `.env` 的现有配置读取，只用于服务端。

## 额度与费用

2026-12-04 已在用户账号后台核实：RTC 免费版 10,000 分钟；对话式 AI 引擎及凤鸣识别各 1,000 分钟，均为未使用的赠送额度。不能据此假定第三方 TTS 也免费。

MiniMax Speech 2.8 Turbo 官方价格为 2 元/万字符。默认采用 `Sweet_Girl` 系统英文音色，语速 0.95；不强制所有话语使用同一情绪。没有创建或复刻音色的额外费用。MiniMax 账号赠送余额尚需核实。

`SHENGWANG_TRIAL_CONFIRMED=true` 表示声网赠送额度已核实。`SHENGWANG_TTS_CONFIRMED` 默认 `false`，未核实到 TTS 赠送额度或取得费用授权时，不得开启。填写密钥不代表同意计费。

每次预留 2 分钟，本机总共最多预留 10 分钟。`supabase/.shengwang-trial-usage.json` 保留累计预留及未退出的智能体。挂断会发送 leave；停止失败会重试并阻止新通话。关页面通过心跳超时停止，重启服务会先清理遗留智能体。不要删除用量文件绕过限额。

## 检查

```powershell
node --experimental-strip-types --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tools/shengwang-trial/check.mjs
```

检查覆盖启动中取消、挂断失败重试、心跳超时、时长上限、凭据隔离、麦克风权限、AI 播放时持续收音、旧异步回调等。全部为模拟，不代表手机或真实语音效果已验证。

`preview-voice.mjs` 是独立的单句合成检查，仅在得到不超过 0.02 元的试听授权后使用，不会自动开始声网通话。
