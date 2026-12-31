'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Dices,
  Send,
  Sparkles,
  MapPin,
  ArrowLeft,
  Scroll,
  Map,
  Swords,
  Wand2,
  KeyRound,
} from 'lucide-react';
import {
  ABILITY_LABELS,
  executeDiceCheck,
  formatModifier,
  getAbilityModifier,
  getProficiencyBonus,
  getSkillModifier,
  rollDiceExpression,
  SKILLS,
} from '@/lib/dnd-rules';
import { CharacterSheetSidebar } from '@/components/CharacterSheetSidebar';
import { SandboxMapPanel } from '@/components/SandboxMapPanel';
import { CombatPanel } from '@/components/CombatPanel';
import { DiceRollerModal } from '@/components/DiceRollerModal';
import type {
  AbilityKey,
  Campaign,
  DiceRollRecord,
  MapNode,
  RollMode,
  SkillKey,
  SpellEntry,
} from '@/types/dnd';

interface GameTableProps {
  campaign: Campaign;
  dmLoading: boolean;
  dmError: string | null;
  hasApiKey: boolean;
  canGenerateImages: boolean;
  generatingScene: boolean;
  liveSceneOverride?: string | null;
  onOpenAISettings: () => void;
  onRegenerateScene: () => void;
  onBackToLobby: () => void;
  onSendPlayerAction: (actionText: string, roll?: DiceRollRecord | null) => Promise<void>;
  onFreeRoll: (roll: DiceRollRecord) => Promise<void>;
  onTravelToNode: (node: MapNode) => Promise<void>;
  onResolveCombatTurn: (payload: {
    actionText: string;
    roll: DiceRollRecord;
    targetEnemyId?: string;
    damageToEnemy?: number;
    healPlayer?: number;
    spellLevelUsed?: number;
    featureUsedId?: string;
    potionConsumed?: boolean;
  }) => Promise<void>;
  onUsePotionOutOfCombat: (healRoll: DiceRollRecord) => Promise<void>;
  onCastUtilitySpell: (spell: SpellEntry, roll?: DiceRollRecord) => Promise<void>;
  onShortRest: (healRoll: DiceRollRecord) => Promise<void>;
  onLongRest: () => Promise<void>;
  onLevelUp: () => Promise<void>;
}

