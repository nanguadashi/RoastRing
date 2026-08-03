// AI 互动引擎（Task 10）
// 在用户新动态发布后，驱动 AI 角色按各自概率点赞、评论，并在 enableAIReply 时触发楼中楼回复链。
// 所有 LLM 调用均 try/catch，失败静默忽略，不污染 UI。

import { useStore } from '../store';
import { CHARACTERS } from '../characters';
import { callLLM, isApiConfigured } from './llm';

// ===== 工具函数 =====

// 生成 [min, max] 闭区间内的随机整数
function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// 按概率返回 true/false（prob ∈ [0, 1]）
export function pickByProbability(prob) {
  return Math.random() < prob;
}

// 延迟工具
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// 从数组中随机选取 n 个不重复元素
function pickRandom(arr, n) {
  const pool = arr.slice();
  const result = [];
  while (pool.length > 0 && result.length < n) {
    const idx = Math.floor(Math.random() * pool.length);
    result.push(pool.splice(idx, 1)[0]);
  }
  return result;
}

// 把角色对象转换为 store 中通用的 author 结构
function toAuthor(character) {
  return {
    id: character.id,
    name: character.name,
    avatar: character.avatar,
    avatarColor: character.avatarColor
  };
}

// 构造评论生成的 user prompt
function buildUserPromptForComment(post, comments = []) {
  const commentLines =
    comments.length === 0
      ? '暂无'
      : comments.map((c) => `- ${c.author.name}: ${c.text}`).join('\n');
  return [
    `朋友圈动态：${post.text}`,
    '',
    '已有评论：',
    commentLines,
    '',
    '请用你的角色口吻发表一条评论（最多 2 句话，简体中文，口语化，不要 emoji）。'
  ].join('\n');
}

// 构造楼中楼回复生成的 user prompt
function buildUserPromptForReply(post, parentComment, contextComments = []) {
  const commentLines =
    contextComments.length === 0
      ? '暂无'
      : contextComments.map((c) => `- ${c.author.name}: ${c.text}`).join('\n');
  return [
    `朋友圈动态：${post.text}`,
    '',
    `${parentComment.author.name} 评论了：${parentComment.text}`,
    '',
    '其他评论：',
    commentLines,
    '',
    `请用你的角色口吻回复 ${parentComment.author.name} 的评论（最多 2 句话，简体中文，口语化，不要 emoji）。`
  ].join('\n');
}

// ===== 对外导出的核心函数 =====

// 从 LLM 文本回复中提取 JSON 对象（容忍前后多余文字 / 代码块包裹）
function extractJSON(text) {
  if (!text) return null;
  // 优先匹配 ```json ... ``` 或 ``` ... ``` 代码块
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) {
    try { return JSON.parse(fenceMatch[1].trim()); } catch (_) {}
  }
  // 退化：匹配第一个 { ... } 片段
  const braceMatch = text.match(/\{[\s\S]*\}/);
  if (braceMatch) {
    try { return JSON.parse(braceMatch[0]); } catch (_) {}
  }
  // 最后尝试整体解析
  try { return JSON.parse(text.trim()); } catch (_) {}
  return null;
}

/**
 * AI 决策：针对一条新动态，一次调用同时决定是否点赞 + 是否评论。
 * 仅对 character.useAIDecision === true 的角色使用。
 * 判断标准：话题契合度 + 性格是否想发声，两者都满足才行动。
 *
 * @param {Object} post 动态对象
 * @param {Object} character 角色对象（需含 useAIDecision / focusTopics）
 * @param {Object} settings 配置
 * @returns {Promise<{like: boolean, comment: boolean}>} 决策结果；失败返回 null
 */
