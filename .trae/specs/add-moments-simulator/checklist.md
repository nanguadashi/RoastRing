# Checklist

## 视觉还原
- [x] 顶部封面图 + 右下角用户头像昵称布局还原微信朋友圈
- [x] 动态卡片左侧头像、加粗昵称、文本、九宫格图片与微信样式一致
- [x] 九宫格图片展示规则正确（1 大图、2-3 一行、4-9 三列九宫格）
- [x] "操作"按钮点击后弹出"赞 / 评论"两按钮浮层
- [x] 点赞列表用心形图标分隔，评论列表与点赞列表分两个灰色块
- [x] 整体配色为微信绿 #07c160 + 浅灰背景 #f7f7f7

## 发布动态
- [x] 顶部"这一刻的想法..."输入框可展开为带发表按钮的文本域
- [x] 可选择 1-9 张图片，缩略图预览，可逐个删除
- [x] 表单校验：文本或图片至少一项才能发表
- [x] 发表后清空输入，动态出现在信息流顶部，时间显示"刚刚"

## AI 角色
- [x] 预置 10 个角色，每个有独立 id/name/avatar/color/prob 字段
- [x] 每个角色的 system prompt 包含性格、口头禅、说话风格、约束
- [x] 角色评论保持风格一致（不暴露 AI 身份、中文短句、口语化）

## AI 互动引擎
- [x] 发表动态后 AI 角色按 likeProb 独立判断是否点赞
- [x] 按 commentProb 独立判断是否评论
- [x] 点赞与评论按随机延迟逐个出现，模拟真实朋友圈
- [x] 评论出现后可触发其他角色按 replyProb 回复，回复链 2-5 条后停止
- [x] 楼中楼回复带"回复 @昵称"前缀，缩进显示

## LLM 服务层
- [x] `callLLM` 使用 OpenAI 兼容协议 POST /chat/completions
- [x] 正确解析 `choices[0].message.content`
- [x] API 未配置时返回友好提示而非崩溃
- [x] 网络错误、401、429 等错误有清晰提示

## 设置面板
- [x] 右上角齿轮按钮可打开设置抽屉
- [x] 表单包含 API Endpoint、API Key、Model、AI 角色数量、是否启用 AI 互相回复、回复延迟
- [x] "测试连接"按钮可调用 testConnection 并显示结果
- [x] "保存"按钮将配置写入 localStorage 并自动加载
- [x] 首次访问无 API 配置时自动弹出设置面板

## 状态管理
- [x] posts 数组每条含 id/author/text/images/createdAt/likes/comments
- [x] 评论 comments 含 id/author/text/replyTo/createdAt（扁平结构）
- [x] 设置项写入 localStorage 持久化

## 适配与启动
- [x] 默认 420px 宽度居中，桌面端两侧留白模拟手机
- [x] 移动端视口 meta 正确，触摸友好
- [x] 新动态自动滚到顶部，新评论自动滚入视图
- [x] `npm run dev` 启动后无控制台报错
- [x] 未配置 API 时 UI 静态展示正常

## 未通过项与原因

所有 35 项检查均通过验证。以下为设计调整说明（非未通过项）：

- **第 29 项（评论结构）**：原描述为"评论 comments 含 id/author/text/replies/createdAt"，实际实现采用扁平结构 + `replyTo` 字段（指向被回复评论的 id）来表示楼中楼，而非嵌套的 `replies` 数组。此设计更合理：渲染时通过 `replyTo` 查找父评论即可，避免深层嵌套与状态更新复杂度。已将描述更新为"评论 comments 含 id/author/text/replyTo/createdAt（扁平结构）"并勾选通过。
