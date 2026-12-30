'use client';

import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Dices,
  LogIn,
  LogOut,
  Plus,
  Settings,
  Trash2,
  BookOpen,
  ExternalLink,
  Heart,
  MapPin,
  Sparkles,
} from 'lucide-react';
import {
  auth,
  getStandaloneUrl,
  isEmbeddedIframe,
  signInWithGoogle,
  signOutUser,
} from '@/lib/firebase';
import {
  createCampaignDoc,
  DEFAULT_USER_SETTINGS,
  deleteCampaignDoc,
  loadUserSettings,
  saveUserSettings,
  subscribeUserCampaigns,
  updateCampaignDoc,
} from '@/lib/firestore-store';
import { CharacterCreator } from '@/components/CharacterCreator';
import { GameTable } from '@/components/GameTable';
import { SettingsModal } from '@/components/SettingsModal';
import type {
  Campaign,
  CampaignMessage,
  CharacterSheet,
  DiceRollRecord,
  DMResponsePayload,
  UserSettings,
} from '@/types/dnd';

type ViewMode = 'lobby' | 'create' | 'play';

export function TabletopApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [activeCampaignId, setActiveCampaignId] = useState<string | null>(null);
  const [view, setView] = useState<ViewMode>('lobby');

  const [settings, setSettings] = useState<Omit<UserSettings, 'ownerId' | 'updatedAt'>>(
    DEFAULT_USER_SETTINGS
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsInitialMode, setSettingsInitialMode] = useState<'demo' | 'openai-compatible' | undefined>(undefined);
  const [savingSettings, setSavingSettings] = useState(false);

  const isUsingRealAI = settings.mode === 'openai-compatible' && Boolean(settings.apiKey?.trim());

  const openSettingsModal = (preferredMode?: 'demo' | 'openai-compatible') => {
    setSettingsInitialMode(preferredMode);
    setSettingsOpen(true);
  };
  const [creatingCampaign, setCreatingCampaign] = useState(false);
  const [dmLoading, setDmLoading] = useState(false);
  const [dmError, setDmError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<{
    message: string;
    needsStandalone?: boolean;
  } | null>(null);

  useEffect(() => {
    let unsubCampaigns: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (unsubCampaigns) {
        unsubCampaigns();
        unsubCampaigns = null;
      }

      if (!nextUser) {
        setCampaigns([]);
        setActiveCampaignId(null);
        setSettings(DEFAULT_USER_SETTINGS);
        return;
      }

      setAuthNotice(null);

      unsubCampaigns = subscribeUserCampaigns(
        nextUser.uid,
        (items) => {
          setCampaigns(items);
        },
        (err) => {
          setDmError(`存档同步出错：${err.message}`);
        }
      );

      loadUserSettings(nextUser.uid)
        .then((loaded) => {
          setSettings({
            mode: loaded.mode,
            preset: loaded.preset,
            baseUrl: loaded.baseUrl,
            model: loaded.model,
            apiKey: loaded.apiKey ?? '',
          });
        })
        .catch(() => {
          // Keep default settings if not yet created
        });
    });

    return () => {
      unsubAuth();
      unsubCampaigns?.();
    };
  }, []);

  const ensureSignedIn = async (): Promise<boolean> => {
    if (auth.currentUser) return true;
    if (isEmbeddedIframe()) {
      setAuthNotice({
        message: '检测到当前处于内嵌预览窗口，请在独立浏览器标签页中打开以完成 Google 登录。',
        needsStandalone: true,
      });
    }
    const res = await signInWithGoogle();
    if (!res.success) {
      setAuthNotice({
        message: res.errorMessage || '请先完成 Google 登录以保存和同步你的跑团存档。',
        needsStandalone: res.needsStandaloneBrowser || isEmbeddedIframe(),
      });
      return false;
    }
    setAuthNotice(null);
    return true;
  };

  const handleManualSignIn = async () => {
    await ensureSignedIn();
  };

  const handleSaveSettings = async (
    next: Omit<UserSettings, 'ownerId' | 'updatedAt'>
  ) => {
    setSavingSettings(true);
    try {
      const ok = await ensureSignedIn();
      if (!ok) return;
      const saved = await saveUserSettings(next);
      setSettings({
        mode: saved.mode,
        preset: saved.preset,
        baseUrl: saved.baseUrl,
        model: saved.model,
        apiKey: saved.apiKey ?? '',
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleCreateCampaign = async (payload: {
    character: CharacterSheet;
    scenarioTitle: string;
    location: string;
    openingPrompt: string;
  }) => {
    setCreatingCampaign(true);
    setDmError(null);
    try {
      const ok = await ensureSignedIn();
      if (!ok) return;

      const now = Date.now();
      const openingMessage: CampaignMessage = {
        id: `dm-open-${now}`,
        role: 'dm',
        content: payload.openingPrompt,
        createdAt: now,
      };

      const created = await createCampaignDoc({
        title: `${payload.character.name}的冒险 · ${payload.scenarioTitle}`,
        scenario: payload.scenarioTitle,
        location: payload.location,
        status: 'active',
        character: payload.character,
        pendingCheck: {
          id: `check-init-${now}`,
          label: '察觉检定 (感知)',
          ability: 'WIS',
          skill: 'perception',
          dc: 12,
          reason: '观察周围环境中的隐藏线索与潜在动静',
          mode: 'normal',
        },
        suggestedActions: [
          '先投掷察觉检定，仔细打量四周细节',
          '压低身形悄然向前探查',
          '大步上前，高声试探前方的动静',
        ],
        messages: [openingMessage],
        createdAt: now,
        updatedAt: now,
      });

      setActiveCampaignId(created.id);
      setView('play');
    } catch (err) {
      setDmError(err instanceof Error ? err.message : '创建冒险失败，请重试。');
    } finally {
      setCreatingCampaign(false);
    }
  };

  const activeCampaign = campaigns.find((c) => c.id === activeCampaignId) ?? null;

  const applyStateUpdates = (
    character: CharacterSheet,
    updates?: DMResponsePayload['stateUpdates']
  ): CharacterSheet => {
    if (!updates) return character;
    const nextHp = Math.max(
      0,
      Math.min(character.maxHp, character.hp + (updates.hpDelta ?? 0))
    );
    const nextXp = Math.max(0, character.xp + (updates.xpDelta ?? 0));
    const nextGold = Math.max(0, character.gold + (updates.goldDelta ?? 0));

    let nextInventory = [...character.inventory];
    if (updates.addItems?.length) {
      nextInventory = [...nextInventory, ...updates.addItems];
    }
    if (updates.removeItems?.length) {
      for (const rm of updates.removeItems) {
        const idx = nextInventory.indexOf(rm);
        if (idx !== -1) nextInventory.splice(idx, 1);
      }
    }

    return {
      ...character,
      hp: nextHp,
      xp: nextXp,
      gold: nextGold,
      inventory: nextInventory.slice(0, 40),
    };
  };

  const handleSendPlayerAction = async (
    actionText: string,
    roll?: DiceRollRecord | null
  ) => {
    if (!activeCampaign) return;
    setDmLoading(true);
    setDmError(null);

    const playerMsg: CampaignMessage = {
      id: `player-${Date.now()}`,
      role: 'player',
      content: actionText,
      createdAt: Date.now(),
      roll: roll ?? null,
    };

    const messagesWithPlayer = [...activeCampaign.messages, playerMsg].slice(-120);

    try {
      await updateCampaignDoc(activeCampaign.id, {
        messages: messagesWithPlayer,
        pendingCheck: roll ? null : activeCampaign.pendingCheck,
      });

      const res = await fetch('/api/dm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          character: activeCampaign.character,
          scenario: activeCampaign.scenario,
          location: activeCampaign.location,
          history: messagesWithPlayer,
          actionText,
          roll: roll ?? null,
          provider: settings,
        }),
      });

      const data = (await res.json()) as DMResponsePayload & { error?: string };
      if (!res.ok || data.error) {
        throw new Error(data.error || 'AI DM 响应异常，请检查模型设置。');
      }

      const updatedChar = applyStateUpdates(activeCampaign.character, data.stateUpdates);
      const dmMsg: CampaignMessage = {
        id: `dm-${Date.now()}`,
        role: 'dm',
        content: data.narrative,
        createdAt: Date.now(),
        stateUpdates: data.stateUpdates ?? null,
      };

      await updateCampaignDoc(activeCampaign.id, {
        character: updatedChar,
        location: data.location || activeCampaign.location,
        pendingCheck: data.pendingCheck ?? null,
        suggestedActions: data.suggestedActions ?? [],
        messages: [...messagesWithPlayer, dmMsg].slice(-120),
      });
    } catch (err) {
      setDmError(err instanceof Error ? err.message : '与 DM 通信失败');
    } finally {
      setDmLoading(false);
    }
  };

  const handleFreeRoll = async (roll: DiceRollRecord) => {
    if (!activeCampaign) return;
    const rollMsg: CampaignMessage = {
      id: `roll-${Date.now()}`,
      role: 'system',
      content: `${activeCampaign.character.name} 进行了 ${roll.label}`,
      createdAt: Date.now(),
      roll,
    };
    await updateCampaignDoc(activeCampaign.id, {
      messages: [...activeCampaign.messages, rollMsg].slice(-120),
    });
  };

  const handleDeleteCampaign = async (id: string) => {
    try {
      await deleteCampaignDoc(id);
      if (activeCampaignId === id) {
        setActiveCampaignId(null);
        setView('lobby');
      }
    } catch (err) {
      setDmError(err instanceof Error ? err.message : '删除存档失败');
    }
  };

  return (
    <div className="min-h-screen px-4 py-4 sm:px-6">
      {/* Top Navigation Bar */}
      <header className="mx-auto mb-5 flex max-w-7xl flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setView('lobby')}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d4a359]/40 bg-[#d4a359]/15 text-[#e9c47c]">
            <Dices className="h-5 w-5" />
          </div>
          <div>
            <div className="font-display text-lg font-bold leading-none tracking-wide text-[#f2e8d9]">
              龙匣纪元
            </div>
            <div className="mt-0.5 text-[11px] text-[#9c8c78]">D&D 5e AI 自主跑团</div>
          </div>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            id="open-settings-btn"
            type="button"
            onClick={() => openSettingsModal(isUsingRealAI ? 'openai-compatible' : 'openai-compatible')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-[#e7dccb] transition hover:border-[#d4a359]/50 hover:bg-white/10"
          >
            <Settings className="h-3.5 w-3.5 text-[#d4a359]" />
            <span>
              {isUsingRealAI ? `真实 AI DM: ${settings.model}` : '离线剧本演示 · 接入真实 AI'}
            </span>
          </button>

          {authReady && user ? (
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-3 py-1.5">
              <span className="max-w-[130px] truncate text-xs text-[#d6c9b7]">
                {user.displayName || user.email}
              </span>
              <button
                id="sign-out-btn"
                type="button"
                onClick={signOutUser}
                className="rounded-lg p-1 text-[#9c8c78] transition hover:bg-white/10 hover:text-[#f2e8d9]"
                title="退出登录"
                aria-label="退出登录"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              id="sign-in-btn"
              type="button"
              onClick={handleManualSignIn}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#d4a359] px-3.5 py-2 text-xs font-bold text-[#13100e] transition hover:bg-[#e9c47c]"
            >
              <LogIn className="h-3.5 w-3.5" />
              使用 Google 登录
            </button>
          )}
        </div>
      </header>

      {/* Auth / Embedded Webview Banner */}
      {authNotice && (
        <div
          role="alert"
          className="mx-auto mb-5 flex max-w-4xl flex-wrap items-center justify-between gap-3 rounded-xl border border-[#d4a359]/40 bg-[#d4a359]/12 px-4 py-3 text-xs text-[#f2e8d9]"
        >
          <span>{authNotice.message}</span>
          {authNotice.needsStandalone && (
            <a
              href={getStandaloneUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#d4a359] px-3 py-1.5 font-semibold text-[#13100e] hover:bg-[#e9c47c]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open in Browser to Sign In
            </a>
          )}
        </div>
      )}

      {/* Main Content Views */}
      {view === 'create' && (
        <CharacterCreator
          submitting={creatingCampaign}
          onBack={() => setView('lobby')}
          onCreateCampaign={handleCreateCampaign}
        />
      )}

      {view === 'play' && activeCampaign && (
        <GameTable
          campaign={activeCampaign}
          dmLoading={dmLoading}
          dmError={dmError}
          isDemoMode={!isUsingRealAI}
          onOpenAISettings={() => openSettingsModal('openai-compatible')}
          onBackToLobby={() => setView('lobby')}
          onSendPlayerAction={handleSendPlayerAction}
          onFreeRoll={handleFreeRoll}
        />
      )}

      {view === 'lobby' && (
        <main className="mx-auto max-w-6xl space-y-8 pb-12">
          {/* Hero Banner */}
          <section className="brass-panel relative overflow-hidden rounded-3xl p-6 sm:p-10">
            <div className="max-w-2xl">
              <h1 className="font-display text-3xl font-bold leading-tight tracking-wide text-[#f2e8d9] sm:text-4xl">
                掷下命运的二十面骰，
                <br />
                与 AI 地下城主共谱你的奇幻史诗
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[#b9aa96] sm:text-base">
                遵循 D&D 5e 核心规则：自由打造专属角色卡，在关键事件节点通过 d20 检定与优劣势判定推动剧情分支。未配置 API Key 时可先体验三幕多结局离线演示剧本，接入 DeepSeek / OpenAI / 通义千问等模型后即可开启完全自由的无限跑团。
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  id="new-adventure-btn"
                  type="button"
                  onClick={() => setView('create')}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#d4a359] px-5 py-3 text-sm font-bold text-[#13100e] shadow-lg transition hover:bg-[#e9c47c]"
                >
                  <Plus className="h-4 w-4" />
                  创建角色卡并开启新冒险
                </button>
                <button
                  type="button"
                  onClick={() => openSettingsModal('openai-compatible')}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#d4a359]/45 bg-[#d4a359]/12 px-4 py-3 text-sm font-semibold text-[#e9c47c] transition hover:bg-[#d4a359]/22"
                >
                  <Sparkles className="h-4 w-4 text-[#d4a359]" />
                  {isUsingRealAI ? `已接入 ${settings.model}` : '接入真实 AI 模型（推荐）'}
                </button>
              </div>
            </div>
          </section>

          {/* Saved Campaigns Section */}
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display flex items-center gap-2 text-xl font-semibold text-[#f2e8d9]">
                <BookOpen className="h-5 w-5 text-[#d4a359]" />
                我的冒险存档
              </h2>
              {user && (
                <span className="text-xs text-[#9c8c78]">共 {campaigns.length} 场冒险</span>
              )}
            </div>

            {!user ? (
              <div className="tavern-panel rounded-2xl p-8 text-center">
                <p className="text-sm text-[#b9aa96]">
                  你可以直接点击上方「创建角色卡并开启新冒险」开始建卡，保存时登录 Google 账号即可自动开启跨设备云端同步。
                </p>
                <button
                  type="button"
                  onClick={handleManualSignIn}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-[#d4a359]/50 bg-[#d4a359]/15 px-4 py-2 text-xs font-semibold text-[#e9c47c] transition hover:bg-[#d4a359]/25"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  登录以读取已有存档
                </button>
              </div>
            ) : campaigns.length === 0 ? (
              <div className="tavern-panel rounded-2xl p-8 text-center">
                <p className="text-sm text-[#b9aa96]">
                  你还没有已保存的冒险存档，点击上方按钮创建你的第一位 D&D 冒险者吧！
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {campaigns.map((camp) => (
                  <div
                    key={camp.id}
                    className="tavern-panel group flex flex-col justify-between rounded-2xl p-5 transition hover:border-[#d4a359]/40"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-base font-bold text-[#f2e8d9]">
                          {camp.title}
                        </h3>
                        <button
                          type="button"
                          onClick={() => handleDeleteCampaign(camp.id)}
                          className="rounded-lg p-1.5 text-[#847563] opacity-70 transition hover:bg-[#b83b3b]/20 hover:text-[#f2a6a6] group-hover:opacity-100"
                          aria-label="删除存档"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <p className="mt-1 text-xs text-[#b9aa96]">
                        {camp.character.name} · Lv.{camp.character.level} {camp.character.race}{' '}
                        {camp.character.className}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#9c8c78]">
                        <span className="flex items-center gap-1 text-[#d6c9b7]">
                          <Heart className="h-3.5 w-3.5 text-[#c85a5a]" />
                          {camp.character.hp}/{camp.character.maxHp}
                        </span>
                        <span className="flex items-center gap-1 text-[#d4a359]">
                          <MapPin className="h-3.5 w-3.5" />
                          {camp.location}
                        </span>
                      </div>

                      <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[#847563]">
                        {camp.messages[camp.messages.length - 1]?.content || ''}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveCampaignId(camp.id);
                        setView('play');
                      }}
                      className="mt-4 w-full rounded-xl border border-[#d4a359]/40 bg-[#d4a359]/12 py-2 text-xs font-semibold text-[#e9c47c] transition hover:bg-[#d4a359] hover:text-[#13100e]"
                    >
                      继续这场冒险
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </main>
      )}

      <SettingsModal
        open={settingsOpen}
        initialMode={settingsInitialMode}
        settings={settings}
        isSignedIn={Boolean(user)}
        saving={savingSettings}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveSettings}
      />
    </div>
  );
}