export async function decideActionsByAI(post, character, settings) {
  try {
    const userPrompt = [
      `朋友圈动态：${post.text}`,
      '',
      `你的关注领域：${character.focusTopics || '社会通用话题'}`,
      '',
      '请按你的性格和关注领域判断对这条动态的反应：',
      '1. 话题是否在你关心的领域内？',
      '2. 你的性格会让你想对此发声吗？',
      '两个条件都满足才执行对应动作。',
      '',
      '只返回 JSON，不要任何其他内容：',
      '{"like": true或false, "comment": true或false, "reason": "10字内理由"}',
      '- like: 是否点赞（赞同或阴阳怪气都算）',
      '- comment: 是否评论'
    ].join('\n');

    const text = await callLLM(character.systemPrompt, userPrompt, settings);
    const parsed = extractJSON(text);
    if (!parsed) {
      console.warn(`[${character.name}] AI决策返回无法解析:`, text?.slice(0, 100));
      return null;
    }
    return {
      like: Boolean(parsed.like),
      comment: Boolean(parsed.comment)
    };
  } catch (err) {
    console.error(`[${character.name}] AI决策(点赞/评论)失败：`, err.message);
    return null;
  }
}

/**
 * AI 决策：楼中楼场景，决定是否回复某条评论。
 * 仅对 character.useAIDecision === true 的角色使用。
 *
 * @param {Object} post 动态对象
 * @param {Object} parentComment 被回复的评论
 * @param {Object} character 角色对象
 * @param {Object} settings 配置
 * @returns {Promise<boolean>} 是否回复；失败返回 null
 */
export async function decideReplyByAI(post, parentComment, character, settings) {
  try {
    const userPrompt = [
      `朋友圈动态：${post.text}`,
      '',
      `${parentComment.author.name} 评论了：${parentComment.text}`,
      '',
      `你的关注领域：${character.focusTopics || '社会通用话题'}`,
      '',
      '请按你的性格和关注领域判断：',
      '1. 这条评论涉及的话题是否在你关心的领域？',
      '2. 你的性格会让你想回应他吗？',
      '两个条件都满足才回复。',
      '',
      '只返回 JSON，不要任何其他内容：',
      '{"reply": true或false, "reason": "10字内理由"}'
    ].join('\n');

    const text = await callLLM(character.systemPrompt, userPrompt, settings);
    const parsed = extractJSON(text);
    if (!parsed) {
      console.warn(`[${character.name}] AI决策(回复)返回无法解析:`, text?.slice(0, 100));
      return null;
    }
    return Boolean(parsed.reply);
  } catch (err) {
    console.error(`[${character.name}] AI决策(回复)失败：`, err.message);
    return null;
  }
}

/**
 * 判断角色的点赞意图：真心赞同 vs 阴阳怪气
 * @param {Object} post 动态对象
 * @param {Object} character 角色对象
 * @param {Object} settings 配置
 * @returns {Promise<'agree'|'sarcastic'>} 点赞类型
 */
export async function determineLikeType(post, character, settings) {
  try {
    const userPrompt = [
      `朋友圈动态：${post.text}`,
      '',
      '请用你的人物性格判断：你对这条动态是什么态度？',
      '- 如果你是真心赞同/喜欢/认可，回复"赞同"',
      '- 如果你只是阴阳怪气/反讽/看笑话/表面点赞内心嘲笑，回复"阴阳怪气"',
      '只回复这两个词之一，绝对不要回复其他内容。'
    ].join('\n');

    const text = await callLLM(character.systemPrompt, userPrompt, settings);
    if (text && text.includes('阴阳')) return 'sarcastic';
    return 'agree';
  } catch (err) {
    console.error(`[${character.name}] 点赞类型判断失败：`, err.message);
    // 失败时根据角色性格兜底：攻击型角色倾向阴阳怪气，友好型角色倾向赞同
    // commentProb > 0.7 的攻击型角色更可能阴阳怪气
    if (character.commentProb > 0.7 && character.likeProb < 0.4) return 'sarcastic';
    return 'agree';
  }
}

/**
 * 生成一条 AI 评论
 * @param {Object} post 动态对象
 * @param {Object} character 角色对象
 * @param {Object} settings 配置
 * @param {Array} contextComments 已有评论（作为上下文）
 * @returns {Promise<string|null>} 评论文本，失败返回 null
 */
