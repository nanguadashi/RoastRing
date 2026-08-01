// d:\编程\朋友圈模拟器\src\store\index.js
// 朋友圈模拟器全局状态管理（Zustand）

import { create } from 'zustand';
import { USER, CHARACTERS } from '../characters';
import { API_CONFIG } from '../config';

const SETTINGS_KEY = 'moments-simulator-settings';

const DEFAULT_SETTINGS = {
  apiEndpoint: API_CONFIG.endpoint,
  apiKey: API_CONFIG.key,
  model: API_CONFIG.model,
  enabledCharacterIds: CHARACTERS.map((c) => c.id), // 默认全选
  enableAIReply: true,
  replyDelay: 2000
};

// 从 localStorage 读取 settings 并与默认值合并
// API 配置始终以 config.js 为准，其他字段可从 localStorage 覆盖
function loadSettingsFromStorage() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const stored = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      enabledCharacterIds: stored.enabledCharacterIds ?? DEFAULT_SETTINGS.enabledCharacterIds,
      enableAIReply: stored.enableAIReply ?? DEFAULT_SETTINGS.enableAIReply,
      replyDelay: stored.replyDelay ?? DEFAULT_SETTINGS.replyDelay
    };
  } catch (e) {
    return { ...DEFAULT_SETTINGS };
  }
}

// 生成带前缀的唯一 ID
function generateId(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export const useStore = create((set, get) => ({
  // ===== State =====
  user: { ...USER },
  posts: [],
  settings: loadSettingsFromStorage(),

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
    set((state) => ({ posts: [newPost, ...state.posts] }));
    return newPost;
  },

  // 删除指定动态
  removePost: (postId) => {
    set((state) => ({ posts: state.posts.filter((p) => p.id !== postId) }));
  },

  // 给指定动态加点赞（如已点过则忽略），likeType 可选 'agree' | 'sarcastic'，默认 'agree'
  addLike: (postId, author, likeType = 'agree') => {
    set((state) => ({
      posts: state.posts.map((p) => {
        if (p.id !== postId) return p;
        if (p.likes.some((l) => l.id === author?.id)) return p;
        return { ...p, likes: [...p.likes, { ...author, likeType }] };
      })
    }));
  },

  // 取消点赞（按作者 id）
  removeLike: (postId, authorId) => {
    set((state) => ({
      posts: state.posts.map((p) => {
        if (p.id !== postId) return p;
        return { ...p, likes: p.likes.filter((l) => l.id !== authorId) };
      })
    }));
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
    set((state) => ({
      posts: state.posts.map((p) => {
        if (p.id !== postId) return p;
        return { ...p, comments: [...p.comments, newComment] };
      })
    }));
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
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(get().settings));
    } catch (e) {
      // 忽略写入异常（SSR / 隐私模式 / 配额超限等）
    }
  },

  // 从 localStorage 读取配置覆盖当前 settings
  loadSettings: () => {
    set({ settings: loadSettingsFromStorage() });
  },

  // ===== User Actions =====

  // 更新用户基本信息（昵称、头像等）
  updateUser: (partial) => {
    set((state) => ({ user: { ...state.user, ...partial } }));
  }
}));
