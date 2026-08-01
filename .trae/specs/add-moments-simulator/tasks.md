# Tasks

## 阶段一：项目初始化与基础脚手架
- [x] Task 1: 初始化项目脚手架（Vite + React + Tailwind CSS）
  - [x] SubTask 1.1: 使用 Vite 创建 React 项目，安装 Tailwind CSS
  - [x] SubTask 1.2: 配置 Tailwind 主题（微信绿 #07c160、灰色系背景 #f7f7f7、文字色）
  - [x] SubTask 1.3: 建立目录结构：`src/components/`、`src/characters/`、`src/services/`、`src/store/`、`src/utils/`

## 阶段二：AI 角色系统
- [x] Task 2: 设计并实现 10 个 AI 角色档案与提示词
  - [x] SubTask 2.1: 编写 `src/characters/index.js`，导出 10 个角色对象，每个含 id、name、avatar、color、likeProb、commentProb、replyProb、systemPrompt
  - [x] SubTask 2.2: 为每个角色编写 system prompt，约束：性格、口头禅、说话风格、中文短句、不暴露 AI 身份、最多 2 句话、不输出 markdown
  - [x] SubTask 2.3: 角色清单：
    - 键盘侠（激进口嗨，攻击人格）
    - 理中客（假装理性，居高临下）
    - 阴阳怪气（明褒暗贬，反讽）
    - 喷子（无脑反对，骂街）
    - 白莲花（道德高地，装受害者）
    - 暴躁老哥（脏话连篇，互联网黑话）
    - 学霸装逼犯（拽术语，瞧不起人）
    - 杠精（凡事抬杠）
    - 爹味说教者（好为人师，男人说教）
    - 营销号（蹭流量，发广告）

## 阶段三：朋友圈 UI
- [x] Task 3: 实现朋友圈顶部封面与用户信息
  - [x] SubTask 3.1: 顶部封面图（占满宽度，高 280px）+ 右下角用户昵称与圆形头像（重叠封面底部）
  - [x] SubTask 3.2: 默认封面与头像，可后续替换

- [x] Task 4: 实现动态发布器（Composer）
  - [x] SubTask 4.1: 顶部"这一刻的想法..."输入框，点击展开为带发表按钮的文本域
  - [x] SubTask 4.2: 图片选择按钮（hidden input），最多 9 张，缩略图预览，右上角"×"删除
  - [x] SubTask 4.3: 表单校验：文本或图片至少一项，发表后清空输入

- [x] Task 5: 实现单条动态卡片（PostCard）
  - [x] SubTask 5.1: 左侧头像 + 昵称（用户名加粗黑字），下方文本（保留换行）
  - [x] SubTask 5.2: 九宫格图片展示规则：1 张大图、2-3 张一行、4-9 张按 3 列九宫格
  - [x] SubTask 5.3: 底部右侧灰色"X 分钟前"+ 右侧"操作"按钮（两点图标）
  - [x] SubTask 5.4: 点击操作按钮弹出"赞 / 评论"两按钮条（微信风格白底浮层）

- [x] Task 6: 实现点赞与评论区
  - [x] SubTask 6.1: 点赞列表：心形图标 + 头像列表，独立灰色背景块
  - [x] SubTask 6.2: 评论列表：角色昵称（绿色）+ ":" + 评论文本；楼中楼回复缩进 12px，前缀"回复 @昵称"
  - [x] SubTask 6.3: 用户也可在底部输入框评论或回复

- [x] Task 7: 实现信息流容器（Feed）
  - [x] SubTask 7.1: 纵向滚动列表，按时间倒序排列
  - [x] SubTask 7.2: 空状态显示"发布第一条动态来开始对骂练习"
  - [x] SubTask 7.3: 加载/思考中状态显示加载动画

## 阶段四：状态管理与数据层
- [x] Task 8: 实现状态管理（使用 Zustand 或 React Context）
  - [x] SubTask 8.1: posts 状态：数组，每条含 id、author、text、images、createdAt、likes[]、comments[]
  - [x] SubTask 8.2: actions：addPost、addLike、addComment、addReply
  - [x] SubTask 8.3: settings 状态：apiEndpoint、apiKey、model、aiCount、enableAIReply、replyDelay

## 阶段五：LLM API 服务层
- [x] Task 9: 实现 LLM 服务层 `src/services/llm.js`
  - [x] SubTask 9.1: 实现 `callLLM(systemPrompt, userPrompt, settings)`，使用 fetch 调用 OpenAI 兼容协议（POST /chat/completions）
  - [x] SubTask 9.2: 处理流式或非流式响应，提取 `choices[0].message.content`
  - [x] SubTask 9.3: 错误处理：API 未配置、网络错误、401、429 等，返回友好提示
  - [x] SubTask 9.4: 测试连接函数 `testConnection(settings)`，返回成功/失败

## 阶段六：AI 交互引擎
- [x] Task 10: 实现 AI 互动触发器 `src/services/aiEngine.js`
  - [x] SubTask 10.1: 函数 `triggerAIInteraction(post, settings)`：遍历角色，按 likeProb 决定点赞，按 commentProb 决定评论
  - [x] SubTask 10.2: 点赞延迟 500-2000ms 随机，评论延迟 1000-4000ms 随机，逐个加入 store
  - [x] SubTask 10.3: 楼中楼回复：评论出现后，按其他角色 replyProb 触发回复，回复链达到 2-5 条时停止
  - [x] SubTask 10.4: 每个角色的 LLM 调用上下文：动态文本 + 已有评论摘要 + 自己的角色 prompt
  - [x] SubTask 10.5: 设置中 aiCount 控制激活的角色数量

## 阶段七：设置面板
- [x] Task 11: 实现设置面板组件（Drawer 模态）
  - [x] SubTask 11.1: 顶部右上角齿轮按钮打开设置抽屉
  - [x] SubTask 11.2: 表单：API Endpoint、API Key、Model、AI 角色数量（1-10）、是否启用 AI 互相回复（开关）、回复延迟（毫秒）
  - [x] SubTask 11.3: "测试连接"按钮：调用 testConnection 并显示结果
  - [x] SubTask 11.4: "保存"按钮：写入 localStorage 并关闭抽屉
  - [x] SubTask 11.5: 首次访问无配置时自动弹出

## 阶段八：组装与打磨
- [x] Task 12: 主页面组装与移动端适配
  - [x] SubTask 12.1: 主页布局：封面 + 信息流 + 底部发布器，移动端宽度（默认 420px 居中，桌面端两侧留白模拟手机）
  - [x] SubTask 12.2: 适配手机视口（meta viewport、触摸友好）
  - [x] SubTask 12.3: 滚动行为：发布后自动滚到顶部，新评论自动滚入视图

- [x] Task 13: README-less 启动验证
  - [x] SubTask 13.1: `npm run dev` 启动本地服务，浏览器打开后无控制台报错
  - [x] SubTask 13.2: 未配置 API 时，UI 静态展示正常，发布动态不会报错（提示去配置）
  - [x] SubTask 13.3: 配置一个测试 API 后，发布一条动态，可观察到 AI 逐个点赞/评论

# Task Dependencies
- Task 2（角色）独立可并行于 UI
- Task 8（store）依赖 Task 1
- Task 5、6（PostCard、评论）依赖 Task 8
- Task 9（LLM 服务）依赖 Task 1
- Task 10（AI 引擎）依赖 Task 2、Task 8、Task 9
- Task 11（设置）依赖 Task 9
- Task 12（组装）依赖 Task 3-11
- Task 13（验证）依赖 Task 12
