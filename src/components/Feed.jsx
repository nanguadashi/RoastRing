// 信息流容器（Task 7）

import { useStore } from '../store';
import PostCard from './PostCard';

export default function Feed({ isLoading = false }) {
  // posts 数组在 store 里已按时间倒序排列
  const posts = useStore((s) => s.posts);

  // 空状态：居中灰色提示
  if (posts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-wechat-subtext text-sm">
        <span>发布第一条动态来开始对骂练习</span>
      </div>
    );
  }

  return (
    // 顶部 padding + 底部 padding（避开 Composer）
    <div className="pt-2 pb-16">
      {posts.map((post) => (
        // 每条动态之间 10px 灰色间隔
        <div key={post.id} className="mb-2.5">
          <PostCard post={post} />
        </div>
      ))}

      {/* 加载/思考中状态：加载动画 */}
      {isLoading && (
        <div className="flex items-center justify-center py-4 text-wechat-subtext text-sm">
          <span className="animate-pulse">AI 思考中...</span>
        </div>
      )}
    </div>
  );
}