export function GameTable({
  campaign,
  dmLoading,
  dmError,
  hasApiKey,
  canGenerateImages,
  generatingScene,
  liveSceneOverride,
  onOpenAISettings,
  onRegenerateScene,
  onBackToLobby,
  onSendPlayerAction,
  onFreeRoll,
  onTravelToNode,
  onResolveCombatTurn,
  onUsePotionOutOfCombat,
  onCastUtilitySpell,
  onShortRest,
  onLongRest,
  onLevelUp,
}: GameTableProps) {
  const [inputText, setInputText] = useState('');
  const [rollMode, setRollMode] = useState<RollMode>(campaign.pendingCheck?.mode ?? 'normal');
  const [mobileDrawer, setMobileDrawer] = useState<'none' | 'sheet' | 'map'>('none');
  const [activeDiceModal, setActiveDiceModal] = useState<{
    roll: DiceRollRecord;
    onConfirmed: (finalRoll: DiceRollRecord) => void;
  } | null>(null);
  const feedEndRef = useRef<HTMLDivElement>(null);

  const { character, pendingCheck, suggestedActions, messages, combat } = campaign;
  const inCombat = Boolean(combat?.active);
  const activeSceneImg = liveSceneOverride || campaign.sceneImageUrl;

  useEffect(() => {
    setRollMode(campaign.pendingCheck?.mode ?? 'normal');
  }, [campaign.pendingCheck?.id, campaign.pendingCheck?.mode]);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, dmLoading]);

  const triggerDiceModal = (
    roll: DiceRollRecord,
    onConfirmed: (finalRoll: DiceRollRecord) => void
  ) => {
    setActiveDiceModal({ roll, onConfirmed });
  };

  const handleConfirmDiceModal = (finalRoll: DiceRollRecord) => {
    const callback = activeDiceModal?.onConfirmed;
    setActiveDiceModal(null);
    callback?.(finalRoll);
  };

  const computePendingCheckDetails = () => {
    if (!pendingCheck) {
      return { modifier: 0, abilityMod: 0, profBonus: 0, abilityLabel: '' };
    }
    const abilityMod = getAbilityModifier(character.abilities[pendingCheck.ability]);
    const isProf =
      Boolean(pendingCheck.skill) && character.proficientSkills.includes(pendingCheck.skill!);
    const profBonus = isProf ? getProficiencyBonus(character.level) : 0;
    return {
      modifier: abilityMod + profBonus,
      abilityMod,
      profBonus,
      abilityLabel: ABILITY_LABELS[pendingCheck.ability].zh,
    };
  };

  const handleRollPendingCheck = () => {
    if (!pendingCheck || dmLoading) return;
    const details = computePendingCheckDetails();
    const roll = executeDiceCheck({
      label: pendingCheck.label,
      modifier: details.modifier,
      mode: rollMode,
      dc: pendingCheck.dc,
      dieType: 20,
      abilityMod: details.abilityMod,
      abilityLabel: details.abilityLabel,
      profBonus: details.profBonus,
    });
    triggerDiceModal(roll, (confirmed) => {
      onSendPlayerAction(`进行「${pendingCheck.label}」掷骰判定`, confirmed);
    });
  };

  const handleQuickAbilityRoll = (ability: AbilityKey) => {
    if (dmLoading) return;
    const mod = getAbilityModifier(character.abilities[ability]);
    const roll = executeDiceCheck({
      label: `${ABILITY_LABELS[ability].zh}属性检定`,
      modifier: mod,
      mode: 'normal',
      dieType: 20,
      abilityMod: mod,
      abilityLabel: ABILITY_LABELS[ability].zh,
    });
    triggerDiceModal(roll, (confirmed) => {
      onFreeRoll(confirmed);
    });
  };

  const handleQuickSkillRoll = (skillKey: SkillKey) => {
    if (dmLoading) return;
    const def = SKILLS.find((s) => s.key === skillKey);
    if (!def) return;
    const abilityMod = getAbilityModifier(character.abilities[def.ability]);
    const profBonus = character.proficientSkills.includes(skillKey)
      ? getProficiencyBonus(character.level)
      : 0;
    const roll = executeDiceCheck({
      label: `${def.zh}检定 (${ABILITY_LABELS[def.ability].zh})`,
      modifier: getSkillModifier(character, skillKey),
      mode: 'normal',
      dieType: 20,
      abilityMod,
      abilityLabel: ABILITY_LABELS[def.ability].zh,
      profBonus,
    });
    triggerDiceModal(roll, (confirmed) => {
      onFreeRoll(confirmed);
    });
  };

  const handleFreeDieRoll = (sides: number) => {
    if (dmLoading) return;
    const roll = executeDiceCheck({
      label: `桌面自由掷骰 1d${sides}`,
      modifier: 0,
      mode: 'normal',
      dieType: sides,
    });
    triggerDiceModal(roll, (confirmed) => {
      onFreeRoll(confirmed);
    });
  };

  const handleUsePotionClick = () => {
    if (dmLoading) return;
    const roll = rollDiceExpression('2d4+2', {
      label: '饮用治疗药水 (2d4+2)',
      outcome: 'heal',
    });
    triggerDiceModal(roll, (confirmed) => {
      onUsePotionOutOfCombat(confirmed);
    });
  };

  const handleCastUtilitySpellClick = (spell: SpellEntry) => {
    if (dmLoading) return;
    if (spell.dice) {
      const roll = rollDiceExpression(spell.dice, {
        label: `施放法术 · ${spell.name}`,
        outcome: spell.effectType === 'heal' ? 'heal' : 'damage',
      });
      triggerDiceModal(roll, (confirmed) => {
        onCastUtilitySpell(spell, confirmed);
      });
    } else {
      onCastUtilitySpell(spell);
    }
  };

  const handleShortRestClick = () => {
    if (dmLoading || character.hitDiceRemaining <= 0) return;
    const conMod = getAbilityModifier(character.abilities.CON);
    const roll = rollDiceExpression(`1d${character.hitDie}`, {
      extraBonus: conMod,
      label: `短休恢复生命骰 (1d${character.hitDie}${formatModifier(conMod)})`,
      outcome: 'heal',
    });
    triggerDiceModal(roll, (confirmed) => {
      onShortRest(confirmed);
    });
  };

  const handleSubmitAction = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = inputText.trim();
    if (!text || dmLoading) return;
    if (!hasApiKey) {
      onOpenAISettings();
      return;
    }
    setInputText('');
    await onSendPlayerAction(text, null);
  };

  const renderOutcomeBadge = (roll: DiceRollRecord) => {
    if (roll.outcome === 'crit_success') {
      return (
        <span className="rounded bg-[#e9c47c] px-2 py-0.5 text-[11px] font-bold text-[#13100e]">
          大成功 · NAT 20
        </span>
      );
    }
    if (roll.outcome === 'crit_failure') {
      return (
        <span className="rounded bg-[#b83b3b] px-2 py-0.5 text-[11px] font-bold text-[#f2e8d9]">
          大失败 · NAT 1
        </span>
      );
    }
    if (roll.outcome === 'success') {
      return (
        <span className="rounded bg-[#3f825f]/30 px-2 py-0.5 text-[11px] font-semibold text-[#9ee6be]">
          成功 (目标 {roll.dc})
        </span>
      );
    }
    if (roll.outcome === 'failure') {
      return (
        <span className="rounded bg-[#b83b3b]/25 px-2 py-0.5 text-[11px] font-semibold text-[#f5b4b4]">
          失败 (目标 {roll.dc})
        </span>
      );
    }
    if (roll.outcome === 'damage') {
      return (
        <span className="rounded bg-[#d4823a]/30 px-2 py-0.5 text-[11px] font-semibold text-[#ffd2a1]">
          伤害结算
        </span>
      );
    }
    if (roll.outcome === 'heal') {
      return (
        <span className="rounded bg-[#3f825f]/30 px-2 py-0.5 text-[11px] font-semibold text-[#9ee6be]">
          恢复生命
        </span>
      );
    }
    return (
      <span className="rounded bg-white/10 px-2 py-0.5 text-[11px] text-[#d6c9b7]">自由掷骰</span>
    );
  };

  const pendingDetails = computePendingCheckDetails();

  return (
    <div className="mx-auto flex h-[calc(100vh-5.25rem)] max-w-[1440px] flex-col gap-3.5 lg:flex-row">
      {/* LEFT COLUMN: Complete D&D 5e Character Sheet */}
      <aside className="tavern-panel hidden w-72 shrink-0 overflow-hidden rounded-2xl p-3.5 lg:flex lg:flex-col xl:w-80">
        <CharacterSheetSidebar
          character={character}
          inCombat={inCombat}
          disabled={dmLoading}
          onQuickAbilityRoll={handleQuickAbilityRoll}
          onQuickSkillRoll={handleQuickSkillRoll}
          onFreeDieRoll={handleFreeDieRoll}
          onUsePotionOutOfCombat={handleUsePotionClick}
          onCastUtilitySpell={handleCastUtilitySpellClick}
          onShortRest={handleShortRestClick}
          onLongRest={onLongRest}
          onLevelUp={onLevelUp}
        />
      </aside>

      {/* CENTER COLUMN: Scene Viewport + Narrative Chronicle + Combat/Dice HUD */}
      <section className="tavern-panel flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl">
        {/* Atmospheric Painted Scene Viewport Header */}
        <div className="relative h-36 shrink-0 overflow-hidden border-b border-white/10 sm:h-40">
          <img
            src={activeSceneImg}
            alt={campaign.location}
            className="h-full w-full object-cover transition-all duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#16120f] via-[#16120f]/55 to-[#16120f]/30" />

          {/* Top Bar Controls over Scene */}
          <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onBackToLobby}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-black/55 px-2.5 py-1.5 text-xs text-[#f2e8d9] backdrop-blur-sm transition hover:bg-black/75"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">返回大厅</span>
            </button>

            <div className="flex items-center gap-1.5">
              {canGenerateImages && (
                <button
                  type="button"
                  disabled={generatingScene || dmLoading}
                  onClick={onRegenerateScene}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#d4a359]/45 bg-black/60 px-2.5 py-1.5 text-[11px] font-medium text-[#e9c47c] backdrop-blur-sm transition hover:bg-[#d4a359]/25 disabled:opacity-50"
                >
                  <Wand2 className="h-3.5 w-3.5" />
                  {generatingScene ? '绘制场景中...' : 'AI 绘制场景'}
                </button>
              )}

              <button
                type="button"
                onClick={() => setMobileDrawer(mobileDrawer === 'sheet' ? 'none' : 'sheet')}
                className="inline-flex items-center gap-1 rounded-lg border border-[#d4a359]/40 bg-black/65 px-2.5 py-1.5 text-xs font-medium text-[#e9c47c] backdrop-blur-sm lg:hidden"
              >
                <Scroll className="h-3.5 w-3.5" />
                角色卡 ({character.hp}/{character.maxHp})
              </button>

              <button
                type="button"
                onClick={() => setMobileDrawer(mobileDrawer === 'map' ? 'none' : 'map')}
                className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-black/65 px-2.5 py-1.5 text-xs font-medium text-[#f2e8d9] backdrop-blur-sm lg:hidden"
              >
                <Map className="h-3.5 w-3.5 text-[#d4a359]" />
                沙盘
              </button>
            </div>
          </div>

          {/* Bottom Scene Title & Location */}
          <div className="absolute bottom-3 left-4 right-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-md bg-black/60 px-2 py-0.5 text-[11px] font-medium text-[#e9c47c] backdrop-blur-sm">
                <MapPin className="h-3 w-3" />
                <span>{campaign.location}</span>
              </div>
              <h1 className="font-display mt-1 text-lg font-bold text-[#f2e8d9] drop-shadow sm:text-xl">
                {campaign.title}
              </h1>
            </div>
            {inCombat && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#b83b3b] px-2.5 py-1 text-xs font-bold text-white shadow">
                <Swords className="h-3.5 w-3.5" />
                战斗遭遇中
              </span>
            )}
          </div>
        </div>

        {/* Mobile Drawers */}
        {mobileDrawer === 'sheet' && (
          <div className="max-h-80 overflow-y-auto border-b border-white/10 bg-[#171310] p-3.5 lg:hidden">
            <CharacterSheetSidebar
              character={character}
              inCombat={inCombat}
              disabled={dmLoading}
              onQuickAbilityRoll={handleQuickAbilityRoll}
              onQuickSkillRoll={handleQuickSkillRoll}
              onFreeDieRoll={handleFreeDieRoll}
              onUsePotionOutOfCombat={handleUsePotionClick}
              onCastUtilitySpell={handleCastUtilitySpellClick}
              onShortRest={handleShortRestClick}
              onLongRest={onLongRest}
              onLevelUp={onLevelUp}
            />
          </div>
        )}
        {mobileDrawer === 'map' && (
          <div className="max-h-80 overflow-y-auto border-b border-white/10 bg-[#171310] p-3.5 lg:hidden">
            <SandboxMapPanel
              mapNodes={campaign.mapNodes}
              quests={campaign.quests}
              npcs={campaign.npcs}
              eventNodes={campaign.eventNodes}
              inCombat={inCombat}
              disabled={dmLoading}
              onTravelToNode={(node) => {
                setMobileDrawer('none');
                onTravelToNode(node);
              }}
            />
          </div>
        )}

        {/* Missing API Key Banner */}
        {!hasApiKey && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d4a359]/40 bg-[#2a1f14] px-4 py-2.5 text-xs text-[#f2e8d9]">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 shrink-0 text-[#e9c47c]" />
              <span>
                尚未连接 AI 模型。请配置你的 DeepSeek / OpenAI / 通义千问 / Gemini API Key 以唤醒自由 AI 地下城主。
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenAISettings}
              className="shrink-0 rounded-lg bg-[#d4a359] px-3 py-1 font-bold text-[#13100e] hover:bg-[#e9c47c]"
            >
              立即配置 Key
            </button>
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
                    <span>地下城主 · AI DM</span>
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
                              ? 'bg-[#3f825f]/25 text-[#9ee6be]'
                              : 'bg-[#b83b3b]/25 text-[#f5b4b4]'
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

            if (msg.role === 'system') {
              return (
                <div
                  key={msg.id}
                  className="mx-auto flex max-w-xl flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/40 px-4 py-2.5 text-xs text-[#d6c9b7]"
                >
                  <div className="flex items-center gap-2">
                    <Dices className="h-4 w-4 text-[#d4a359]" />
                    <span>{msg.roll ? msg.roll.label : msg.content}</span>
                  </div>
                  {msg.roll && (
                    <div className="font-dice flex items-center gap-2">
                      <span className="text-[#b9aa96]">
                        [{msg.roll.rolls.join(', ')}]
                        {msg.roll.modifier !== 0 ? ` ${formatModifier(msg.roll.modifier)}` : ''} =
                      </span>
                      <span className="text-base font-bold text-[#e9c47c]">{msg.roll.total}</span>
                      {renderOutcomeBadge(msg.roll)}
                    </div>
                  )}
                </div>
              );
            }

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
                        [{msg.roll.rolls.join(' / ')}]
                        {msg.roll.modifier !== 0 ? ` ${formatModifier(msg.roll.modifier)}` : ''} =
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
            <div className="flex items-center gap-2.5 rounded-xl border border-[#d4a359]/25 bg-[#1d1713]/80 px-4 py-3 text-sm text-[#e9c47c]">
              <Swords className="h-4 w-4 animate-pulse" />
              <span>AI 地下城主正在推演世界因果与分支剧情...</span>
            </div>
          )}

          {dmError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#b83b3b]/50 bg-[#b83b3b]/15 px-4 py-3 text-xs text-[#f5b4b4]"
            >
              <span>{dmError}</span>
              <button
                type="button"
                onClick={onOpenAISettings}
                className="rounded-lg border border-[#f5b4b4]/40 px-2.5 py-1 font-semibold hover:bg-white/10"
              >
                检查模型设置
              </button>
            </div>
          )}

          <div ref={feedEndRef} />
        </div>

        {/* Turn-Based Combat HUD (when in combat) */}
        {inCombat && combat && (
          <CombatPanel
            combat={combat}
            character={character}
            disabled={dmLoading}
            onTriggerDiceRoll={triggerDiceModal}
            onResolveCombatTurn={onResolveCombatTurn}
          />
        )}

        {/* Event Node Check Banner (when DM requests a non-combat check) */}
        {!inCombat && pendingCheck && (
          <div className="border-t border-[#d4a359]/45 bg-gradient-to-r from-[#2c2118] via-[#241b14] to-[#2c2118] px-4 py-3.5 sm:px-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-[#d4a359] px-1.5 py-0.5 text-[10px] font-bold text-[#13100e]">
                    事件检定节点
                  </span>
                  <span className="font-display text-sm font-bold text-[#f2e8d9]">
                    {pendingCheck.label}
                  </span>
                  <span className="font-dice rounded border border-[#d4a359]/40 bg-black/35 px-2 py-0.5 text-xs font-semibold text-[#e9c47c]">
                    DC {pendingCheck.dc} · 修正 {formatModifier(pendingDetails.modifier)}
                    {pendingDetails.profBonus > 0 ? ' (含熟练)' : ''}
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
                  disabled={dmLoading}
                  onClick={handleRollPendingCheck}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#d4a359] px-4 py-2 text-sm font-bold text-[#13100e] shadow-md transition hover:bg-[#e9c47c] disabled:opacity-50"
                >
                  <Dices className="h-4 w-4" />
                  投掷 d20 判定
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Free-Form Roleplay Input Bar + Contextual Suggestions */}
        <div className="border-t border-white/10 bg-[#171310] px-4 py-3 sm:px-5">
          {!pendingCheck && !inCombat && suggestedActions.length > 0 && !dmLoading && (
            <div className="mb-2.5 flex flex-wrap gap-1.5">
              {suggestedActions.map((act, idx) => (
                <button
                  key={`${act}-${idx}`}
                  type="button"
                  onClick={() => {
                    if (!hasApiKey) {
                      onOpenAISettings();
                      return;
                    }
                    onSendPlayerAction(act, null);
                  }}
                  className="rounded-full border border-[#d4a359]/30 bg-[#d4a359]/10 px-3 py-1 text-xs text-[#e9c47c] transition hover:border-[#d4a359] hover:bg-[#d4a359]/20"
                >
                  {act}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmitAction} className="flex items-center gap-2">
            <input
              id="player-action-input"
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              disabled={dmLoading}
              placeholder={
                !hasApiKey
                  ? '请先配置 AI 模型 API Key 以开启自由对话跑团...'
                  : inCombat
                    ? '可直接点上方战斗栏，或在此输入任意创意战术行动（如：掀翻火盆阻挡敌人）...'
                    : pendingCheck
                      ? '请点击上方「投掷 d20 判定」，或输入其他应对策略...'
                      : '自由描述你的行动、台词或探索意图（AI 地下城主将实时即兴回应）...'
              }
              className="flex-1 rounded-xl border border-white/15 bg-[#13100e] px-3.5 py-2.5 text-sm text-[#f2e8d9] outline-none transition placeholder:text-[#786a59] focus:border-[#d4a359]"
            />
            <button
              id="send-action-btn"
              type="submit"
              disabled={dmLoading || (!inputText.trim() && hasApiKey)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#d4a359] px-4 py-2.5 text-sm font-semibold text-[#13100e] transition hover:bg-[#e9c47c] disabled:opacity-45"
            >
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">{hasApiKey ? '行动' : '配置 Key'}</span>
            </button>
          </form>
        </div>
      </section>

      {/* RIGHT COLUMN: Sandbox Node Map + Quests + NPCs */}
      <aside className="tavern-panel hidden w-72 shrink-0 overflow-hidden rounded-2xl p-3.5 lg:flex lg:flex-col xl:w-80">
        <SandboxMapPanel
          mapNodes={campaign.mapNodes}
          quests={campaign.quests}
          npcs={campaign.npcs}
          eventNodes={campaign.eventNodes}
          inCombat={inCombat}
          disabled={dmLoading}
          onTravelToNode={onTravelToNode}
        />
      </aside>

      {/* Ceremonial Animated Polyhedral Dice Modal */}
      <DiceRollerModal
        roll={activeDiceModal?.roll ?? null}
        onConfirm={handleConfirmDiceModal}
      />
    </div>
  );
}
