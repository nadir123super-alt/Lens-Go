# Web 构建隔离原生声网模块

触发：网页部署执行 expo export --platform web，原先 services/nativeVoiceCall.ts 的动态 import 仍被 Metro 静态追踪到 react-native-agora，最终导入 Web 禁用的 codegenNativeComponent。

修复：将完整原生实现移动到 nativeVoiceCall.native.ts；nativeVoiceCall.web.ts 只提供中文的安卓安装包提示，不加载声网 SDK、不请求云端会话。共享回调类型放在 nativeVoiceCall.types.ts，默认入口保留 TypeScript/非 Metro 工具兼容；业务页面继续使用无平台后缀的导入，由 Metro 按平台选择。Web 提示用现有页面提示条展示。

验证：实际 Web 导出已成功；类型检查、原生生命周期模拟和新增 Web 模块隔离测试通过。Web 试用类不包含 react-native-agora 依赖，也不会创建计费会话。原生麦克风持续发布与插话流程保留。网页本次不新增实时通话功能，原有独立浏览器声网试用工具不受影响。
