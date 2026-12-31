'use client';

import React, { useState } from 'react';
import {
  Heart,
  Shield,
  Coins,
  Dices,
  Sparkles,
  Backpack,
  BookOpen,
  Swords,
  Moon,
  Sun,
  ArrowUpCircle,
} from 'lucide-react';
import {
  ABILITY_KEYS,
  ABILITY_LABELS,
  canCharacterLevelUp,
  formatModifier,
  getAbilityModifier,
  getProficiencyBonus,
  getSkillModifier,
  getXpForNextLevel,
  SKILLS,
} from '@/lib/dnd-rules';
import type { AbilityKey, CharacterSheet, SkillKey, SpellEntry } from '@/types/dnd';

interface CharacterSheetSidebarProps {
  character: CharacterSheet;
  inCombat: boolean;
  disabled: boolean;
  onQuickAbilityRoll: (ability: AbilityKey) => void;
  onQuickSkillRoll: (skill: SkillKey) => void;
  onFreeDieRoll: (sides: number) => void;
  onUsePotionOutOfCombat: () => void;
  onCastUtilitySpell: (spell: SpellEntry) => void;
  onShortRest: () => void;
  onLongRest: () => void;
  onLevelUp: () => void;
}

const FREE_DICE = [4, 6, 8, 10, 12, 20, 100];

