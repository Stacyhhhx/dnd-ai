'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Dices,
  Heart,
  Shield,
  Coins,
  Backpack,
  Send,
  Sparkles,
  MapPin,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Scroll,
  Swords,
} from 'lucide-react';
import {
  ABILITY_KEYS,
  ABILITY_LABELS,
  executeDiceCheck,
  formatModifier,
  getAbilityModifier,
  getSkillModifier,
  SKILLS,
} from '@/lib/dnd-rules';
import type {
  AbilityKey,
  Campaign,
  DiceRollRecord,
  RollMode,
  SkillKey,
} from '@/types/dnd';

interface GameTableProps {
  campaign: Campaign;
  dmLoading: boolean;
  dmError: string | null;
  isDemoMode: boolean;
  onOpenAISettings: () => void;
  onBackToLobby: () => void;
  onSendPlayerAction: (actionText: string, roll?: DiceRollRecord | null) => Promise<void>;
  onFreeRoll: (roll: DiceRollRecord) => Promise<void>;
}

const FREE_DICE = [4, 6, 8, 10, 12, 20, 100];

export function GameTable({
  campaign,
  dmLoading,
  dmError,
  isDemoMode,
  onOpenAISettings,
  onBackToLobby,
  onSendPlayerAction,
  onFreeRoll,
}: GameTableProps) {
  const [inputText, setInputText] = useState('');
  const [rollMode, setRollMode] = useState<RollMode>(campaign.pendingCheck?.mode ?? 'normal');
  const [isRolling, setIsRolling] = useState(false);
  const [showMobileSheet, setShowMobileSheet] = useState(false);
  const [showSkills, setShowSkills] = useState(false);
  const feedEndRef = useRef<HTMLDivElement>(null);

  const { character, pendingCheck, suggestedActions, messages } = campaign;

  useEffect(() => {
    setRollMode(campaign.pendingCheck?.mode ?? 'normal');
  }, [campaign.pendingCheck?.id, campaign.pendingCheck?.mode]);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, dmLoading]);

  const computePendingModifier = (): number => {
    if (!pendingCheck) return 0;
    if (pendingCheck.skill) {
      return getSkillModifier(character, pendingCheck.skill);
    }
    return getAbilityModifier(character.abilities[pendingCheck.ability]);
  };

  const handleResolvePendingCheck = async () => {
    if (!pendingCheck || isRolling || dmLoading) return;
    setIsRolling(true);
    const modifier = computePendingModifier();

    setTimeout(async () => {
      const result = executeDiceCheck({
        label: pendingCheck.label,
        modifier,
        mode: rollMode,
        dc: pendingCheck.dc,
        dieType: 20,
      });
      setIsRolling(false);
      await onSendPlayerAction(`进行「${pendingCheck.label}」掷骰判定`, result);
    }, 420);
  };

  const handleQuickAbilityRoll = async (ability: AbilityKey) => {
    if (dmLoading || isRolling) return;
    const mod = getAbilityModifier(character.abilities[ability]);
    const roll = executeDiceCheck({
      label: `${ABILITY_LABELS[ability].zh}属性检定`,
      modifier: mod,
      mode: 'normal',
      dieType: 20,
    });
    await onFreeRoll(roll);
  };

  const handleQuickSkillRoll = async (skillKey: SkillKey) => {
    if (dmLoading || isRolling) return;
    const def = SKILLS.find((s) => s.key === skillKey);
    if (!def) return;
    const mod = getSkillModifier(character, skillKey);
    const roll = executeDiceCheck({
      label: `${def.zh}检定 (${ABILITY_LABELS[def.ability].zh})`,
      modifier: mod,
      mode: 'normal',
      dieType: 20,
    });
    await onFreeRoll(roll);
  };

  const handleFreeDieClick = async (sides: number) => {
    if (dmLoading || isRolling) return;
    const roll = executeDiceCheck({
      label: `自由掷骰 1d${sides}`,
      modifier: 0,
      mode: 'normal',
      dieType: sides,
    });
    await onFreeRoll(roll);
  };

  const handleSubmitAction = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = inputText.trim();
    if (!text || dmLoading) return;
    setInputText('');
    await onSendPlayerAction(text, null);
  };

  const hpPct = Math.max(0, Math.min(100, Math.round((character.hp / Math.max(1, character.maxHp)) * 100)));

  const renderOutcomeBadge = (roll: DiceRollRecord) => {
    if (roll.outcome === 'crit_success') {
      return (
        <span className="rounded-md bg-[#d4a359] px-2 py-0.5 text-xs font-bold text-[#13100e]">
          大成功 · NAT 20
        </span>
      );
    }
    if (roll.outcome === 'crit_failure') {
      return (
        <span className="rounded-md bg-[#b83b3b] px-2 py-0.5 text-xs font-bold text-[#f2e8d9]">
          大失败 · NAT 1
        </span>
      );
    }
    if (roll.outcome === 'success') {
      return (
        <span className="rounded-md bg-[#3f825f]/30 px-2 py-0.5 text-xs font-semibold text-[#8fd9af]">
          检定成功 (DC {roll.dc})
        </span>
      );
    }
    if (roll.outcome === 'failure') {
      return (
        <span className="rounded-md bg-[#b83b3b]/25 px-2 py-0.5 text-xs font-semibold text-[#f2a6a6]">
          检定失败 (DC {roll.dc})
        </span>
      );
    }
    return (
      <span className="rounded-md bg-white/10 px-2 py-0.5 text-xs text-[#d6c9b7]">自由掷骰</span>
    );
  };

  const characterSheetContent = (
    <div className="space-y-4">
      <div className="border-b border-white/10 pb-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-[#f2e8d9]">{character.name}</h2>
            <p className="text-xs text-[#b9aa96]">
              Lv.{character.level} {character.race} · {character.className}
            </p>
          </div>
          <span className="font-dice rounded-md border border-[#d4a359]/35 bg-[#d4a359]/10 px-2 py-0.5 text-xs text-[#e9c47c]">
            XP {character.xp}
          </span>
        </div>

        {/* HP Bar */}
        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="flex items-center gap-1 text-[#d6c9b7]">
              <Heart className="h-3.5 w-3.5 text-[#c85a5a]" />
              生命值
            </span>
            <span className="font-dice font-semibold text-[#f2e8d9]">
              {character.hp} / {character.maxHp}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-black/50">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#a83232] to-[#d9534f] transition-all duration-300"
              style={{ width: `${hpPct}%` }}
            />
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg border border-white/10 bg-black/30 py-1.5">
            <div className="flex items-center justify-center gap-1 text-[11px] text-[#9c8c78]">
              <Shield className="h-3 w-3 text-[#d4a359]" /> AC
            </div>
            <div className="font-dice text-sm font-bold text-[#f2e8d9]">{character.ac}</div>
          </div>
          <div className="rounded-lg border border-white/10 bg-black/30 py-1.5">
            <div className="text-[11px] text-[#9c8c78]">速度</div>
            <div className="font-dice text-sm font-bold text-[#f2e8d9]">{character.speed}尺</div>
          </div>
          <div className="rounded-lg border border-white/10 bg-black/30 py-1.5">
            <div className="flex items-center justify-center gap-1 text-[11px] text-[#9c8c78]">
              <Coins className="h-3 w-3 text-[#e9c47c]" /> 金币
            </div>
            <div className="font-dice text-sm font-bold text-[#e9c47c]">{character.gold}</div>
          </div>
        </div>
      </div>

      {/* 6 Abilities (clickable to roll) */}
      <div>
        <div className="mb-2 flex items-center justify-between text-xs text-[#9c8c78]">
          <span>六维属性（点击直接掷骰）</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {ABILITY_KEYS.map((key) => {
            const score = character.abilities[key];
            const mod = getAbilityModifier(score);
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleQuickAbilityRoll(key)}
                className="rounded-xl border border-white/10 bg-black/30 px-2 py-2 text-center transition hover:border-[#d4a359]/60 hover:bg-[#d4a359]/10"
              >
                <div className="text-[11px] text-[#b9aa96]">{ABILITY_LABELS[key].zh}</div>
                <div className="font-dice text-sm font-bold text-[#e9c47c]">
                  {formatModifier(mod)}
                </div>
                <div className="font-dice text-[10px] text-[#847563]">{score}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Skills Accordion */}
      <div>
        <button
          type="button"
          onClick={() => setShowSkills((v) => !v)}
          className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-black/25 px-3 py-2 text-xs font-medium text-[#d6c9b7] transition hover:border-white/20"
        >
          <span>技能检定列表 ({character.proficientSkills.length} 项熟练)</span>
          {showSkills ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
        {showSkills && (
          <div className="mt-2 max-h-52 space-y-1 overflow-y-auto pr-1">
            {SKILLS.map((s) => {
              const isProf = character.proficientSkills.includes(s.key);
              const mod = getSkillModifier(character, s.key);
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => handleQuickSkillRoll(s.key)}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition hover:bg-white/5"
                >
                  <span className="flex items-center gap-1.5 text-[#d6c9b7]">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isProf ? 'bg-[#d4a359]' : 'bg-white/20'
                      }`}
                    />
                    {s.zh}
                    <span className="text-[10px] text-[#847563]">{ABILITY_LABELS[s.ability].zh}</span>
                  </span>
                  <span className="font-dice font-semibold text-[#e9c47c]">
                    {formatModifier(mod)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Inventory */}
      <div>
        <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-[#b9aa96]">
          <Backpack className="h-3.5 w-3.5 text-[#d4a359]" />
          随身行囊
        </div>
        <div className="flex flex-wrap gap-1.5">
          {character.inventory.length > 0 ? (
            character.inventory.map((item, idx) => (
              <span
                key={`${item}-${idx}`}
                className="rounded-md border border-white/10 bg-black/30 px-2 py-1 text-xs text-[#e7dccb]"
              >
                {item}
              </span>
            ))
          ) : (
            <span className="text-xs text-[#847563]">行囊空空如也</span>
          )}
        </div>
      </div>

      {/* Free Dice Tray */}
      <div className="border-t border-white/10 pt-3">
        <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-[#b9aa96]">
          <Dices className="h-3.5 w-3.5 text-[#d4a359]" />
          快捷骰盘
        </div>
        <div className="flex flex-wrap gap-1.5">
          {FREE_DICE.map((sides) => (
            <button
              key={sides}
              type="button"
              onClick={() => handleFreeDieClick(sides)}
              className="font-dice rounded-lg border border-[#d4a359]/30 bg-[#13100e] px-2.5 py-1 text-xs font-semibold text-[#e9c47c] transition hover:border-[#d4a359] hover:bg-[#d4a359]/15"
            >
              d{sides}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="mx-auto flex h-[calc(100vh-5.5rem)] max-w-7xl flex-col gap-4 lg:flex-row">
      {/* Desktop Left Character Sheet */}
      <aside className="tavern-panel hidden w-80 shrink-0 overflow-y-auto rounded-2xl p-4 lg:block">
        {characterSheetContent}
      </aside>

      {/* Main Story & Action Area */}
      <section className="tavern-panel flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl">
        {/* Top Scene Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-black/25 px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToLobby}
              className="rounded-lg border border-white/10 p-1.5 text-[#b9aa96] transition hover:bg-white/10 hover:text-[#f2e8d9]"
              aria-label="返回大厅"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <h1 className="font-display text-base font-bold text-[#f2e8d9] sm:text-lg">
                {campaign.title}
              </h1>
              <div className="flex items-center gap-1.5 text-xs text-[#d4a359]">
                <MapPin className="h-3.5 w-3.5" />
                <span>{campaign.location}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowMobileSheet((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a359]/40 bg-[#d4a359]/10 px-3 py-1.5 text-xs font-medium text-[#e9c47c] lg:hidden"
          >
            <Scroll className="h-3.5 w-3.5" />
            {showMobileSheet ? '收起角色卡' : `角色卡 (HP ${character.hp}/${character.maxHp})`}
          </button>
        </div>

        {/* Scripted Demo Mode Notice Banner */}
        {isDemoMode && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d4a359]/25 bg-[#231b14] px-4 py-2 text-xs text-[#d6c9b7] sm:px-6">
            <div className="flex items-center gap-2">
              <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#e9c47c]">
                离线剧本模式
              </span>
              <span>
                多章节互动剧本（含探索、NPC 对话、道具优势与多回合首领战 · 零 Token）。接入大模型可解锁完全自由剧情。
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenAISettings}
              className="shrink-0 rounded-lg border border-[#d4a359]/50 bg-[#d4a359]/15 px-2.5 py-1 font-semibold text-[#e9c47c] transition hover:bg-[#d4a359] hover:text-[#13100e]"
            >
              切换真实 AI 模型
            </button>
          </div>
        )}

        {/* Mobile Collapsible Character Sheet */}
        {showMobileSheet && (
          <div className="max-h-72 overflow-y-auto border-b border-white/10 bg-[#171310] p-4 lg:hidden">
            {characterSheetContent}
          </div>
        )}

        {/* Narrative Chronicle Feed */}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6">
          {messages.map((msg) => {
            if (msg.role === 'dm') {
              const parts = msg.content.split(/(\*\*[^*]+\*\*)/g);
              return (
                <article
                  key={msg.id}
                  className="rounded-2xl border border-[#d4a359]/20 bg-[#1d1713]/95 p-4 sm:p-5"
                >
                  <div className="mb-2 flex items-center gap-2 text-xs font-semibold tracking-wider text-[#d4a359]">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>地下城主 · DM</span>
                  </div>
                  <div className="font-narrative whitespace-pre-wrap text-[15px] leading-7 text-[#f2e8d9]">
                    {parts.map((part, i) =>
                      part.startsWith('**') && part.endsWith('**') ? (
                        <strong key={i} className="font-semibold text-[#e9c47c]">
                          {part.slice(2, -2)}
                        </strong>
                      ) : (
                        <React.Fragment key={i}>{part}</React.Fragment>
                      )
                    )}
                  </div>
                  {msg.stateUpdates && (
                    <div className="mt-3 flex flex-wrap gap-2 border-t border-white/10 pt-3 text-xs">
                      {typeof msg.stateUpdates.hpDelta === 'number' && msg.stateUpdates.hpDelta !== 0 && (
                        <span
                          className={`font-dice rounded-md px-2 py-0.5 font-semibold ${
                            msg.stateUpdates.hpDelta > 0
                              ? 'bg-[#3f825f]/25 text-[#8fd9af]'
                              : 'bg-[#b83b3b]/25 text-[#f2a6a6]'
                          }`}
                        >
                          HP {msg.stateUpdates.hpDelta > 0 ? `+${msg.stateUpdates.hpDelta}` : msg.stateUpdates.hpDelta}
                        </span>
                      )}
                      {typeof msg.stateUpdates.xpDelta === 'number' && msg.stateUpdates.xpDelta !== 0 && (
                        <span className="font-dice rounded-md bg-[#d4a359]/20 px-2 py-0.5 font-semibold text-[#e9c47c]">
                          XP +{msg.stateUpdates.xpDelta}
                        </span>
                      )}
                      {typeof msg.stateUpdates.goldDelta === 'number' && msg.stateUpdates.goldDelta !== 0 && (
                        <span className="font-dice rounded-md bg-[#d4a359]/20 px-2 py-0.5 font-semibold text-[#e9c47c]">
                          金币 {msg.stateUpdates.goldDelta > 0 ? `+${msg.stateUpdates.goldDelta}` : msg.stateUpdates.goldDelta}
                        </span>
                      )}
                      {msg.stateUpdates.addItems?.map((item) => (
                        <span
                          key={`add-${item}`}
                          className="rounded-md bg-[#3f825f]/20 px-2 py-0.5 text-[#a7e0bf]"
                        >
                          + 获得：{item}
                        </span>
                      ))}
                      {msg.stateUpdates.removeItems?.map((item) => (
                        <span
                          key={`rm-${item}`}
                          className="rounded-md bg-white/10 px-2 py-0.5 text-[#b9aa96]"
                        >
                          - 消耗：{item}
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              );
            }

            if (msg.role === 'system' && msg.roll) {
              return (
                <div
                  key={msg.id}
                  className="mx-auto flex max-w-xl flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/35 px-4 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2 text-[#e7dccb]">
                    <Dices className="h-4 w-4 text-[#d4a359]" />
                    <span className="font-medium">{msg.roll.label}</span>
                  </div>
                  <div className="font-dice flex items-center gap-2">
                    <span className="text-[#b9aa96]">
                      d{msg.roll.dieType} [{msg.roll.rolls.join(', ')}]
                      {msg.roll.modifier !== 0 ? ` ${formatModifier(msg.roll.modifier)}` : ''} =
                    </span>
                    <span className="text-base font-bold text-[#e9c47c]">{msg.roll.total}</span>
                    {renderOutcomeBadge(msg.roll)}
                  </div>
                </div>
              );
            }

            // Player turn
            return (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-2xl rounded-2xl border border-[#d4a359]/30 bg-[#2b221b] px-4 py-3 text-sm text-[#f2e8d9]">
                  <div className="mb-1 text-[11px] font-medium text-[#d4a359]">{character.name}</div>
                  <p className="leading-relaxed">{msg.content}</p>
                  {msg.roll && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-black/35 px-3 py-2 text-xs">
                      <Dices className="h-4 w-4 text-[#d4a359]" />
                      <span className="font-medium text-[#e7dccb]">{msg.roll.label}</span>
                      <span className="font-dice text-[#b9aa96]">
                        [{msg.roll.rolls.join(' / ')}] {formatModifier(msg.roll.modifier)} =
                      </span>
                      <span className="font-dice text-base font-bold text-[#e9c47c]">
                        {msg.roll.total}
                      </span>
                      {renderOutcomeBadge(msg.roll)}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {dmLoading && (
            <div className="flex items-center gap-2.5 rounded-xl border border-[#d4a359]/20 bg-[#1d1713]/70 px-4 py-3 text-sm text-[#d4a359]">
              <Swords className="h-4 w-4 animate-pulse" />
              <span>地下城主正在翻阅命运卷轴并推演剧情...</span>
            </div>
          )}

          {dmError && (
            <div
              role="alert"
              className="rounded-xl border border-[#b83b3b]/50 bg-[#b83b3b]/15 px-4 py-3 text-xs text-[#f5b4b4]"
            >
              {dmError}
            </div>
          )}

          <div ref={feedEndRef} />
        </div>

        {/* Pending Event Node Dice Check Banner */}
        {pendingCheck && (
          <div className="border-t border-[#d4a359]/40 bg-gradient-to-r from-[#2c2118] via-[#241b14] to-[#2c2118] px-4 py-3.5 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-[#d4a359] px-1.5 py-0.5 text-[11px] font-bold text-[#13100e]">
                    事件检定节点
                  </span>
                  <span className="font-display text-sm font-bold text-[#f2e8d9]">
                    {pendingCheck.label}
                  </span>
                  <span className="font-dice rounded border border-[#d4a359]/40 bg-black/35 px-2 py-0.5 text-xs font-semibold text-[#e9c47c]">
                    DC {pendingCheck.dc} · 你的修正 {formatModifier(computePendingModifier())}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#b9aa96]">{pendingCheck.reason}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex rounded-lg border border-white/15 bg-black/35 p-0.5 text-xs">
                  {(
                    [
                      { key: 'advantage', label: '优势' },
                      { key: 'normal', label: '普通' },
                      { key: 'disadvantage', label: '劣势' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setRollMode(opt.key)}
                      className={`rounded-md px-2.5 py-1 transition ${
                        rollMode === opt.key
                          ? 'bg-[#d4a359] font-semibold text-[#13100e]'
                          : 'text-[#b9aa96] hover:text-[#f2e8d9]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <button
                  id="roll-pending-check-btn"
                  type="button"
                  disabled={isRolling || dmLoading}
                  onClick={handleResolvePendingCheck}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#d4a359] px-4 py-2 text-sm font-bold text-[#13100e] shadow-md transition hover:bg-[#e9c47c] disabled:opacity-50"
                >
                  <Dices className={`h-4 w-4 ${isRolling ? 'animate-dice' : ''}`} />
                  {isRolling ? '投掷中...' : '投掷 d20 判定'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Action Area: Pure Choice Buttons in Offline Mode, Free Input + Chips in Real AI Mode */}
        <div className="border-t border-white/10 bg-[#171310] px-4 py-3.5 sm:px-6">
          {isDemoMode ? (
            <div className="space-y-3">
              {pendingCheck ? (
                <div className="flex items-center justify-between gap-2 text-xs text-[#b9aa96]">
                  <span>当前处于事件检定节点，请点击上方「投掷 d20 判定」推进剧情。</span>
                </div>
              ) : (
                !dmLoading && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {(suggestedActions.length > 0
                      ? suggestedActions
                      : ['继续探索前方区域', '返回冒险大厅']
                    ).map((act, idx) => (
                      <button
                        key={`${act}-${idx}`}
                        type="button"
                        onClick={() => {
                          if (act.includes('切换真实 AI 模型') || act.includes('接入真实 AI 模型')) {
                            onOpenAISettings();
                          } else if (act.includes('返回大厅') || act.includes('返回冒险大厅')) {
                            onBackToLobby();
                          } else {
                            onSendPlayerAction(act, null);
                          }
                        }}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#d4a359]/35 bg-[#231b14] px-3.5 py-2.5 text-left text-xs font-medium text-[#f2e8d9] transition hover:border-[#d4a359] hover:bg-[#d4a359]/15"
                      >
                        <span>{act}</span>
                        <span className="shrink-0 text-[#d4a359]">→</span>
                      </button>
                    ))}
                  </div>
                )
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-[11px] text-[#847563]">
                <span>离线剧本模式仅支持选项分支交互 · 接入真实 AI 模型即可解锁自由文字输入与无限剧情</span>
                <button
                  type="button"
                  onClick={onOpenAISettings}
                  className="font-semibold text-[#d4a359] underline-offset-2 hover:text-[#e9c47c] hover:underline"
                >
                  接入真实 AI 模型
                </button>
              </div>
            </div>
          ) : (
            <>
              {!pendingCheck && suggestedActions.length > 0 && !dmLoading && (
                <div className="mb-2.5 flex flex-wrap gap-2">
                  {suggestedActions.map((act, idx) => (
                    <button
                      key={`${act}-${idx}`}
                      type="button"
                      onClick={() => onSendPlayerAction(act, null)}
                      className="rounded-full border border-[#d4a359]/30 bg-[#d4a359]/10 px-3 py-1 text-xs text-[#e9c47c] transition hover:border-[#d4a359] hover:bg-[#d4a359]/20"
                    >
                      {act}
                    </button>
                  ))}
                </div>
              )}

              <form onSubmit={handleSubmitAction} className="flex items-center gap-2.5">
                <input
                  id="player-action-input"
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  disabled={dmLoading}
                  placeholder={
                    pendingCheck
                      ? '请点击上方「投掷 d20 判定」完成检定，或在此输入其他应对策略...'
                      : '描述你的行动、台词或应对策略（例如：我抽出火把照亮石壁，并仔细聆听门后的动静）...'
                  }
                  className="flex-1 rounded-xl border border-white/15 bg-[#13100e] px-4 py-2.5 text-sm text-[#f2e8d9] outline-none transition placeholder:text-[#786a59] focus:border-[#d4a359]"
                />
                <button
                  id="send-action-btn"
                  type="submit"
                  disabled={dmLoading || !inputText.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#d4a359] px-4 py-2.5 text-sm font-semibold text-[#13100e] transition hover:bg-[#e9c47c] disabled:opacity-45"
                >
                  <Send className="h-4 w-4" />
                  <span className="hidden sm:inline">行动</span>
                </button>
              </form>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
