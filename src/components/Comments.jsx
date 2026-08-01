// 点赞与评论区（Task 6）
// 导出两个组件：LikeList 和 CommentList
// 视觉上两者会被外层包在同一个灰色背景块中，中间有横线分隔

// 点赞列表：按 likeType 分组（赞同 ❤ vs 阴阳怪气 😏）
export function LikeList({ likes, showDivider = false }) {
  if (!likes || likes.length === 0) return null;

  const agreeLikes = likes.filter((l) => l.likeType !== 'sarcastic');
  const sarcasticLikes = likes.filter((l) => l.likeType === 'sarcastic');

  return (
    <div
      className={`px-2 py-1.5 ${
        showDivider ? 'border-b border-wechat-divider' : ''
      }`}
    >
      <div className="flex items-start gap-1.5 flex-wrap">
        {/* 赞同点赞 */}
        {agreeLikes.length > 0 && (
          <>
            <span className="text-red-500 text-sm leading-6 flex-shrink-0">❤</span>
            {agreeLikes.map((like, idx) => (
              <span key={like.id} className="inline-flex items-center gap-1">
                <span
                  className="inline-flex w-[22px] h-[22px] rounded-full items-center justify-center text-[11px]"
                  style={{ backgroundColor: like.avatarColor }}
                >
                  {like.avatar}
                </span>
                <span className="text-wechat-green font-medium text-[13px]">
                  {like.name}
                </span>
                {idx < agreeLikes.length - 1 && (
                  <span className="text-wechat-subtext text-[13px]">,</span>
                )}
              </span>
            ))}
            {sarcasticLikes.length > 0 && (
              <span className="text-wechat-subtext text-[13px]">,</span>
            )}
          </>
        )}

        {/* 阴阳怪气点赞 */}
        {sarcasticLikes.length > 0 && (
          <>
            {agreeLikes.length === 0 && (
              <span className="text-orange-400 text-sm leading-6 flex-shrink-0">😏</span>
            )}
            {sarcasticLikes.map((like, idx) => (
              <span key={like.id} className="inline-flex items-center gap-1">
                {agreeLikes.length === 0 && (
                  <span
                    className="inline-flex w-[22px] h-[22px] rounded-full items-center justify-center text-[11px]"
                    style={{ backgroundColor: like.avatarColor }}
                  >
                    {like.avatar}
                  </span>
                )}
                <span className="text-wechat-green font-medium text-[13px]">
                  {agreeLikes.length === 0 ? like.name : `${like.name}💅`}
                </span>
                {idx < sarcasticLikes.length - 1 && (
                  <span className="text-wechat-subtext text-[13px]">,</span>
                )}
              </span>
            ))}
          </>
        )}
      </div>
    </div>
  );
}

// 评论列表：每条评论 昵称（绿色加粗）+ ": " + 文本（黑色）
// 楼中楼：replyTo 不为 null 的评论缩进 12px，前缀 "回复 @昵称: "
export function CommentList({ comments, onReply }) {
  if (!comments || comments.length === 0) return null;

  return (
    <div className="px-2 py-1.5">
      {comments.map((comment) => {
        // 查找被回复的父评论
        const parentComment = comment.replyTo
          ? comments.find((c) => c.id === comment.replyTo)
          : null;

        return (
          <div
            key={comment.id}
            className="text-[13px] leading-[1.6]"
            onClick={() => onReply?.(comment)}
          >
            {/* 评论者昵称 */}
            <span className="text-wechat-green font-bold">
              {comment.author.name}
            </span>
            {/* 楼中楼：谁回复谁 */}
            {comment.replyTo && parentComment && (
              <span className="text-wechat-subtext">
                {' '}回复 @{parentComment.author.name}
              </span>
            )}
            <span className="text-wechat-text">: {comment.text}</span>
          </div>
        );
      })}
    </div>
  );
}