export function CharacterSheetSidebar({
  character,
  inCombat,
  disabled,
  onQuickAbilityRoll,
  onQuickSkillRoll,
  onFreeDieRoll,
  onUsePotionOutOfCombat,
  onCastUtilitySpell,
  onShortRest,
  onLongRest,
  onLevelUp,
}: CharacterSheetSidebarProps) {
  const [tab, setTab] = useState<'stats' | 'spells' | 'gear'>('stats');

  const hpPct = Math.max(0, Math.min(100, Math.round((character.hp / Math.max(1, character.maxHp)) * 100)));
  const xpTarget = getXpForNextLevel(character.level);
  const xpPct = Math.max(0, Math.min(100, Math.round((character.xp / Math.max(1, xpTarget)) * 100)));
  const readyToLevelUp = canCharacterLevelUp(character);
  const profBonus = getProficiencyBonus(character.level);

  return (
    <div className="flex h-full flex-col space-y-3">
      {/* Portrait + Core Vitals */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-black/30">
        <div className="flex items-center gap-3 p-3">
          <img
            src={character.portraitUrl}
            alt={character.name}
            className="h-16 w-14 shrink-0 rounded-xl border border-[#d4a359]/40 object-cover object-top"
          />
          <div className="min-w-0 flex-1">
            <h2 className="font-display truncate text-base font-bold text-[#f2e8d9]">
              {character.name}
            </h2>
            <p className="truncate text-[11px] text-[#b9aa96]">
              Lv.{character.level} {character.race} · {character.className}
            </p>
            <div className="mt-1.5 flex items-center gap-2 text-[10px] text-[#9c8c78]">
              <span className="font-dice rounded bg-[#d4a359]/15 px-1.5 py-0.5 text-[#e9c47c]">
                熟练 +{profBonus}
              </span>
              <span>{character.alignment}</span>
            </div>
          </div>
        </div>

        {/* HP & XP Bars */}
        <div className="space-y-2 border-t border-white/10 px-3 py-2.5">
          <div>
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <span className="flex items-center gap-1 text-[#d6c9b7]">
                <Heart className="h-3 w-3 text-[#c85a5a]" /> 生命值
              </span>
              <span className="font-dice font-bold text-[#f2e8d9]">
                {character.hp} / {character.maxHp}
                {character.tempHp > 0 && (
                  <span className="ml-1 text-[#7fb596]">(+{character.tempHp})</span>
                )}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-black/55">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#a83232] to-[#d9534f] transition-all duration-300"
                style={{ width: `${hpPct}%` }}
              />
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-[10px] text-[#9c8c78]">
              <span>经验 XP</span>
              <span className="font-dice text-[#e9c47c]">
                {character.xp} / {xpTarget}
              </span>
            </div>
            <div className="h-1 overflow-hidden rounded-full bg-black/55">
              <div
                className="h-full rounded-full bg-[#d4a359] transition-all duration-300"
                style={{ width: `${xpPct}%` }}
              />
            </div>
          </div>

          {readyToLevelUp && (
            <button
              type="button"
              disabled={disabled}
              onClick={onLevelUp}
              className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#e9c47c] py-1.5 text-xs font-extrabold text-[#13100e] shadow-md transition hover:bg-[#fff0c4]"
            >
              <ArrowUpCircle className="h-3.5 w-3.5" />
              经验已满 · 立即升至 Lv.{character.level + 1}！
            </button>
          )}
        </div>

        {/* AC / Speed / Gold */}
        <div className="grid grid-cols-3 border-t border-white/10 bg-black/25 text-center">
          <div className="border-r border-white/10 py-1.5">
            <div className="flex items-center justify-center gap-1 text-[10px] text-[#9c8c78]">
              <Shield className="h-3 w-3 text-[#d4a359]" /> AC
            </div>
            <div className="font-dice text-xs font-bold text-[#f2e8d9]">{character.ac}</div>
          </div>
          <div className="border-r border-white/10 py-1.5">
            <div className="text-[10px] text-[#9c8c78]">速度 / 生命骰</div>
            <div className="font-dice text-xs font-bold text-[#f2e8d9]">
              {character.speed}尺 · {character.hitDiceRemaining}d{character.hitDie}
            </div>
          </div>
          <div className="py-1.5">
            <div className="flex items-center justify-center gap-1 text-[10px] text-[#9c8c78]">
              <Coins className="h-3 w-3 text-[#e9c47c]" /> 金币
            </div>
            <div className="font-dice text-xs font-bold text-[#e9c47c]">{character.gold}</div>
          </div>
        </div>
      </div>

      {/* Rest Controls (when out of combat) */}
      {!inCombat && (
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={disabled || character.hitDiceRemaining <= 0}
            onClick={onShortRest}
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/10 bg-black/30 py-1.5 text-[11px] text-[#d6c9b7] transition hover:border-[#d4a359]/45 hover:text-[#e9c47c] disabled:opacity-40"
            title="消耗 1 颗生命骰恢复生命并重置短休特性"
          >
            <Sun className="h-3 w-3 text-[#d4a359]" />
            短休 ({character.hitDiceRemaining}骰)
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={onLongRest}
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/10 bg-black/30 py-1.5 text-[11px] text-[#d6c9b7] transition hover:border-[#d4a359]/45 hover:text-[#e9c47c] disabled:opacity-40"
            title="回复全部生命值、法术位与技能次数"
          >
            <Moon className="h-3 w-3 text-[#9ee6be]" />
            长休恢复
          </button>
        </div>
      )}

      {/* Sheet Sub-Tabs */}
      <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-black/35 p-1">
        {(
          [
            { id: 'stats', label: '属性技能', icon: Dices },
            { id: 'spells', label: '法术特性', icon: BookOpen },
            { id: 'gear', label: '行囊志', icon: Backpack },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold transition ${
                active
                  ? 'bg-[#d4a359] text-[#13100e]'
                  : 'text-[#b9aa96] hover:bg-white/5 hover:text-[#f2e8d9]'
              }`}
            >
              <Icon className="h-3 w-3" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Sub-Tab Content */}
      <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
        {tab === 'stats' && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-1.5">
              {ABILITY_KEYS.map((key) => {
                const score = character.abilities[key];
                const mod = getAbilityModifier(score);
                const isSaveProf = character.savingThrows.includes(key);
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={disabled}
                    onClick={() => onQuickAbilityRoll(key)}
                    className="rounded-xl border border-white/10 bg-black/30 px-1.5 py-2 text-center transition hover:border-[#d4a359]/60 hover:bg-[#d4a359]/10"
                  >
                    <div className="flex items-center justify-center gap-1 text-[10px] text-[#b9aa96]">
                      {isSaveProf && <span className="h-1.5 w-1.5 rounded-full bg-[#d4a359]" />}
                      {ABILITY_LABELS[key].zh}
                    </div>
                    <div className="font-dice text-sm font-bold text-[#e9c47c]">
                      {formatModifier(mod)}
                    </div>
                    <div className="font-dice text-[10px] text-[#847563]">{score}</div>
                  </button>
                );
              })}
            </div>

            <div className="space-y-0.5 rounded-xl border border-white/10 bg-black/25 p-2">
              <div className="mb-1 px-1 text-[10px] text-[#847563]">点击任意技能直接掷 d20</div>
              {SKILLS.map((s) => {
                const isProf = character.proficientSkills.includes(s.key);
                const mod = getSkillModifier(character, s.key);
                return (
                  <button
                    key={s.key}
                    type="button"
                    disabled={disabled}
                    onClick={() => onQuickSkillRoll(s.key)}
                    className="flex w-full items-center justify-between rounded-md px-2 py-1 text-[11px] transition hover:bg-white/5"
                  >
                    <span className="flex items-center gap-1.5 text-[#d6c9b7]">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isProf ? 'bg-[#d4a359]' : 'bg-white/15'
                        }`}
                      />
                      {s.zh}
                      <span className="text-[9px] text-[#847563]">
                        {ABILITY_LABELS[s.ability].zh}
                      </span>
                    </span>
                    <span className="font-dice font-semibold text-[#e9c47c]">
                      {formatModifier(mod)}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Free Dice Tray */}
            <div className="rounded-xl border border-white/10 bg-black/25 p-2.5">
              <div className="mb-1.5 text-[10px] font-medium text-[#9c8c78]">桌面自由骰盘</div>
              <div className="flex flex-wrap gap-1.5">
                {FREE_DICE.map((sides) => (
                  <button
                    key={sides}
                    type="button"
                    disabled={disabled}
                    onClick={() => onFreeDieRoll(sides)}
                    className="font-dice rounded-lg border border-[#d4a359]/30 bg-[#13100e] px-2 py-1 text-[11px] font-semibold text-[#e9c47c] transition hover:border-[#d4a359] hover:bg-[#d4a359]/15"
                  >
                    d{sides}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'spells' && (
          <div className="space-y-3">
            {/* Spell Slots */}
            {Object.keys(character.spellSlots).length > 0 && (
              <div className="rounded-xl border border-[#d4a359]/30 bg-[#d4a359]/8 p-3">
                <div className="mb-2 text-[11px] font-semibold text-[#e9c47c]">法术位池</div>
                <div className="space-y-1.5">
                  {Object.entries(character.spellSlots).map(([lvl, pool]) => {
                    const remaining = Math.max(0, pool.max - pool.used);
                    return (
                      <div key={lvl} className="flex items-center justify-between text-xs">
                        <span className="text-[#d6c9b7]">{lvl} 环法术位</span>
                        <div className="flex items-center gap-1">
                          {Array.from({ length: pool.max }).map((_, i) => (
                            <span
                              key={i}
                              className={`h-2.5 w-2.5 rounded-full border ${
                                i < remaining
                                  ? 'border-[#e9c47c] bg-[#e9c47c]'
                                  : 'border-white/25 bg-transparent'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Spells */}
            {character.spells.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-[#b9aa96]">已备法术（点击施放）</div>
                {character.spells.map((sp) => {
                  const pool = sp.level > 0 ? character.spellSlots[String(sp.level)] : null;
                  const exhausted = Boolean(pool && pool.used >= pool.max);
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      disabled={disabled || exhausted}
                      onClick={() => onCastUtilitySpell(sp)}
                      className="w-full rounded-xl border border-white/10 bg-black/30 p-2.5 text-left transition hover:border-[#d4a359]/50 disabled:opacity-45"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#f2e8d9]">{sp.name}</span>
                        <span className="font-dice text-[10px] text-[#e9c47c]">
                          {sp.level === 0 ? '戏法' : `${sp.level}环`}
                          {sp.dice ? ` · ${sp.dice}` : ''}
                        </span>
                      </div>
                      <p className="mt-1 text-[10px] leading-snug text-[#9c8c78]">
                        {sp.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Class Features */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-[#b9aa96]">职业特性</div>
              {character.classFeatures.map((feat) => (
                <div
                  key={feat.id}
                  className="rounded-xl border border-white/10 bg-black/30 p-2.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#f2e8d9]">{feat.name}</span>
                    <span className="font-dice text-[10px] text-[#d4a359]">
                      {feat.maxUses > 0 ? `${feat.usesRemaining}/${feat.maxUses}` : '被动'}
                    </span>
                  </div>
                  <p className="mt-1 text-[10px] leading-snug text-[#9c8c78]">
                    {feat.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'gear' && (
          <div className="space-y-3">
            {/* Equipped Weapon */}
            <div className="rounded-xl border border-[#d4a359]/35 bg-[#d4a359]/10 p-2.5">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold text-[#e9c47c]">
                <Swords className="h-3 w-3" /> 当前主手武器
              </div>
              <div className="mt-1 flex items-center justify-between text-xs font-bold text-[#f2e8d9]">
                <span>{character.equippedWeapon.name}</span>
                <span className="font-dice text-[#e9c47c]">
                  {character.equippedWeapon.damageDice} {character.equippedWeapon.damageType}
                </span>
              </div>
            </div>

            {/* Inventory List */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-[#b9aa96]">随身行囊</div>
              {character.inventory.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/30 px-2.5 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium text-[#f2e8d9]">
                      {item.name}
                      {item.qty > 1 && (
                        <span className="font-dice ml-1 text-[10px] text-[#e9c47c]">×{item.qty}</span>
                      )}
                    </div>
                    {item.description && (
                      <div className="truncate text-[10px] text-[#847563]">{item.description}</div>
                    )}
                  </div>
                  {item.category === 'potion' && item.qty > 0 && !inCombat && (
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={onUsePotionOutOfCombat}
                      className="shrink-0 rounded bg-[#3f825f]/30 px-2 py-0.5 text-[10px] font-semibold text-[#9ee6be] hover:bg-[#3f825f]/50"
                    >
                      饮用
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Personality / Ideal / Bond / Flaw */}
            <div className="space-y-2 rounded-xl border border-white/10 bg-black/25 p-3 text-[11px]">
              <div className="flex items-center gap-1 font-semibold text-[#e9c47c]">
                <Sparkles className="h-3 w-3" /> 人物志
              </div>
              {character.personality && (
                <div>
                  <span className="text-[#847563]">性格：</span>
                  <span className="text-[#d6c9b7]">{character.personality}</span>
                </div>
              )}
              {character.ideal && (
                <div>
                  <span className="text-[#847563]">理想：</span>
                  <span className="text-[#d6c9b7]">{character.ideal}</span>
                </div>
              )}
              {character.bond && (
                <div>
                  <span className="text-[#847563]">羁绊：</span>
                  <span className="text-[#d6c9b7]">{character.bond}</span>
                </div>
              )}
              {character.flaw && (
                <div>
                  <span className="text-[#847563]">瑕疵：</span>
                  <span className="text-[#d6c9b7]">{character.flaw}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