export async function generateComment(post, character, settings, contextComments = []) {
  try {
    const userPrompt = buildUserPromptForComment(post, contextComments);
    const text = await callLLM(character.systemPrompt, userPrompt, settings);
    return text;
  } catch (err) {
    console.error(`[${character.name}] 评论生成失败：`, err.message);
    return null;
  }
}

/**
 * 生成一条楼中楼回复
 * @param {Object} post 动态对象
 * @param {Object} parentComment 被回复的评论
 * @param {Object} character 角色对象
 * @param {Object} settings 配置
 * @param {Array} contextComments 上下文评论
 * @returns {Promise<string|null>} 回复文本，失败返回 null
 */
export async function generateReply(post, parentComment, character, settings, contextComments = []) {
  try {
    const userPrompt = buildUserPromptForReply(post, parentComment, contextComments);
    const text = await callLLM(character.systemPrompt, userPrompt, settings);
    return text;
  } catch (err) {
    console.error(`[${character.name}] 回复生成失败：`, err.message);
    return null;
  }
}

/**
 * 用户对某条评论做出回复后，AI 角色对用户的回复做出回应。
 * 被回复的 AI 角色必须回应（100%），同时随机选 0-2 个其他角色加入。
 *
 * @param {Object} post 动态对象
 * @param {Object} userComment 用户刚发的评论（replyTo 指向被回复的评论 id）
 * @param {Object} settings 配置
 */
export async function triggerUserCommentReply(post, userComment, settings) {
  if (!isApiConfigured(settings)) return;
  if (!post?.id || !userComment?.id) return;
  if (!settings.enableAIReply) return;

  // 根据 settings.enabledCharacterIds 筛选激活的角色
  const enabledIds = settings.enabledCharacterIds || [];
  const activeCharacters = CHARACTERS.filter((c) => enabledIds.includes(c.id));
  if (activeCharacters.length === 0) return;

  // 找到被用户回复的那条评论的作者
  const parentComment = post.comments.find((c) => c.id === userComment.replyTo);
  let guaranteedCharacter = null;
  if (parentComment) {
    guaranteedCharacter = activeCharacters.find((c) => c.id === parentComment.author.id);
  }

  // 被回复的 AI 角色处理：
  // - 概率角色：100% 保证回应（排第一个）
  // - AI 决策角色：走 decideReplyByAI 判断是否回应（不保证 100%）
  let otherCandidates = activeCharacters.filter(
    (c) => c.replyProb > 0.3 && c.id !== (guaranteedCharacter?.id)
  );

  // 随机选 0-2 个其他角色一起回复
  const extraCount = randInt(0, Math.min(2, otherCandidates.length));
  const extraPicked = pickRandom(otherCandidates, extraCount);

  // 构建回复列表
  const replyList = [];
  if (guaranteedCharacter) {
    if (guaranteedCharacter.useAIDecision) {
      // AI 决策角色：先判断是否回应，不保证 100%
      const shouldReply = await decideReplyByAI(post, userComment, guaranteedCharacter, settings);
      if (shouldReply) replyList.push(guaranteedCharacter);
    } else {
      // 概率角色：100% 保证回应
      replyList.push(guaranteedCharacter);
    }
  }
  for (const c of extraPicked) {
    if (c.useAIDecision) {
      // AI 决策围观角色：走 AI 判断
      const shouldReply = await decideReplyByAI(post, userComment, c, settings);
      if (shouldReply) replyList.push(c);
    } else if (pickByProbability(c.replyProb)) {
      replyList.push(c);
    }
  }

  // 如果没有可回复的角色（用户回复的不是 AI 角色，也没有其他角色满足条件），静默退出
  if (replyList.length === 0) return;

  for (const character of replyList) {
    // 回复延迟 800-2500ms
    await delay(randInt(800, 2500));

    // 每次重新拿最新 post（避免脏数据 / 已被删除）
    const currentPost = useStore.getState().getPostById(post.id);
    if (!currentPost) return;

    const text = await generateReply(currentPost, userComment, character, settings, currentPost.comments);
    if (!text) continue;

    // 写入楼中楼回复（replyTo 指向用户的评论）
    useStore.getState().addComment(post.id, toAuthor(character), text, userComment.id);

    // 让其他 AI 角色也可以继续回复这个 AI 角色
    if (settings.enableAIReply) {
      const refreshedPost = useStore.getState().getPostById(post.id);
      const lastComment = refreshedPost?.comments[refreshedPost.comments.length - 1] || null;
      if (lastComment) {
        const counter = { count: 0, max: randInt(2, 3) };
        await triggerReplies(post.id, lastComment, settings, activeCharacters, counter);
      }
    }
  }
}

