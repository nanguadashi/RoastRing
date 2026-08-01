# 朋友圈模拟器 Spec

## Why
用户希望有一个安全的环境来练习"网络对骂"能力——既能熟悉真实的微信朋友圈交互场景，又能面对各种典型网络人格的攻击/挑衅，从而训练应对话术与情绪控制。现有 AI 练习工具大多是单轮对话，缺少"被围攻"的真实场景感。

## What Changes
- 新增单页 Web 应用，UI 1:1 还原微信朋友圈（信息流 + 顶部封面 + 评论展开）
- 新增"发布动态"功能：支持纯文本、文本+图片（最多 9 张，支持预览与删除）
- 新增 AI 角色系统：预置 10 种典型网络人格（键盘侠、理中客、阴阳怪气、喷子、白莲花、暴躁老哥、学霸装逼犯、杠精、爹味说教者、营销号），每个角色有独立的提示词、头像、昵称、点赞倾向与评论倾向
- 新增 AI 交互引擎：发布动态后，AI 角色按概率自主点赞、评论；评论之间可形成 AI 互相回复的楼中楼
- 新增 API 配置面板：用户可填写 API Endpoint、API Key、模型名，并存储于 localStorage（用户稍后自行填入）
- 新增设置项：可控制 AI 角色数量、AI 是否互相回复、回复延迟、是否自动触发
- **BREAKING**：无（全新项目）

## Impact
- Affected specs: 无（新项目首版）
- Affected code: 
  - `index.html` / `src/main.jsx` 应用入口
  - `src/components/` 朋友圈 UI 组件（Feed、Post、Comment、Composer、Settings）
  - `src/characters/` AI 角色提示词与配置
  - `src/services/llm.js` LLM API 调用层（OpenAI 兼容协议）
  - `src/store/` 状态管理（posts / comments / settings）

## ADDED Requirements

### Requirement: 朋友圈信息流 UI
系统 SHALL 还原微信朋友圈视觉：顶部封面图 + 用户头像昵称、纵向信息流、每条动态包含作者、文本、九宫格图片、时间、"赞"与"评论"按钮、点击后展开的点赞列表与评论列表。

#### Scenario: 进入应用
- **WHEN** 用户打开网站
- **THEN** 看到朋友圈封面 + 自己的头像昵称 + 空的信息流提示"发布第一条动态来开始对骂练习"

#### Scenario: 查看评论
- **WHEN** 用户点击动态下方"评论"
- **THEN** 该动态展开评论区，显示所有 AI 角色评论与回复，按时间顺序排列；楼中楼缩进显示

### Requirement: 发布动态
系统 SHALL 支持用户发布动态，包含文本与最多 9 张图片。

#### Scenario: 纯文本动态
- **WHEN** 用户在底部输入框输入文本并点击"发表"
- **THEN** 新动态出现在信息流顶部，时间为"刚刚"

#### Scenario: 带图动态
- **WHEN** 用户点击图片按钮选择 1-9 张图片
- **THEN** 显示缩略图预览，可逐个删除；发表后按微信九宫格规则展示（1 张大图、2-3 张一行、4+ 九宫格）

### Requirement: AI 角色系统
系统 SHALL 预置至少 10 个不同性格的 AI 角色，每个角色有独立的：昵称、头像、性格描述、语气示例、点赞概率、评论概率、回复概率。

#### Scenario: 角色触发
- **WHEN** 用户发表一条动态
- **THEN** 系统基于每个角色的"评论概率"独立判断是否评论、基于"点赞概率"判断是否点赞，并按设定的延迟时间依次显示，模拟真实朋友圈逐个出现的体验

### Requirement: AI 楼中楼回复
系统 SHALL 让 AI 角色能够对其他 AI 角色的评论进行回复，形成回复链。

#### Scenario: AI 互回复
- **WHEN** 一条 AI 评论出现后，其他角色按"回复概率"决定是否回复
- **THEN** 形成 2-5 条楼中楼回复后停止（避免无限循环）

### Requirement: API 配置面板
系统 SHALL 提供设置面板，用户可填写 API Endpoint、API Key、模型名称，配置存储于 localStorage，并提供"测试连接"按钮。

#### Scenario: 首次使用
- **WHEN** 用户首次打开应用且未配置 API
- **THEN** 弹出设置引导提示，要求用户填入 API 信息后才能触发 AI 互动

#### Scenario: 配置保存
- **WHEN** 用户填写并保存 API 配置
- **THEN** 配置持久化到 localStorage，下次访问自动加载

### Requirement: AI 角色提示词
系统 SHALL 为每个角色编写精心设计的 system prompt，包含性格设定、说话风格、典型口头禅、价值观倾向、回复约束（中文、短句、口语化、不暴露 AI 身份）。

#### Scenario: 角色一致性
- **WHEN** 同一角色多次评论
- **THEN** 语气、用词、态度保持一致，符合角色档案

## MODIFIED Requirements
无

## REMOVED Requirements
无
