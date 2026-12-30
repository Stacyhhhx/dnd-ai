'use client';

import React, { useState, useEffect } from 'react';
import { X, Sparkles, KeyRound, Check, AlertCircle } from 'lucide-react';
import { PROVIDER_PRESETS } from '@/lib/dnd-rules';
import type { DMProviderPreset, UserSettings } from '@/types/dnd';

interface SettingsModalProps {
  open: boolean;
  initialMode?: 'demo' | 'openai-compatible';
  settings: Omit<UserSettings, 'ownerId' | 'updatedAt'>;
  isSignedIn: boolean;
  saving: boolean;
  onClose: () => void;
  onSave: (next: Omit<UserSettings, 'ownerId' | 'updatedAt'>) => Promise<void>;
}

export function SettingsModal({
  open,
  initialMode,
  settings,
  isSignedIn,
  saving,
  onClose,
  onSave,
}: SettingsModalProps) {
  const [mode, setMode] = useState<'demo' | 'openai-compatible'>(settings.mode);
  const [preset, setPreset] = useState<DMProviderPreset>(settings.preset);
  const [baseUrl, setBaseUrl] = useState(settings.baseUrl);
  const [model, setModel] = useState(settings.model);
  const [apiKey, setApiKey] = useState(settings.apiKey ?? '');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setMode(initialMode ?? settings.mode);
      setPreset(settings.preset);
      setBaseUrl(settings.baseUrl);
      setModel(settings.model);
      setApiKey(settings.apiKey ?? '');
      setError(null);
    }
  }, [open, initialMode, settings]);

  if (!open) return null;

  const handlePresetChange = (nextPreset: DMProviderPreset) => {
    setPreset(nextPreset);
    if (nextPreset !== 'custom') {
      setBaseUrl(PROVIDER_PRESETS[nextPreset].baseUrl);
      setModel(PROVIDER_PRESETS[nextPreset].defaultModel);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (mode === 'openai-compatible') {
      if (!baseUrl.trim().startsWith('http')) {
        setError('请填写以 https:// 开头的有效 API Base URL。');
        return;
      }
      if (!model.trim()) {
        setError('请填写模型名称（例如 deepseek-chat 或 gpt-4o-mini）。');
        return;
      }
      if (!apiKey.trim()) {
        setError('请填写 API Key；如暂未准备 Key，可先切换回「离线剧本演示」。');
        return;
      }
    }
    try {
      await onSave({
        mode,
        preset,
        baseUrl: baseUrl.trim(),
        model: model.trim(),
        apiKey: apiKey.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存设置失败');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dm-settings-title"
    >
      <div className="brass-panel relative w-full max-w-lg rounded-2xl p-6 text-[#f2e8d9]">
        <button
          id="close-settings-btn"
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-[#b9aa96] transition hover:bg-white/5 hover:text-[#f2e8d9]"
          aria-label="关闭设置"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-5 flex items-center gap-2.5">
          <Sparkles className="h-5 w-5 text-[#d4a359]" />
          <h2 id="dm-settings-title" className="font-display text-xl font-semibold tracking-wide">
            AI 地下城主 (DM) 引擎设置
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setMode('openai-compatible')}
              className={`rounded-xl border px-3.5 py-3 text-left transition ${
                mode === 'openai-compatible'
                  ? 'border-[#d4a359] bg-[#d4a359]/15 text-[#f2e8d9]'
                  : 'border-white/10 bg-black/25 text-[#b9aa96] hover:border-white/20'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-sm font-semibold">真实 AI 模型</span>
                <span className="rounded bg-[#d4a359] px-1.5 py-0.5 text-[10px] font-bold text-[#13100e]">
                  推荐
                </span>
              </div>
              <div className="mt-1 text-xs text-[#b9aa96]">
                接入 DeepSeek / OpenAI / 通义千问，完全自由剧情
              </div>
            </button>
            <button
              type="button"
              onClick={() => setMode('demo')}
              className={`rounded-xl border px-3.5 py-3 text-left transition ${
                mode === 'demo'
                  ? 'border-[#d4a359] bg-[#d4a359]/15 text-[#f2e8d9]'
                  : 'border-white/10 bg-black/25 text-[#b9aa96] hover:border-white/20'
              }`}
            >
              <div className="text-sm font-semibold">离线剧本演示</div>
              <div className="mt-1 text-xs text-[#b9aa96]">
                免 API Key · 三幕多结局固定剧本（零 Token）
              </div>
            </button>
          </div>

          {mode === 'openai-compatible' && (
            <div className="space-y-3.5 rounded-xl border border-white/10 bg-black/25 p-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#b9aa96]">
                  快速预设
                </label>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(PROVIDER_PRESETS) as DMProviderPreset[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handlePresetChange(key)}
                      className={`rounded-lg border px-2.5 py-1 text-xs transition ${
                        preset === key
                          ? 'border-[#d4a359] bg-[#d4a359]/20 text-[#e9c47c]'
                          : 'border-white/10 bg-white/5 text-[#b9aa96] hover:border-white/25'
                      }`}
                    >
                      {PROVIDER_PRESETS[key].label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="dm-base-url" className="mb-1 block text-xs font-medium text-[#b9aa96]">
                  API Base URL
                </label>
                <input
                  id="dm-base-url"
                  type="url"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  placeholder="https://api.deepseek.com/v1"
                  className="w-full rounded-lg border border-white/15 bg-[#13100e] px-3 py-2 text-sm text-[#f2e8d9] outline-none transition focus:border-[#d4a359]"
                />
              </div>

              <div>
                <label htmlFor="dm-model" className="mb-1 block text-xs font-medium text-[#b9aa96]">
                  模型名称 (Model)
                </label>
                <input
                  id="dm-model"
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="deepseek-chat"
                  className="w-full rounded-lg border border-white/15 bg-[#13100e] px-3 py-2 text-sm text-[#f2e8d9] outline-none transition focus:border-[#d4a359]"
                />
              </div>

              <div>
                <label htmlFor="dm-api-key" className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[#b9aa96]">
                  <KeyRound className="h-3.5 w-3.5 text-[#d4a359]" />
                  API Key
                </label>
                <input
                  id="dm-api-key"
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="sk-..."
                  className="w-full rounded-lg border border-white/15 bg-[#13100e] px-3 py-2 text-sm text-[#f2e8d9] outline-none transition focus:border-[#d4a359]"
                />
                <p className="mt-1 text-[11px] text-[#847563]">
                  仅用于你本人的跑团对话请求，登录后可随账号跨设备同步。
                </p>
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-[#b83b3b]/50 bg-[#b83b3b]/15 px-3 py-2 text-xs text-[#f5b4b4]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-[#847563]">
              {isSignedIn ? '保存后将自动同步至你的账号' : '保存时将引导 Google 登录以同步配置'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-white/10 px-4 py-2 text-sm text-[#b9aa96] transition hover:bg-white/5"
              >
                取消
              </button>
              <button
                id="save-settings-btn"
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#d4a359] px-4 py-2 text-sm font-semibold text-[#13100e] transition hover:bg-[#e9c47c] disabled:opacity-50"
              >
                <Check className="h-4 w-4" />
                {saving ? '保存中...' : '保存设置'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