/**
 * 楼中楼回复链：以一条评论为起点，按 replyProb 让其他角色递归回复。
 * 用 counter 控制单条评论下回复链的总长度（达到 max 即停止）。
 *
 * @param {string} postId 动态 id
 * @param {Object} parentComment 被回复的评论
 * @param {Object} settings 配置
 * @param {Array} activeCharacters 当前激活的角色列表（用于排除发言者）
 * @param {{count: number, max: number}} counter 回复链计数器
 */
async function triggerReplies(postId, parentComment, settings, activeCharacters, counter) {
  if (!settings.enableAIReply) return;
  if (!parentComment) return;
  // 达到回复链上限则停止
  if (counter.count >= counter.max) return;

  // 排除被回复者本人，避免自己回复自己
  const candidates = activeCharacters.filter((c) => c.id !== parentComment.author.id);
  if (candidates.length === 0) return;

  // 随机选 1-2 个其他角色
  const pickedCount = randInt(1, 2);
  const picked = pickRandom(candidates, pickedCount);

  for (const character of picked) {
    // 再次检查计数器（可能已被前一轮递归填满）
    if (counter.count >= counter.max) return;

    // 分流：AI 决策角色走 decideReplyByAI，其他角色走 replyProb 概率
    if (character.useAIDecision) {
      const currentPost0 = useStore.getState().getPostById(postId);
      if (!currentPost0) return;
      const shouldReply = await decideReplyByAI(currentPost0, parentComment, character, settings);
      if (!shouldReply) continue; // 决策失败或决定不回复，跳过
    } else {
      if (!pickByProbability(character.replyProb)) continue;
    }

    // 回复延迟 800-2500ms
    const replyDelay = randInt(800, 2500);
    await delay(replyDelay);

    // 每次重新拿最新 post，避免脏数据 / 已被删除
    const currentPost = useStore.getState().getPostById(postId);
    if (!currentPost) return;

    const text = await generateReply(currentPost, parentComment, character, settings, currentPost.comments);
    if (!text) continue;

    // 写入楼中楼回复（replyTo 指向被回复评论的 id）
    useStore.getState().addComment(postId, toAuthor(character), text, parentComment.id);
    counter.count += 1;

    // 用刚生成的回复作为下一轮 parent，继续递归延伸回复链
    const refreshedPost = useStore.getState().getPostById(postId);
    const lastComment = refreshedPost?.comments[refreshedPost.comments.length - 1] || null;
    if (lastComment) {
      await triggerReplies(postId, lastComment, settings, activeCharacters, counter);
    }
  }
}

/**
 * 触发 AI 角色对一条新动态的互动（点赞 / 评论 / 楼中楼回复）
 * @param {Object} post 刚发布的动态对象
 * @param {Object} settings 配置对象
 * @param {Function} [onError] 可选错误回调 (err, character)
 */
