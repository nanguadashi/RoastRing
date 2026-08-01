// 朋友圈模拟器主页面（Task 12）
// 组合：顶部 sticky 头部 + Cover + Feed + 底部 sticky Composer + 设置抽屉
// 接入 AI 互动引擎：用户新动态发布后自动触发 triggerAIInteraction

import { useEffect, useRef, useState } from 'react';
import { useStore } from './store';
import { triggerAIInteraction } from './services/aiEngine';
import Cover from './components/Cover';
import Feed from './components/Feed';
import Composer from './components/Composer';
import Settings from './components/Settings';

export default function App() {
  const user = useStore((s) => s.user);
  const settings = useStore((s) => s.settings);
  const posts = useStore((s) => s.posts);

  // 设置抽屉开关
  const [settingsOpen, setSettingsOpen] = useState(false);
  // 轻量 toast 提示
  const [toast, setToast] = useState('');

  // 滚动容器引用（用于发布后滚到顶部）
  const scrollRef = useRef(null);
  // 上一次处理过的最新动态 id（用于去重，避免重复触发 AI 互动）
  const lastPostIdRef = useRef(null);

  // 首次访问：无需额外操作，设置可通过齿轮按钮手动打开

  // 监听 posts 变化：用户新发布动态时滚到顶部 + 触发 AI 互动
  useEffect(() => {
    if (posts.length === 0) return;
    const latestPost = posts[0];

    // 仅处理用户新发布的动态（id 发生变化时）
    if (
      latestPost.id !== lastPostIdRef.current &&
      latestPost.author?.id === 'user'
    ) {
      lastPostIdRef.current = latestPost.id;

      // 发布后滚动到顶部
      scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });

      // 异步触发 AI 互动，错误通过 onError 回调通知用户
      triggerAIInteraction(latestPost, settings, (err) => {
        const msg = err?.message || String(err);
        if (msg.includes('API Key')) {
          showToast('请在 Cloudflare 设置环境变量 API_KEY');
        } else if (msg.includes('网络错误')) {
          showToast('网络连接失败，请检查 API 配置');
        } else {
          showToast('AI 互动失败，请检查设置');
        }
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [posts]);

  // 简单 toast：2 秒后自动消失
  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 2000);
  }

  return (
    <div className="min-h-screen bg-wechat-bg flex justify-center">
      <div
        ref={scrollRef}
        className="w-full max-w-[420px] bg-white min-h-screen relative shadow-lg overflow-y-auto"
      >
        {/* 顶部 sticky 头部：白底 44px，标题居中，右侧齿轮按钮 */}
        <header className="sticky top-0 z-30 bg-white border-b border-wechat-divider h-11 flex items-center justify-center px-4">
          <h1 className="text-[17px] font-semibold text-wechat-text">朋友圈</h1>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="absolute right-3 text-wechat-subtext hover:text-wechat-text text-xl leading-none"
            aria-label="设置"
          >
            ⚙
          </button>
        </header>

        {/* 封面 + 用户信息 */}
        <Cover user={user} />

        {/* 信息流 */}
        <Feed />

        {/* 底部发布器：sticky 跟随滚动，固定在容器底部 */}
        <div className="sticky bottom-0 z-20 bg-white border-t border-wechat-divider">
          <Composer />
        </div>

        {/* Toast 提示：居中浮层 */}
        {toast && (
          <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2 bg-black/70 text-white text-sm rounded shadow-lg whitespace-nowrap pointer-events-none">
            {toast}
          </div>
        )}
      </div>

      {/* 设置抽屉 */}
      <Settings open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
