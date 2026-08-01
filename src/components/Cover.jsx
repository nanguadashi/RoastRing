// 朋友圈顶部封面与用户信息（Task 3）

// 默认封面图（Unsplash 渐变背景，加载失败时降级到灰色）
const DEFAULT_COVER_URL =
  'https://images.unsplash.com/photo-1557683316-97369ad9995b?w=800&q=80';

export default function Cover({ user }) {
  return (
    // mb-10 (40px) 用来给半压在封面底部的头像留出空间
    <div className="relative w-full mb-10">
      {/* 封面图，高 280px，占满宽度 */}
      <div
        className="w-full h-[280px] bg-cover bg-center bg-gray-300"
        style={{ backgroundImage: `url(${DEFAULT_COVER_URL})` }}
      />

      {/* 右下角用户昵称 + 圆形头像，头像半压在封面底部 */}
      <div
        className="absolute right-3 flex items-center gap-2"
        style={{ bottom: '-40px' }}
      >
        {/* 昵称：白色，右侧贴边，加阴影提升对比度 */}
        <span
          className="text-white text-base font-medium"
          style={{ textShadow: '0 1px 3px rgba(0,0,0,0.6)' }}
        >
          {user.name}
        </span>

        {/* 圆形头像 80px，emoji 居中在彩色背景上 */}
        <div
          className="w-20 h-20 rounded-full flex items-center justify-center text-4xl border-2 border-white shadow-md"
          style={{ backgroundColor: user.avatarColor }}
        >
          {user.avatar}
        </div>
      </div>
    </div>
  );
}
