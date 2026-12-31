'use client';

import React, { useEffect, useState } from 'react';
import {
  X,
  Sparkles,
  KeyRound,
  Check,
  AlertCircle,
  Image as ImageIcon,
  Wifi,
  CheckCircle2,
} from 'lucide-react';
import { PROVIDER_PRESETS } from '@/lib/dnd-rules';
import type { DMProviderPreset, ImageProviderMode, UserSettings } from '@/types/dnd';

interface SettingsModalProps {
  open: boolean;
  bannerHint?: string | null;
  settings: Omit<UserSettings, 'ownerId' | 'updatedAt'>;
  isSignedIn: boolean;
  saving: boolean;
  onClose: () => void;
  onSave: (next: Omit<UserSettings, 'ownerId' | 'updatedAt'>) => Promise<void>;
}

export function SettingsModal({
  open,
  bannerHint,
  settings,
  isSignedIn,
  saving,
  onClose,
  onSave,
}: SettingsModalProps) {
  const [preset, setPreset] = useState<DMProviderPreset>(settings.preset);
  const [baseUrl, setBaseUrl] = useState(settings.baseUrl);
  const [model, setModel] = useState(settings.model);
  const [apiKey, setApiKey] = useState(settings.apiKey ?? '');
  const [imageProvider, setImageProvider] = useState<ImageProviderMode>(
    settings.imageProvider ?? 'preset'
  );
  const [imageApiKey, setImageApiKey] = useState(settings.imageApiKey ?? '');
  const [imageModel, setImageModel] = useState(settings.imageModel ?? 'dall-e-3');

  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setPreset(settings.preset);
      setBaseUrl(settings.baseUrl);
      setModel(settings.model);
      setApiKey(settings.apiKey ?? '');
      setImageProvider(settings.imageProvider ?? 'preset');
      setImageApiKey(settings.imageApiKey ?? '');
      setImageModel(settings.imageModel ?? 'dall-e-3');
      setTestResult(null);
      setError(null);
    }
  }, [open, settings]);

  if (!open) return null;

  const handlePresetChange = (nextPreset: DMProviderPreset) => {
    setPreset(nextPreset);
    setTestResult(null);
    if (nextPreset !== 'custom') {
      setBaseUrl(PROVIDER_PRESETS[nextPreset].baseUrl);
      setModel(PROVIDER_PRESETS[nextPreset].defaultModel);
    }
  };

  const handleImageProviderChange = (next: ImageProviderMode) => {
    setImageProvider(next);
    if (next === 'openai') setImageModel('dall-e-3');
    if (next === 'gemini') setImageModel('imagen-3.0-generate-002');
  };

  const handleTestConnection = async () => {
    setError(null);
    setTestResult(null);
    if (!apiKey.trim()) {
      setError('请先填写 API Key 再测试连接。');
      return;
    }
    setTesting(true);
    try {
      const res = await fetch('/api/dm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          testConnection: true,
          provider: {
            preset,
            baseUrl: baseUrl.trim(),
            model: model.trim(),
            apiKey: apiKey.trim(),
          },
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; model?: string };
      if (!res.ok || !data.ok) {
        setTestResult({ ok: false, msg: data.error || '连接失败，请核对密钥与模型名称' });
      } else {
        setTestResult({ ok: true, msg: `连接成功！AI DM（${data.model}）已就绪` });
      }
    } catch (err) {
      setTestResult({
        ok: false,
        msg: err instanceof Error ? err.message : '网络请求异常',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (preset !== 'gemini' && !baseUrl.trim().startsWith('http')) {
      setError('请填写以 https:// 开头的有效 API Base URL。');
      return;
    }
    if (!model.trim()) {
      setError('请填写模型名称（例如 deepseek-chat、gpt-4o-mini 或 gemini-2.5-flash）。');
      return;
    }
    if (!apiKey.trim()) {
      setError('请填写你的 AI 模型 API Key 以启用自由 AI 地下城主。');
      return;
    }

    try {
      await onSave({
        preset,
        baseUrl: baseUrl.trim(),
        model: model.trim(),
        apiKey: apiKey.trim(),
        imageProvider,
        imageApiKey: imageApiKey.trim(),
        imageModel: imageModel.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存设置失败');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dm-settings-title"
    >
      <div className="brass-panel relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl p-6 text-[#f2e8d9]">
        <button
          id="close-settings-btn"
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-[#b9aa96] transition hover:bg-white/5 hover:text-[#f2e8d9]"
          aria-label="关闭设置"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-4 flex items-center gap-2.5">
          <Sparkles className="h-5 w-5 text-[#d4a359]" />
          <h2 id="dm-settings-title" className="font-display text-xl font-semibold tracking-wide">
            AI 地下城主 (DM) 与画面引擎设置
          </h2>
        </div>

        {bannerHint && (
          <div className="mb-4 rounded-xl border border-[#d4a359]/40 bg-[#d4a359]/12 px-3.5 py-2.5 text-xs leading-relaxed text-[#f2e8d9]">
            {bannerHint}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Section 1: Text LLM DM */}
          <div className="space-y-3.5 rounded-xl border border-white/10 bg-black/25 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#e9c47c]">
                一、AI 地下城主文本模型（必填）
              </span>
              <span className="text-[11px] text-[#9c8c78]">
                {PROVIDER_PRESETS[preset].hint}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {(Object.keys(PROVIDER_PRESETS) as DMProviderPreset[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handlePresetChange(key)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                    preset === key
                      ? 'border-[#d4a359] bg-[#d4a359]/20 text-[#f2e8d9]'
                      : 'border-white/10 bg-white/5 text-[#b9aa96] hover:border-white/25'
                  }`}
                >
                  {PROVIDER_PRESETS[key].label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                <label
                  htmlFor="dm-base-url"
                  className="mb-1 block text-xs font-medium text-[#b9aa96]"
                >
                  API Base URL
                </label>
                <input
                  id="dm-base-url"
                  type="url"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  disabled={preset === 'gemini'}
                  placeholder="https://api.deepseek.com/v1"
                  className="w-full rounded-lg border border-white/15 bg-[#13100e] px-3 py-2 text-sm text-[#f2e8d9] outline-none transition focus:border-[#d4a359] disabled:opacity-60"
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label
                  htmlFor="dm-api-key"
                  className="flex items-center gap-1.5 text-xs font-medium text-[#b9aa96]"
                >
                  <KeyRound className="h-3.5 w-3.5 text-[#d4a359]" />
                  API Key
                </label>
                <button
                  type="button"
                  disabled={testing}
                  onClick={handleTestConnection}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#e9c47c] hover:underline disabled:opacity-50"
                >
                  <Wifi className="h-3 w-3" />
                  {testing ? '测试中...' : '测试连接'}
                </button>
              </div>
              <input
                id="dm-api-key"
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={preset === 'gemini' ? 'AIza...' : 'sk-...'}
                className="w-full rounded-lg border border-white/15 bg-[#13100e] px-3 py-2 text-sm text-[#f2e8d9] outline-none transition focus:border-[#d4a359]"
              />
              <p className="mt-1 text-[11px] text-[#847563]">
                密钥仅保存在你本人账号的私有配置中，直接用于驱动你的自由跑团 DM，不消耗第三方平台中转费。
              </p>
            </div>

            {testResult && (
              <div
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                  testResult.ok
                    ? 'border-[#3f825f]/50 bg-[#3f825f]/15 text-[#9ee6be]'
                    : 'border-[#b83b3b]/50 bg-[#b83b3b]/15 text-[#f5b4b4]'
                }`}
              >
                {testResult.ok ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                )}
                <span>{testResult.msg}</span>
              </div>
            )}
          </div>

          {/* Section 2: Scene & Portrait Art Mode */}
          <div className="space-y-3 rounded-xl border border-white/10 bg-black/25 p-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#e9c47c]">
              <ImageIcon className="h-3.5 w-3.5" />
              二、场景插画与角色立绘引擎（可选）
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {(
                [
                  { id: 'preset', label: '内置奇幻插画库', desc: '零额外开销，秒级切换' },
                  { id: 'openai', label: 'OpenAI 动态生图', desc: 'DALL·E 3 / gpt-image-1' },
                  { id: 'gemini', label: 'Gemini 动态生图', desc: 'Imagen 3 实时绘制' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleImageProviderChange(opt.id)}
                  className={`rounded-xl border px-3 py-2.5 text-left transition ${
                    imageProvider === opt.id
                      ? 'border-[#d4a359] bg-[#d4a359]/15 text-[#f2e8d9]'
                      : 'border-white/10 bg-black/30 text-[#b9aa96] hover:border-white/20'
                  }`}
                >
                  <div className="text-xs font-semibold">{opt.label}</div>
                  <div className="mt-0.5 text-[10px] text-[#9c8c78]">{opt.desc}</div>
                </button>
              ))}
            </div>

            {imageProvider !== 'preset' && (
              <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-[#b9aa96]">生图模型</label>
                  <input
                    type="text"
                    value={imageModel}
                    onChange={(e) => setImageModel(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#13100e] px-3 py-1.5 text-xs text-[#f2e8d9] outline-none focus:border-[#d4a359]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#b9aa96]">
                    生图专用 Key（同平台可留空复用上方 Key）
                  </label>
                  <input
                    type="password"
                    value={imageApiKey}
                    onChange={(e) => setImageApiKey(e.target.value)}
                    placeholder="留空则尝试复用主 API Key"
                    className="w-full rounded-lg border border-white/15 bg-[#13100e] px-3 py-1.5 text-xs text-[#f2e8d9] outline-none focus:border-[#d4a359]"
                  />
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-[#b83b3b]/50 bg-[#b83b3b]/15 px-3 py-2 text-xs text-[#f5b4b4]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-xs text-[#847563]">
              {isSignedIn ? '保存后将随账号跨设备同步' : '保存时将引导 Google 登录以同步配置'}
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
                {saving ? '保存中...' : '保存并启用 AI DM'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
