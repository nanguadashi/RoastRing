# RoastRing — 朋友圈 AI 对骂模拟器

> 练习网上对骂能力的安全沙盒。发条朋友圈，让 AI 扮演的各路"网络名流"来点赞、评论、阴阳你，你可以怼回去。体验网站：https://roastring.pages.dev/

## 功能特性

- **仿真朋友圈体验** — 发文字、配九宫格图片，还原微信朋友圈交互
- **12 个 AI 性格角色** — 键盘侠、阴阳怪气、喷子、杠精、户晨风、峰哥……每个角色都有独立人格与口头禅
- **智能互动引擎** — 每个角色按自身概率自主决定是否点赞、评论、回复，点赞前还会判断是"真心赞同"还是"阴阳怪气"
- **楼中楼回复链** — AI 之间会互相回复，形成真实的评论区"对线"场面
- **自选角色** — 在设置中勾选想要的 AI 角色，定制你的"朋友圈生态"
- **AI 回复你的评论** — 你怼回去，AI 也会怼回来
- **API Key 零泄露** — 密钥只存在 Cloudflare 环境变量，前端代码和 GitHub 仓库均不可见

## AI 角色一览

| 角色 | 头像 | 点赞 | 评论 | 回复 | 一句话风格 |
|------|------|------|------|------|-----------|
| 键盘侠 | 🗡️ | 低 | 高 | 高 | 站道德制高点人身攻击 |
| 理中客 | 🤓 | 中 | 中 | 中 | 假装客观各打五十大板 |
| 阴阳怪气 | 😏 | 低 | 高 | 高 | 明褒暗贬字字带刺 |
| 喷子 | 🤬 | 极低 | 极高 | 高 | 看啥都喷火力猛 |
| 白莲花 | 🌸 | 高 | 中 | 中 | 道德绑架装受害者 |
| 暴躁老哥 | 😤 | 低 | 高 | 高 | 黑话满嘴急性子 |
| 学霸装逼犯 | 📚 | 中 | 中 | 中 | 拽术语指谬误显学识 |
| 杠精 | 🥱 | 极低 | 高 | 高 | 咬文嚼字凡事抬杠 |
| 爹味说教者 | 👨 | 中 | 中 | 中 | 居高临下好为人师 |
| 营销号 | 💰 | 高 | 中 | 低 | 万物皆可带货留微信 |
| 户晨风 | 🎙️ | 中 | 高 | 高 | 购买力即真相数据说话 |
| 峰哥亡命天涯 | 🎥 | 中 | 高 | 高 | 辩证反转坏事说成好事 |

## 技术栈

- **React 18** + **Vite** — 前端框架与构建工具
- **Tailwind CSS** — 原子化样式
- **Zustand** — 轻量状态管理
- **Cloudflare Pages Functions** — 同域 API 代理，解决跨域并保护密钥

## 快速开始

### 环境要求

- Node.js 18+
- npm 或其他包管理器

### 本地开发

```bash
git clone https://github.com/nanguadashi/RoastRing.git
cd RoastRing
npm install
npm run dev
```

> 注意：本地开发时 `/api/llm` 代理仅在 Cloudflare 环境生效。如需本地测试 AI 互动，请用 `npm run build` + `npx wrangler pages dev dist` 启动，并在 `.dev.vars` 中配置 `API_KEY`。

### 生产构建

```bash
npm run build
```

构建产物输出到 `dist/` 目录。

## 部署到 Cloudflare Pages

### 方式一：Git 连接（推荐）

1. Fork 本仓库到你自己的 GitHub 账号
2. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/) → Workers & Pages → Create → Pages → Connect to Git
3. 选择你 Fork 的仓库
4. 配置构建设置：
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
5. 在 Settings → Environment variables 中添加环境变量（见下方）
6. 保存并部署

### 方式二：Wrangler CLI

```bash
npm run build
npx wrangler pages deploy dist --project-name roastring
```

## 环境变量

在 Cloudflare Pages → Settings → Environment variables 中配置：

| 变量名 | 必填 | 说明 |
|--------|------|------|
| `API_KEY` | 是 | 你的 LLM API Key |
| `API_ENDPOINT` | 否 | API 地址，默认 `https://api.deepseek.com` |
| `API_MODEL` | 否 | 模型名称，默认 `deepseek-v4-flash` |

> 添加环境变量后需重新部署才会生效。

## 项目结构

```
RoastRing/
├── functions/
│   └── api/
│       └── llm.js          # Cloudflare Function：API 代理（读取环境变量密钥）
├── public/
│   └── _redirects          # SPA 路由回退
├── src/
│   ├── characters/
│   │   └── index.js        # 12 个 AI 角色定义（人格、概率、提示词）
│   ├── components/
│   │   ├── Comments.jsx    # 评论区（楼中楼、点赞列表）
│   │   ├── Composer.jsx    # 发帖框
│   │   ├── Cover.jsx       # 封面
│   │   ├── Feed.jsx        # 朋友圈信息流
│   │   ├── PostCard.jsx    # 单条动态卡片
│   │   └── Settings.jsx    # 设置面板（角色选择、AI 开关）
│   ├── services/
│   │   ├── aiEngine.js     # AI 互动引擎（点赞判断、评论、回复链）
│   │   └── llm.js          # LLM 调用封装
│   ├── store/
│   │   └── index.js        # Zustand 全局状态
│   ├── App.jsx             # 应用入口
│   └── config.js           # API 配置（endpoint + model，无密钥）
├── index.html              # 开发入口
├── wrangler.toml           # Cloudflare Pages 配置
├── vite.config.js
└── package.json
```

## API 安全架构

```
浏览器 ──(同域 fetch)──> /api/llm ──(Cloudflare Function)──> LLM API
                              │
                              └─ 从 context.env.API_KEY 读取密钥
```

- 前端代码中 **不包含任何 API Key**
- 所有 LLM 请求经 `/api/llm` 同域代理转发，避免浏览器 CORS 限制
- 密钥仅存在于 Cloudflare 环境变量，GitHub 仓库和浏览器均不可见

## 自定义角色

编辑 [src/characters/index.js](src/characters/index.js)，按格式添加角色：

```js
{
  id: 'your_character',
  name: '角色名',
  avatar: '😎',
  avatarColor: '#1890ff',
  likeProb: 0.3,    // 点赞概率 0~1
  commentProb: 0.7,  // 评论概率 0~1
  replyProb: 0.5,   // 回复概率 0~1
  systemPrompt: `你是...（角色设定、说话风格、行为准则）`
}
```

## 贡献

欢迎提交 Issue 和 Pull Request。

## 开源协议

[MIT License](LICENSE)
