// d:\编程\朋友圈模拟器\src\store\index.js
// 朋友圈模拟器全局状态管理（Zustand）

import { create } from 'zustand';
import { USER, CHARACTERS } from '../characters';
import { API_CONFIG } from '../config';

const SETTINGS_KEY = 'moments-simulator-settings';
const POSTS_KEY = 'moments-simulator-posts';
const USER_KEY = 'moments-simulator-user';
const MAX_CACHED_POSTS = 50; // 最多缓存 50 条动态，防止 localStorage 溢出

const DEFAULT_SETTINGS = {
  apiEndpoint: API_CONFIG.endpoint,
  model: API_CONFIG.model,
  enabledCharacterIds: CHARACTERS.map((c) => c.id), // 默认全选
  enableAIReply: true,
  replyDelay: 2000
};

// 从 localStorage 安全读取并解析 JSON
function safeGetJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (e) {
    return fallback;
  }
}

// 安全写入 JSON 到 localStorage
function safeSetJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    // 忽略写入异常（SSR / 隐私模式 / 配额超限等）
  }
}

// 从 localStorage 读取 settings 并与默认值合并
// API endpoint / model 以 config.js 为准，其他字段可从 localStorage 覆盖
function loadSettingsFromStorage() {
  const stored = safeGetJSON(SETTINGS_KEY, null);
  if (!stored) return { ...DEFAULT_SETTINGS };
  return {
    ...DEFAULT_SETTINGS,
    enabledCharacterIds: stored.enabledCharacterIds ?? DEFAULT_SETTINGS.enabledCharacterIds,
    enableAIReply: stored.enableAIReply ?? DEFAULT_SETTINGS.enableAIReply,
    replyDelay: stored.replyDelay ?? DEFAULT_SETTINGS.replyDelay
  };
}

// 从 localStorage 加载缓存的 posts
function loadPostsFromStorage() {
  const posts = safeGetJSON(POSTS_KEY, []);
  return Array.isArray(posts) ? posts : [];
}

// 从 localStorage 加载缓存的 user
function loadUserFromStorage() {
  const user = safeGetJSON(USER_KEY, null);
  return user && user.id === 'user' ? user : { ...USER };
}

// 生成带前缀的唯一 ID
function generateId(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export const useStore = create((set, get) => ({
  // ===== State =====
  user: loadUserFromStorage(),
  posts: loadPostsFromStorage(),
  settings: loadSettingsFromStorage(),

  // ===== Post Actions =====

  // ===== 内部缓存写入 =====
  // 将 posts 写入 localStorage（截断到 MAX_CACHED_POSTS）
  _savePosts: (posts) => {
    const toSave = posts.length > MAX_CACHED_POSTS ? posts.slice(0, MAX_CACHED_POSTS) : posts;
    safeSetJSON(POSTS_KEY, toSave);
  },

  // ===== Post Actions =====

  // 创建新动态并加到 posts 数组开头（最新在前），返回新 post 对象
  addPost: (text, images = []) => {
    const newPost = {
      id: generateId('post'),
      author: { ...get().user },
      text: String(text ?? ''),
      images: Array.isArray(images) ? images.slice(0, 9) : [],
      createdAt: Date.now(),
      likes: [],
      comments: []
    };
    set((state) => {
      const next = [newPost, ...state.posts];
      get()._savePosts(next);
      return { posts: next };
    });
    return newPost;
  },

  // 删除指定动态
  removePost: (postId) => {
    set((state) => {
      const next = state.posts.filter((p) => p.id !== postId);
      get()._savePosts(next);
      return { posts: next };
    });
  },

  // 给指定动态加点赞（如已点过则忽略），likeType 可选 'agree' | 'sarcastic'，默认 'agree'
  addLike: (postId, author, likeType = 'agree') => {
    set((state) => {
      const next = state.posts.map((p) => {
        if (p.id !== postId) return p;
        if (p.likes.some((l) => l.id === author?.id)) return p;
        return { ...p, likes: [...p.likes, { ...author, likeType }] };
      });
      get()._savePosts(next);
      return { posts: next };
    });
  },

  // 取消点赞（按作者 id）
  removeLike: (postId, authorId) => {
    set((state) => {
      const next = state.posts.map((p) => {
        if (p.id !== postId) return p;
        return { ...p, likes: p.likes.filter((l) => l.id !== authorId) };
      });
      get()._savePosts(next);
      return { posts: next };
    });
  },

  // 给指定动态加评论，replyToCommentId 可选（楼中楼回复时为被回复的评论 id）
  addComment: (postId, author, text, replyToCommentId = null) => {
    const newComment = {
      id: generateId('comment'),
      author: { ...author },
      text: String(text ?? ''),
      createdAt: Date.now(),
      replyTo: replyToCommentId,
      replies: []
    };
    set((state) => {
      const next = state.posts.map((p) => {
        if (p.id !== postId) return p;
        return { ...p, comments: [...p.comments, newComment] };
      });
      get()._savePosts(next);
      return { posts: next };
    });
    return newComment;
  },

  // 返回 posts（zustand 直接用 useStore(state => state.posts) 即可，但保留此方法）
  getPosts: () => get().posts,

  // 按 id 查找动态
  getPostById: (postId) => get().posts.find((p) => p.id === postId),

  // ===== Settings Actions =====

  // 部分更新 settings
  updateSettings: (partial) => {
    set((state) => ({
      settings: { ...state.settings, ...partial }
    }));
  },

  // 重置为默认值
  resetSettings: () => {
    set({ settings: { ...DEFAULT_SETTINGS } });
  },

  // 将当前 settings 写入 localStorage
  saveSettings: () => {
    safeSetJSON(SETTINGS_KEY, get().settings);
  },

  // 从 localStorage 读取配置覆盖当前 settings
  loadSettings: () => {
    set({ settings: loadSettingsFromStorage() });
  },

  // ===== User Actions =====

  // 更新用户基本信息（昵称、头像等）
  updateUser: (partial) => {
    set((state) => {
      const next = { ...state.user, ...partial };
      safeSetJSON(USER_KEY, next);
      return { user: next };
    });
  },

  // ===== Cache Actions =====

  // 清除本地缓存（posts + user），重置为初始状态
  clearCache: () => {
    try {
      localStorage.removeItem(POSTS_KEY);
      localStorage.removeItem(USER_KEY);
    } catch (e) {
      // 忽略异常
    }
    set({ posts: [], user: { ...USER } });
  },

  // 获取缓存信息（用于 UI 展示）
  getCacheInfo: () => {
    const posts = get().posts;
    try {
      const raw = localStorage.getItem(POSTS_KEY);
      const cachedSize = raw ? new Blob([raw]).size : 0;
      return {
        postCount: posts.length,
        commentCount: posts.reduce((sum, p) => sum + (p.comments?.length || 0), 0),
        maxPosts: MAX_CACHED_POSTS,
        cachedSizeKB: (cachedSize / 1024).toFixed(1)
      };
    } catch (e) {
      return {
        postCount: posts.length,
        commentCount: posts.reduce((sum, p) => sum + (p.comments?.length || 0), 0),
        maxPosts: MAX_CACHED_POSTS,
        cachedSizeKB: '0'
      };
    }
  }
}));
