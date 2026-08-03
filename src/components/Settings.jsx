// 设置面板（Drawer 模态，Task 11）

import { useState, useEffect } from 'react';
import { useStore } from '../store';
import { testConnection } from '../services/llm';
import { CHARACTERS } from '../characters';
import { API_CONFIG } from '../config';

// 缓存信息展示组件
function CacheInfo() {
  const info = useStore((s) => s.getCacheInfo)();
  return (
    <div className="text-xs text-wechat-subtext space-y-0.5">
      <p>缓存动态 {info.postCount} 条（上限 {info.maxPosts}），共 {info.commentCount} 条评论</p>
      <p>占用空间约 {info.cachedSizeKB} KB</p>
    </div>
  );
}

export default function Settings({ open, onClose }) {
  // 从 store 读取 settings 与 actions
  const settings = useStore((s) => s.settings);
  const updateSettings = useStore((s) => s.updateSettings);
  const resetSettings = useStore((s) => s.resetSettings);
  const saveSettings = useStore((s) => s.saveSettings);
  const clearCache = useStore((s) => s.clearCache);

  // draft 状态：编辑中的配置副本，点保存才写入 store
  const [draft, setDraft] = useState(settings);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null); // { success, message }
  const [toastText, setToastText] = useState('');

  // 打开时同步当前 settings 到 draft，并清空测试结果
  useEffect(() => {
    if (open) {
      setDraft(settings);
      setTestResult(null);
    }
  }, [open]);

  // 更新 draft 单个字段
  const updateDraft = (key, value) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  // 测试连接：调用 testConnection(draft) 并展示结果
  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const result = await testConnection(draft);
      setTestResult(result);
    } catch (err) {
      setTestResult({ success: false, message: err?.message || '测试失败' });
    } finally {
      setTesting(false);
    }
  };

  // 保存：写入 store + localStorage，然后关闭抽屉
  const handleSave = () => {
    updateSettings(draft);
    saveSettings();
    onClose();
  };

  // 重置：重置 store 为默认值并同步到 draft
  const handleReset = () => {
    resetSettings();
    // resetSettings 同步更新 store，立即读取最新 settings 同步到 draft
    setDraft(useStore.getState().settings);
    setTestResult(null);
  };

  // 清除本地缓存
  const handleClearCache = () => {
    clearCache();
    setToastText('本地缓存已清除');
    setTimeout(() => setToastText(''), 2000);
  };

  return (
    <>
      {/* 全屏遮罩 */}
      <div
        className={`fixed inset-0 bg-black/40 backdrop-blur-sm z-40 transition-opacity duration-300 ${
          open ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      {/* 右侧抽屉 */}
      <div
        className={`fixed top-0 right-0 h-full bg-white shadow-xl z-50 transition-transform duration-300 w-full sm:w-[360px] flex flex-col ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* 顶部标题栏 */}
        <div className="flex items-center justify-between px-4 h-12 border-b border-wechat-divider shrink-0">
          <h2 className="text-[18px] font-bold text-wechat-text">设置</h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center text-wechat-subtext text-xl leading-none"
            aria-label="关闭"
          >
            ×
          </button>
        </div>

        {/* 表单区域 */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {/* API 信息（已硬编码在 src/config.js 中，不可修改） */}
          <div>
            <label className="block text-[14px] text-wechat-subtext mb-1">
              API Endpoint
              <span className="ml-1 text-[11px] text-wechat-subtext">(config.js)</span>
            </label>
            <input
              type="text"
              value={API_CONFIG.endpoint}
              readOnly
              className="w-full px-3 py-2 text-sm bg-gray-50 text-wechat-subtext border border-wechat-divider rounded outline-none cursor-not-allowed"
            />
          </div>

          {/* Model */}
          <div>
            <label className="block text-[14px] text-wechat-subtext mb-1">
              Model
              <span className="ml-1 text-[11px] text-wechat-subtext">(config.js)</span>
            </label>
            <input
              type="text"
              value={API_CONFIG.model}
              readOnly
              className="w-full px-3 py-2 text-sm bg-gray-50 text-wechat-subtext border border-wechat-divider rounded outline-none cursor-not-allowed"
            />
          </div>

          {/* API Key 提示：密钥由 Cloudflare 环境变量管理，不进入代码仓库 */}
          <div className="text-sm text-gray-500 bg-gray-50 px-3 py-2 rounded">
            API Key 由 Cloudflare 环境变量管理（不在代码中）
          </div>

          {/* 选择 AI 角色（多选） */}
          <div>
            <label className="block text-[14px] text-wechat-subtext mb-2">
              选择 AI 角色
              <span className="ml-2 text-xs text-wechat-subtext">
                （已选 {draft.enabledCharacterIds?.length ?? 0}/{CHARACTERS.length}）
              </span>
            </label>
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {CHARACTERS.map((c) => {
                const checked = draft.enabledCharacterIds?.includes(c.id) ?? false;
                return (
                  <label
                    key={c.id}
                    className={`flex items-center gap-2 p-2 rounded cursor-pointer border transition-colors ${
                      checked
                        ? 'bg-green-50 border-wechat-green'
                        : 'bg-white border-wechat-divider'
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="hidden"
                      checked={checked}
                      onChange={() => {
                        const ids = draft.enabledCharacterIds || [];
                        const next = checked
                          ? ids.filter((id) => id !== c.id)
                          : [...ids, c.id];
                        updateDraft('enabledCharacterIds', next);
                      }}
                    />
                    {/* 自定义勾选框 */}
                    <span
                      className={`w-5 h-5 rounded border-2 flex items-center justify-center text-white text-xs flex-shrink-0 transition-colors ${
                        checked
                          ? 'bg-wechat-green border-wechat-green'
                          : 'border-wechat-divider'
                      }`}
                    >
                      {checked && '✓'}
                    </span>
                    {/* 角色头像 */}
                    <span
                      className="w-7 h-7 rounded-full flex items-center justify-center text-xs flex-shrink-0"
                      style={{ backgroundColor: c.avatarColor }}
                    >
                      {c.avatar}
                    </span>
                    {/* 角色信息 */}
                    <div className="flex-1 min-w-0">
                      <div className="text-sm text-wechat-text font-medium truncate">
                        {c.name}
                      </div>
                      <div className="text-[11px] text-wechat-subtext truncate">
                        点赞{c.likeProb * 100}% · 评论{c.commentProb * 100}% · 回复{c.replyProb * 100}%
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
            {/* 快捷操作 */}
            <div className="flex gap-2 mt-2">
              <button
                type="button"
                onClick={() =>
                  updateDraft('enabledCharacterIds', CHARACTERS.map((c) => c.id))
                }
                className="text-xs text-wechat-link"
              >
                全选
              </button>
              <button
                type="button"
                onClick={() => updateDraft('enabledCharacterIds', [])}
                className="text-xs text-wechat-link"
              >
                取消全选
              </button>
            </div>
          </div>

          {/* 是否启用 AI 互相回复（toggle switch） */}
          <div className="flex items-center justify-between">
            <label className="text-[14px] text-wechat-subtext">
              是否启用 AI 互相回复
            </label>
            <button
              type="button"
              role="switch"
              aria-checked={!!draft.enableAIReply}
              onClick={() =>
                updateDraft('enableAIReply', !draft.enableAIReply)
              }
              className={`relative w-11 h-6 rounded-full transition-colors duration-200 select-none ${
                draft.enableAIReply ? 'bg-wechat-green' : 'bg-gray-300'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${
                  draft.enableAIReply ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* 回复延迟（毫秒） */}
          <div>
            <label className="block text-[14px] text-wechat-subtext mb-1">
              回复延迟（毫秒）
            </label>
            <input
              type="number"
              min={500}
              max={10000}
              step={100}
              value={draft.replyDelay ?? 2000}
              onChange={(e) =>
                updateDraft('replyDelay', Number(e.target.value))
              }
              className="w-full px-3 py-2 text-sm bg-white border border-wechat-divider rounded outline-none focus:border-wechat-green"
            />
          </div>

          {/* 本地缓存 */}
          <div>
            <label className="block text-[14px] text-wechat-subtext mb-2">
              本地缓存
            </label>
            <CacheInfo />
            <button
              type="button"
              onClick={handleClearCache}
              className="w-full mt-2 py-2 text-sm text-red-500 bg-red-50 border border-red-200 rounded hover:bg-red-100 transition-colors"
            >
              清除本地缓存
            </button>
          </div>

          {/* 测试连接结果（成功绿色 / 失败红色） */}
          {testResult && (
            <div
              className={`text-sm px-3 py-2 rounded ${
                testResult.success
                  ? 'text-green-700 bg-green-50'
                  : 'text-red-600 bg-red-50'
              }`}
            >
              {testResult.message}
            </div>
          )}
        </div>

        {/* 底部按钮区 */}
        <div className="px-4 py-3 border-t border-wechat-divider space-y-2 shrink-0">
          <button
            type="button"
            onClick={handleTest}
            disabled={testing}
            className="w-full py-2 text-sm text-wechat-text bg-wechat-bg border border-wechat-divider rounded disabled:opacity-50"
          >
            {testing ? '测试中...' : '测试连接'}
          </button>
          <div className="flex gap-2">
            {/* 重置（次要） */}
            <button
              type="button"
              onClick={handleReset}
              className="flex-1 py-2 text-sm text-wechat-text bg-wechat-bg border border-wechat-divider rounded"
            >
              重置
            </button>
            {/* 保存（主按钮，绿色） */}
            <button
              type="button"
              onClick={handleSave}
              className="flex-1 py-2 text-sm text-white bg-wechat-green rounded"
            >
              保存
            </button>
          </div>
        </div>
      </div>

      {/* 缓存清除 toast */}
      {toastText && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 bg-black/70 text-white text-sm rounded shadow-lg whitespace-nowrap pointer-events-none">
          {toastText}
        </div>
      )}
    </>
  );
}
