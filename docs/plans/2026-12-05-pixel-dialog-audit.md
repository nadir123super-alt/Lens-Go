# 弹窗审计与像素化改造

所有当前路由使用 pixel 页面。通过显式导入 PixelAlert 统一替换应用提示，未修改 RN Alert 全局对象。保留按钮回调、取消行为、危险操作二次确认；不新增说明。系统麦克风、相机、相册权限框归操作系统控制，不能换肤。

共 70 个应用 Alert 调用点，11 个页面。

| 页面 | 行 | 标题 |
|---|---:|---|
| components/pixel/screens/bind-email.tsx | 34 | 提示 |
| components/pixel/screens/bind-email.tsx | 40 | 提示 |
| components/pixel/screens/bind-email.tsx | 56 | 提示 |
| components/pixel/screens/bind-email.tsx | 61 | 提示 |
| components/pixel/screens/bind-email.tsx | 76 | 成功 |
| components/pixel/screens/bind-email.tsx | 86 | 错误 |
| components/pixel/screens/bind-phone.tsx | 28 | 提示 |
| components/pixel/screens/bind-phone.tsx | 34 | 提示 |
| components/pixel/screens/bind-phone.tsx | 50 | 提示 |
| components/pixel/screens/bind-phone.tsx | 55 | 提示 |
| components/pixel/screens/bind-phone.tsx | 70 | 成功 |
| components/pixel/screens/bind-phone.tsx | 80 | 错误 |
| components/pixel/screens/bind-wechat.tsx | 39 | 成功 |
| components/pixel/screens/bind-wechat.tsx | 49 | 错误 |
| components/pixel/screens/camera.tsx | 290 | 没有识别到物体 |
| components/pixel/screens/camera.tsx | 365 | 请求超时 |
| components/pixel/screens/camera.tsx | 370 | 识别失败 |
| components/pixel/screens/camera.tsx | 376 | 网络问题 |
| components/pixel/screens/camera.tsx | 385 | 分析失败 |
| components/pixel/screens/camera.tsx | 641 | 查词失败 |
| components/pixel/screens/camera.tsx | 666 | 需要麦克风权限 |
| components/pixel/screens/camera.tsx | 689 | 发音评测结果 |
| components/pixel/screens/edit-nickname.tsx | 70 | 提示 |
| components/pixel/screens/edit-nickname.tsx | 75 | 提示 |
| components/pixel/screens/edit-nickname.tsx | 85 | 错误 |
| components/pixel/screens/edit-nickname.tsx | 91 | 提示 |
| components/pixel/screens/edit-nickname.tsx | 111 | 错误 |
| components/pixel/screens/edit-nickname.tsx | 115 | 成功 |
| components/pixel/screens/edit-nickname.tsx | 125 | 错误 |
| components/pixel/screens/login.tsx | 69 | 提示 |
| components/pixel/screens/login.tsx | 73 | 提示 |
| components/pixel/screens/login.tsx | 77 | 提示 |
| components/pixel/screens/login.tsx | 81 | 提示 |
| components/pixel/screens/login.tsx | 105 | 账号不存在 |
| components/pixel/screens/login.tsx | 126 | 登录失败 |
| components/pixel/screens/login.tsx | 128 | 邮箱未验证 |
| components/pixel/screens/login.tsx | 130 | 登录失败 |
| components/pixel/screens/login.tsx | 139 | 网络连接异常 |
| components/pixel/screens/login.tsx | 148 | 提示 |
| components/pixel/screens/login.tsx | 159 | 重置失败 |
| components/pixel/screens/login.tsx | 161 | 重置密码失败 |
| components/pixel/screens/login.tsx | 164 | 重置链接已发送 |
| components/pixel/screens/login.tsx | 171 | 操作失败 |
| components/pixel/screens/oral-history.tsx | 69 | 删除记录 |
| components/pixel/screens/oral-history.tsx | 86 | 删除失败 |
| components/pixel/screens/oral-history.tsx | 96 | 清空历史对话 |
| components/pixel/screens/oral-history.tsx | 110 | 清空失败 |
| components/pixel/screens/register.tsx | 86 | 提示 |
| components/pixel/screens/register.tsx | 91 | 提示 |
| components/pixel/screens/register.tsx | 108 | 发送失败 |
| components/pixel/screens/register.tsx | 112 | 验证码已发送 |
| components/pixel/screens/register.tsx | 134 | 发送失败 |
| components/pixel/screens/register.tsx | 145 | 提示 |
| components/pixel/screens/register.tsx | 150 | 提示 |
| components/pixel/screens/register.tsx | 155 | 提示 |
| components/pixel/screens/register.tsx | 159 | 提示 |
| components/pixel/screens/register.tsx | 163 | 提示 |
| components/pixel/screens/register.tsx | 181 | 验证码无效 |
| components/pixel/screens/register.tsx | 183 | 验证失败 |
| components/pixel/screens/register.tsx | 198 | 该账号已存在 |
| components/pixel/screens/register.tsx | 213 | 设置密码失败 |
| components/pixel/screens/register.tsx | 223 | 注册失败 |
| components/pixel/screens/settings-detail.tsx | 86 | 确认退出 |
| components/pixel/screens/settings-detail.tsx | 108 | 危险操作 |
| components/pixel/screens/settings-detail.tsx | 130 | 错误 |
| components/pixel/screens/tabs-ai-conversation.tsx | 36 | 语音通话 |
| components/pixel/screens/tabs-vocabulary.tsx | 107 | 删除生词 |
| components/pixel/screens/tabs-vocabulary.tsx | 124 | 删除生词 |
| components/pixel/screens/tabs-vocabulary.tsx | 159 | 清空生词本 |
| components/pixel/screens/tabs-vocabulary.tsx | 168 | ✅ 已清空 |

其他弹层：拍照页查词结果、生词列表（2个）统一像素面板及关闭按钮、Android返回键；储物箱、用品详情/获得用品本身已有像素自定义样式，保留。macaron 为未路由的历史设计，不计入当前安装版。

不构建APK、不发布OTA、不修改服务端。

验证：TypeScript、ESLint（无错误，旧页面已有警告）、Web导出通过。独立逻辑测试覆盖取消不删除、危险操作仅执行一次、弹窗排队和嵌套提示、返回键与外部点击遵守cancelable配置。浏览器使用全模拟后端验证删除生词取消及确认、注销取消、退出取消、清空历史取消；320px窄屏与像素弹窗截图检查通过。没有操作真实用户数据，安卓真机仍待统一更新后验证。
长错误内容在320×568屏幕验证通过：正文可滚动，确认按钮保持可点击。输入页面弹窗出现时收起键盘。
