// 单条动态卡片（Task 5）

import { useState, useRef, useEffect } from 'react';
import { useStore } from '../store';
import { LikeList, CommentList } from './Comments';
import { triggerUserCommentReply } from '../services/aiEngine';

// 时间格式化：刚刚 / X 分钟前 / X 小时前 / X 天前
function formatTime(timestamp) {
  const diff = Date.now() - timestamp;
  if (diff < 60000) return '刚刚';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`;
  return `${Math.floor(diff / 86400000)}天前`;
}

// 图片网格布局：根据数量决定排列方式
function ImageGrid({ images }) {
  const count = images.length;
  if (count === 0) return null;

  // 1 张：大图，最大宽度 60%，最大高度 240px
  if (count === 1) {
    return (
      <div className="mt-2">
        <img
          src={images[0]}
          alt=""
          className="rounded object-cover"
          style={{ maxWidth: '60%', maxHeight: '240px' }}
        />
      </div>
    );
  }

  // 2-3 张：一行排列，每张正方形，单张宽 30%
  if (count <= 3) {
    return (
      <div className="mt-2 flex gap-1">
        {images.map((img, idx) => (
          <img
            key={idx}
            src={img}
            alt=""
            className="rounded object-cover"
            style={{ width: '30%', aspectRatio: '1 / 1' }}
          />
        ))}
      </div>
    );
  }

  // 4 张：2x2 网格
  // 5-9 张：3 列网格（5-6 三列两行，7-9 三列三行即九宫格）
  const gridClass = count === 4 ? 'grid-cols-2' : 'grid-cols-3';
  return (
    <div className={`mt-2 grid ${gridClass} gap-1`}>
      {images.map((img, idx) => (
        <div key={idx} className="aspect-square">
          <img
            src={img}
            alt=""
            className="w-full h-full object-cover rounded"
          />
        </div>
      ))}
    </div>
  );
}

// 灰色两点图标（操作按钮）
function ActionIcon() {
  return (
    <svg width="14" height="4" viewBox="0 0 14 4" className="text-wechat-subtext">
      <circle cx="2" cy="2" r="2" fill="currentColor" />
      <circle cx="12" cy="2" r="2" fill="currentColor" />
    </svg>
  );
}

export default function PostCard({ post }) {
  const user = useStore((s) => s.user);
  const settings = useStore((s) => s.settings);
  const addLike = useStore((s) => s.addLike);
  const removeLike = useStore((s) => s.removeLike);
  const addComment = useStore((s) => s.addComment);

  const [showActions, setShowActions] = useState(false); // 操作浮层
  const [showComments, setShowComments] = useState(false); // 评论输入框展开
  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState(null); // 回复某条评论的 id

  const actionsRef = useRef(null);
  const commentInputRef = useRef(null);

  // 当前用户是否已点赞
  const likedByMe = post.likes.some((l) => l.id === user.id);

  // 点击外部关闭操作浮层
  useEffect(() => {
    if (!showActions) return;
    function handleClickOutside(e) {
      if (actionsRef.current && !actionsRef.current.contains(e.target)) {
        setShowActions(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showActions]);

  // 点赞 / 取消点赞
  const handleLike = () => {
    if (likedByMe) {
      removeLike(post.id, user.id);
    } else {
      addLike(post.id, user);
    }
    setShowActions(false);
  };

  // 点击"评论"：展开评论区并聚焦输入框
  const handleComment = () => {
    setReplyTo(null);
    setShowComments(true);
    setShowActions(false);
    setTimeout(() => commentInputRef.current?.focus(), 100);
  };

  // 点击某条评论：进入回复模式
  const handleReplyClick = (comment) => {
    setReplyTo(comment.id);
    setShowComments(true);
    setTimeout(() => commentInputRef.current?.focus(), 100);
  };

  // 提交评论（含楼中楼回复）
  const handleSubmitComment = () => {
    if (!commentText.trim()) return;
    const newComment = addComment(post.id, user, commentText.trim(), replyTo);
    setCommentText('');
    setReplyTo(null);

    // 触发 AI 角色回复用户的评论
    if (newComment) {
      triggerUserCommentReply(post, newComment, settings);
    }
  };

  // 计算回复目标昵称（用于输入框 placeholder）
  const replyToComment = replyTo
    ? post.comments.find((c) => c.id === replyTo)
    : null;
  const inputPlaceholder = replyToComment
    ? `回复 @${replyToComment.author.name}`
    : '评论';

  const hasLikes = post.likes && post.likes.length > 0;
  const hasComments = post.comments && post.comments.length > 0;
  const showCommentArea = hasLikes || hasComments || showComments;

  return (
    <div className="px-4 py-3 bg-white">
      <div className="flex gap-3">
        {/* 左侧头像 44px */}
        <div
          className="w-11 h-11 rounded-full flex items-center justify-center text-2xl flex-shrink-0"
          style={{ backgroundColor: post.author.avatarColor }}
        >
          {post.author.avatar}
        </div>

        {/* 右侧内容 */}
        <div className="flex-1 min-w-0">
          {/* 作者昵称（加粗黑色 15px） */}
          <div className="text-[15px] font-bold text-wechat-text">
            {post.author.name}
          </div>

          {/* 文本内容（保留换行，深灰色 15px，line-height 1.5） */}
          {post.text && (
            <div
              className="mt-1 text-[15px] text-wechat-text whitespace-pre-wrap"
              style={{ lineHeight: 1.5 }}
            >
              {post.text}
            </div>
          )}

          {/* 图片区 */}
          {post.images && post.images.length > 0 && (
            <ImageGrid images={post.images} />
          )}

          {/* 底部行：左侧时间 + 右侧操作按钮 */}
          <div className="mt-2 flex items-center justify-between relative">
            <span className="text-xs text-wechat-subtext">
              {formatTime(post.createdAt)}
            </span>

            {/* 操作按钮 + 浮层 */}
            <div className="relative" ref={actionsRef}>
              <button
                type="button"
                onClick={() => setShowActions((v) => !v)}
                className="px-1.5 py-0.5 flex items-center"
                aria-label="操作"
              >
                <ActionIcon />
              </button>

              {/* 操作浮层：白底圆角，水平排列"赞 / 评论" */}
              {showActions && (
                <div className="absolute right-0 top-full mt-1 bg-white rounded shadow-lg border border-wechat-divider flex z-20 overflow-hidden">
                  <button
                    type="button"
                    onClick={handleLike}
                    className="px-3 py-1.5 text-xs text-wechat-text hover:bg-gray-50 whitespace-nowrap"
                  >
                    {likedByMe ? '取消' : '赞'}
                  </button>
                  <div className="w-px bg-wechat-divider" />
                  <button
                    type="button"
                    onClick={handleComment}
                    className="px-3 py-1.5 text-xs text-wechat-text hover:bg-gray-50 whitespace-nowrap"
                  >
                    评论
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 评论区（点赞列表 + 评论列表 + 输入框） */}
          {showCommentArea && (
            <div className="mt-2 bg-[#f7f7f7] rounded overflow-hidden">
              <LikeList likes={post.likes} showDivider={hasComments} />
              <CommentList
                comments={post.comments}
                onReply={handleReplyClick}
              />

              {/* 评论输入框（点击"评论"或某条评论时展开） */}
              {showComments && (
                <div className="mt-1 px-2 py-1.5 border-t border-wechat-divider flex gap-2">
                  <input
                    ref={commentInputRef}
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSubmitComment();
                    }}
                    placeholder={inputPlaceholder}
                    className="flex-1 px-2 py-1 text-sm border border-wechat-divider rounded outline-none focus:border-wechat-green"
                  />
                  <button
                    type="button"
                    onClick={handleSubmitComment}
                    disabled={!commentText.trim()}
                    className="px-3 py-1 text-xs text-white bg-wechat-green rounded disabled:opacity-50"
                  >
                    发送
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
