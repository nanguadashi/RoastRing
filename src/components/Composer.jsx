// 朋友圈动态发布器（Task 4）

import { useState, useRef } from 'react';
import { useStore } from '../store';

export default function Composer() {
  // 内部从 store 获取 user 与 addPost
  const user = useStore((s) => s.user);
  const addPost = useStore((s) => s.addPost);

  const [expanded, setExpanded] = useState(false);
  const [text, setText] = useState('');
  const [images, setImages] = useState([]);
  const [errorMsg, setErrorMsg] = useState('');

  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);

  // 点击占位按钮，展开输入区
  const handleExpand = () => {
    setExpanded(true);
    // 下一帧 focus，确保 textarea 已挂载
    setTimeout(() => textareaRef.current?.focus(), 0);
  };

  // 选择图片，读取为 DataURL，最多 9 张
  const handleImageSelect = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const remaining = 9 - images.length;
    if (remaining <= 0) {
      flashError('最多 9 张');
      e.target.value = '';
      return;
    }

    // 超出部分截断并提示
    if (files.length > remaining) {
      flashError('最多 9 张');
    }

    const filesToAdd = files.slice(0, remaining);
    filesToAdd.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setImages((prev) => [...prev, ev.target.result].slice(0, 9));
      };
      reader.readAsDataURL(file);
    });

    // 清空 input 以便重复选择同一文件
    e.target.value = '';
  };

  // 短暂显示错误提示
  const flashError = (msg) => {
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg(''), 2000);
  };

  // 删除单张图片
  const handleRemoveImage = (index) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  // 发表动态
  const handleSubmit = () => {
    // 文本和图片都为空时不允许发表
    if (!text.trim() && images.length === 0) return;
    addPost(text, images);
    // 清空输入并收起
    setText('');
    setImages([]);
    setExpanded(false);
  };

  // 取消并收起
  const handleCancel = () => {
    setText('');
    setImages([]);
    setExpanded(false);
  };

  // 收起态：显示浅灰色占位按钮
  if (!expanded) {
    return (
      <div className="px-4 py-3">
        <button
          type="button"
          onClick={handleExpand}
          className="w-full text-left text-sm text-wechat-subtext py-2"
        >
          这一刻的想法...
        </button>
      </div>
    );
  }

  // 展开态：文本域 + 图片选择 + 预览 + 发表按钮
  return (
    <div className="px-4 py-3 bg-white">
      <textarea
        ref={textareaRef}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="这一刻的想法..."
        className="w-full min-h-[80px] resize-none outline-none text-sm text-wechat-text placeholder-wechat-subtext"
      />

      {/* 已选图片缩略图预览，3 列网格 */}
      {images.length > 0 && (
        <div className="grid grid-cols-3 gap-1 mt-2">
          {images.map((img, idx) => (
            <div key={idx} className="relative aspect-square">
              <img
                src={img}
                alt=""
                className="w-full h-full object-cover rounded"
              />
              {/* 右上角删除按钮 */}
              <button
                type="button"
                onClick={() => handleRemoveImage(idx)}
                className="absolute top-0 right-0 w-5 h-5 bg-black/60 text-white rounded-full text-xs flex items-center justify-center leading-none"
                aria-label="删除图片"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {/* 错误提示 */}
      {errorMsg && (
        <div className="mt-2 text-xs text-red-500">{errorMsg}</div>
      )}

      <div className="flex items-center justify-between mt-3">
        {/* 图片选择按钮（hidden input 触发） */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={images.length >= 9}
            className="w-8 h-8 border border-wechat-divider rounded flex items-center justify-center text-wechat-subtext disabled:opacity-40"
            aria-label="选择图片"
          >
            📷
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handleImageSelect}
          />
        </div>

        {/* 取消 + 发表 */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCancel}
            className="px-3 py-1 text-sm text-wechat-subtext"
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!text.trim() && images.length === 0}
            className="px-4 py-1 text-sm text-white bg-wechat-green rounded disabled:opacity-50"
          >
            发表
          </button>
        </div>
      </div>
    </div>
  );
}
