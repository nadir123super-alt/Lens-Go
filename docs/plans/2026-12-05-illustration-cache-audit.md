# 生词配图核对与修复

两个来源均经 addVocabulary/autoAddVocabulary 的 warm 请求与同一个 WordDetailHero、useWordIllustration。收藏来源不参与筛选和缓存键；按样式版本、完整英文词语、中文释义共享，避免不同词义混图。先读取本地和云端成功缓存，再由魔搭分类、异步生成、轮询任务、下载、去背景和像素化，最后展示48×48透明像素数据；展示尺寸仍由 wordObjectPresentation 限定。界面不显示生成进度、转圈或失败弹窗。

分类：具体且当前中文词义明确的日常物品、食物、动物、植物可画；抽象词、动词、形容词、地点、人名、人体、武器、不适宜内容和无法确定单个主体的多义词不画。分类必须返回显式 drawable=false 才是 skipped；接口失败、超时、异常JSON、缺少物体描述不是 skipped。长英文词典释义截取1600字符作为上下文，不再让整个筛查提前被跳过。模型判断不保证绝对准确。

原问题：状态表混存 pending/unavailable；本地将失败冷却状态写入持久缓存；详情页只请求一轮，失败后停留页面不再尝试；合法像素格式未拒绝全透明空图。

修复：最终表 word_illustrations 仅允许 ready/skipped，任务、租约、失败、重试时间移至 word_illustration_jobs。事务 RPC 核对租约后写最终结果并移除任务；旧正常图片保留，未完成任务迁移，全透明或损坏结果回到可重试任务。Postgres 和客户端均校验像素尺寸、颜色索引、透明背景、前景数量；本地只持久保存 ready/skipped。瞬时失败冷却仅存内存；页面在服务端给出的重试间隔后静默再试，离开页面停止重试定时器。保留原有请求节流，失败不成为永久缓存命中。

只读核对线上当前记录：7条ready、2条skipped，无pending/unavailable；未修改线上数据。源码迁移文件及函数暂未部署；不构建APK、不发布OTA。

验证：34组离线行为测试、1组Deno真实运行时模拟测试、TypeScript、修改客户端文件ESLint、Deno函数类型检查通过。包含真实Postgres内核的迁移、任务隔离、跨用户复用、失败后重试成功、空图拒绝、RLS及静默重试定时器。不调用付费生图接口。

部署记录：2026-12-05 两项数据库迁移已通过 Management API 在同一事务执行，mobile-voice 与 word-illustration 已部署。线上核对final-only约束、任务表、7张成功图与2条skipped完整保留，空成功图为0，reserve_mobile_voice不再访问测试预算。临时账号验证通话prepare/renew/end与真实图片缓存命中通过；未启动RTC、未触发生图，测试用户已删除。函数启用内部auth.getUser鉴权，关闭网关JWT校验以兼容独立密钥验证的定时cleanup；线上cleanup响应200。App未打包、未发布OTA，客户端改动待统一更新。