export async function triggerAIInteraction(post, settings, onError) {
  // 未配置 API 时静默退出，不打扰用户
  if (!isApiConfigured(settings)) return;
  if (!post?.id) return;

  // 根据 settings.enabledCharacterIds 筛选激活的角色
  const enabledIds = settings.enabledCharacterIds || [];
  const activeCharacters = CHARACTERS.filter((c) => enabledIds.includes(c.id));
  if (activeCharacters.length === 0) return;

  // 收集本轮所有任务（点赞 / 评论），每个任务带有自己的触发延迟
  // AI 决策角色（useAIDecision）走 decideActionsByAI 一次性决定点赞+评论；
  // 其他角色走原 pickByProbability 概率机制。
  const tasks = [];

  for (const character of activeCharacters) {
    if (character.useAIDecision) {
      // AI 决策角色：先调 decideActionsByAI 决定点赞/评论，再生成具体任务
      const decision = await decideActionsByAI(post, character, settings);
      if (!decision) continue; // 决策失败则静默跳过本轮
      if (decision.like) {
        tasks.push({ type: 'like', character, delay: randInt(500, 2000) });
      }
      if (decision.comment) {
        tasks.push({ type: 'comment', character, delay: randInt(1000, 4000) });
      }
    } else {
      // 概率角色：按 likeProb / commentProb 抽签
      if (pickByProbability(character.likeProb)) {
        tasks.push({ type: 'like', character, delay: randInt(500, 2000) });
      }
      if (pickByProbability(character.commentProb)) {
        tasks.push({ type: 'comment', character, delay: randInt(1000, 4000) });
      }
    }
  }

  if (tasks.length === 0) return;

  // 按延迟时间升序排列，依次触发（多角色错开，避免同时打 API）
  tasks.sort((a, b) => a.delay - b.delay);

  // 追踪 LLM 相关任务的成败（like 的 determineLikeType 和 comment 的 generateComment 都需要 API）
  let llmCallCount = 0;     // 总共尝试调 LLM 的次数
  let llmSuccessCount = 0;  // 成功次数
  let firstErrorMessage = ''; // 第一个失败原因（用于精确定位问题）

  // 顺序执行：用 delta 延迟保证每个任务在正确的时间点触发
  let elapsed = 0;
  for (const task of tasks) {
    const wait = task.delay - elapsed;
    if (wait > 0) {
      await delay(wait);
      elapsed = task.delay;
    }

    // 每次重新获取最新 post（点赞 / 评论可能已被其他任务修改，或 post 已被删除）
    const currentPost = useStore.getState().getPostById(post.id);
    if (!currentPost) return;

    try {
      if (task.type === 'like') {
        // 先询问 AI 角色是赞同还是阴阳怪气，再执行点赞
        llmCallCount++;
        const likeType = await determineLikeType(currentPost, task.character, settings);
        llmSuccessCount++;
        useStore.getState().addLike(post.id, toAuthor(task.character), likeType);
      } else if (task.type === 'comment') {
        llmCallCount++;
        const text = await generateComment(currentPost, task.character, settings, currentPost.comments);
        llmSuccessCount++;
        if (!text) continue;

        // 写入评论
        useStore.getState().addComment(post.id, toAuthor(task.character), text, null);

        // 触发楼中楼回复链：以刚生成的评论为起点
        if (settings.enableAIReply) {
          const refreshedPost = useStore.getState().getPostById(post.id);
          const lastComment = refreshedPost?.comments[refreshedPost.comments.length - 1] || null;
          if (lastComment) {
            // 每条评论触发一条独立回复链，链长度 2-5 随机
            const counter = { count: 0, max: randInt(2, 5) };
            await triggerReplies(post.id, lastComment, settings, activeCharacters, counter);
          }
        }
      }
    } catch (err) {
      // 记录首个失败原因
      if (!firstErrorMessage) {
        firstErrorMessage = err.message || String(err);
      }
      // 单个任务失败不影响其他任务
      console.error(`[${task.character.name}] ${task.type} 任务失败：`, err.message);
      if (typeof onError === 'function') {
        try {
          onError(err, task.character);
        } catch (_) {
          // 忽略回调本身的错误
        }
      }
    }
  }

  // 所有任务完成后：如果至少发起过一次 LLM 调用但无一成功，上报具体失败原因
   if (llmCallCount > 0 && llmSuccessCount === 0 && typeof onError === 'function') {
     try {
       onError(new Error(firstErrorMessage || '网络错误：无法连接到 API'));
     } catch (_) {
       // 忽略回调本身的错误
     }
   }
}
