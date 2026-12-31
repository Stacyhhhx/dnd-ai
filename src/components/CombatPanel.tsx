'use client';

import React, { useState } from 'react';
import { Swords, Shield, Sparkles, Flame, Heart, Dices, Zap } from 'lucide-react';
import {
  ABILITY_LABELS,
  executeDiceCheck,
  formatModifier,
  getAbilityModifier,
  getProficiencyBonus,
  rollDiceExpression,
} from '@/lib/dnd-rules';
import type {
  CharacterSheet,
  ClassFeature,
  CombatEnemy,
  CombatState,
  DiceRollRecord,
  SpellEntry,
} from '@/types/dnd';

interface CombatPanelProps {
  combat: CombatState;
  character: CharacterSheet;
  disabled: boolean;
  onTriggerDiceRoll: (
    roll: DiceRollRecord,
    onConfirmed: (finalRoll: DiceRollRecord) => void
  ) => void;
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
}

export function CombatPanel({
  combat,
  character,
  disabled,
  onTriggerDiceRoll,
  onResolveCombatTurn,
}: CombatPanelProps) {
  const livingEnemies = combat.enemies.filter((e) => e.hp > 0);
  const [selectedEnemyId, setSelectedEnemyId] = useState<string>(livingEnemies[0]?.id ?? '');
  const [drawer, setDrawer] = useState<'none' | 'spells' | 'features'>('none');
  const [pendingHit, setPendingHit] = useState<{
    enemy: CombatEnemy;
    isCrit: boolean;
    attackRoll: DiceRollRecord;
  } | null>(null);

  const targetEnemy =
    livingEnemies.find((e) => e.id === selectedEnemyId) ?? livingEnemies[0] ?? null;

  const wpn = character.equippedWeapon;
  const atkAbilityMod = getAbilityModifier(character.abilities[wpn.attackAbility]);
  const profBonus = getProficiencyBonus(character.level);
  const attackBonus = atkAbilityMod + profBonus;

  const potionItem = character.inventory.find(
    (i) => i.category === 'potion' && i.qty > 0
  );

  // Step 1 of weapon attack: Roll d20 vs Enemy AC
  const handleWeaponAttack = () => {
    if (!targetEnemy || disabled) return;
    const attackRoll = executeDiceCheck({
      label: `武器攻击 · ${wpn.name} → ${targetEnemy.name}`,
      modifier: attackBonus,
      mode: 'normal',
      dc: targetEnemy.ac,
      dieType: 20,
      abilityMod: atkAbilityMod,
      abilityLabel: ABILITY_LABELS[wpn.attackAbility].zh,
      profBonus,
    });

    onTriggerDiceRoll(attackRoll, (confirmed) => {
      const hit = confirmed.outcome === 'crit_success' || confirmed.outcome === 'success';
      if (hit) {
        setPendingHit({
          enemy: targetEnemy,
          isCrit: confirmed.outcome === 'crit_success',
          attackRoll: confirmed,
        });
      } else {
        onResolveCombatTurn({
          actionText: `挥舞「${wpn.name}」攻击 ${targetEnemy.name}（命中检定 ${confirmed.total} vs AC ${targetEnemy.ac}，未命中！）`,
          roll: confirmed,
          targetEnemyId: targetEnemy.id,
          damageToEnemy: 0,
        });
      }
    });
  };

  // Step 2 of weapon attack: Roll weapon damage dice (doubled on Nat 20!)
  const handleRollDamage = () => {
    if (!pendingHit || disabled) return;
    const dmgRoll = rollDiceExpression(wpn.damageDice, {
      isCrit: pendingHit.isCrit,
      extraBonus: atkAbilityMod,
      label: `${pendingHit.isCrit ? '暴击双倍伤害！' : '伤害掷骰 · '}${wpn.name} (${wpn.damageType})`,
      outcome: 'damage',
    });

    const hitInfo = pendingHit;
    setPendingHit(null);

    onTriggerDiceRoll(dmgRoll, (confirmedDmg) => {
      onResolveCombatTurn({
        actionText: `使用「${wpn.name}」${hitInfo.isCrit ? '暴击' : '命中'} ${hitInfo.enemy.name}（命中 ${hitInfo.attackRoll.total} vs AC ${hitInfo.enemy.ac}），造成 ${confirmedDmg.total} 点${wpn.damageType}伤害！`,
        roll: confirmedDmg,
        targetEnemyId: hitInfo.enemy.id,
        damageToEnemy: confirmedDmg.total,
      });
    });
  };

  const handleCastSpell = (spell: SpellEntry) => {
    if (disabled) return;
    if (spell.level > 0) {
      const pool = character.spellSlots[String(spell.level)];
      if (!pool || pool.used >= pool.max) return;
    }
    setDrawer('none');

    if (spell.dice) {
      const roll = rollDiceExpression(spell.dice, {
        label: `施放法术 · ${spell.name} (${spell.level === 0 ? '戏法' : `${spell.level}环`})`,
        outcome: spell.effectType === 'heal' ? 'heal' : 'damage',
      });
      onTriggerDiceRoll(roll, (confirmed) => {
        onResolveCombatTurn({
          actionText:
            spell.effectType === 'heal'
              ? `施放「${spell.name}」，圣光/魔力流转回复了 ${confirmed.total} 点生命值！`
              : `向 ${targetEnemy?.name || '敌人'} 施放「${spell.name}」，造成 ${confirmed.total} 点法术伤害！`,
          roll: confirmed,
          targetEnemyId: spell.effectType === 'damage' ? targetEnemy?.id : undefined,
          damageToEnemy: spell.effectType === 'damage' ? confirmed.total : 0,
          healPlayer: spell.effectType === 'heal' ? confirmed.total : 0,
          spellLevelUsed: spell.level > 0 ? spell.level : undefined,
        });
      });
    } else {
      const freeRoll = executeDiceCheck({
        label: `施放战术法术 · ${spell.name}`,
        modifier: profBonus,
        mode: 'normal',
        dieType: 20,
      });
      onResolveCombatTurn({
        actionText: `施放法术「${spell.name}」：${spell.description}`,
        roll: freeRoll,
        spellLevelUsed: spell.level > 0 ? spell.level : undefined,
      });
    }
  };

  const handleUseFeature = (feat: ClassFeature) => {
    if (disabled || (feat.maxUses > 0 && feat.usesRemaining <= 0)) return;
    setDrawer('none');
    const expr = feat.dice || '1d6';
    const roll = rollDiceExpression(expr, {
      label: `发动职业特性 · ${feat.name}`,
      outcome: feat.effectType === 'heal' ? 'heal' : 'damage',
    });
    onTriggerDiceRoll(roll, (confirmed) => {
      onResolveCombatTurn({
        actionText:
          feat.effectType === 'heal'
            ? `发动职业特性「${feat.name}」，重振精神恢复 ${confirmed.total} 点生命值！`
            : `发动职业特性「${feat.name}」打击 ${targetEnemy?.name || '敌人'}，额外造成 ${confirmed.total} 点伤害！`,
        roll: confirmed,
        targetEnemyId: feat.effectType === 'damage' ? targetEnemy?.id : undefined,
        damageToEnemy: feat.effectType === 'damage' ? confirmed.total : 0,
        healPlayer: feat.effectType === 'heal' ? confirmed.total : 0,
        featureUsedId: feat.maxUses > 0 ? feat.id : undefined,
      });
    });
  };

  const handleDrinkPotion = () => {
    if (!potionItem || disabled) return;
    const roll = rollDiceExpression('2d4+2', {
      label: `饮用 ${potionItem.name} (2d4+2)`,
      outcome: 'heal',
    });
    onTriggerDiceRoll(roll, (confirmed) => {
      onResolveCombatTurn({
        actionText: `在战局间隙迅速饮下「${potionItem.name}」，恢复了 ${confirmed.total} 点生命值！`,
        roll: confirmed,
        healPlayer: confirmed.total,
        potionConsumed: true,
      });
    });
  };

  return (
    <div className="border-t-2 border-[#b83b3b]/60 bg-gradient-to-b from-[#281615] to-[#1a1311] px-4 py-3.5 sm:px-5">
      {/* Top Row: Round + Initiative Order */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-[#b83b3b] px-2 py-0.5 text-[11px] font-bold text-[#f2e8d9]">
            <Swords className="h-3 w-3" />
            回合制战斗 · 第 {combat.round} 轮
          </span>
          <div className="flex flex-wrap items-center gap-1 text-[10px]">
            {combat.turnOrder.map((unit, idx) => (
              <span
                key={unit.id}
                className={`rounded px-1.5 py-0.5 ${
                  idx === combat.activeTurnIndex
                    ? 'border border-[#e9c47c] bg-[#d4a359]/25 font-bold text-[#ffe3a3]'
                    : unit.isPlayer
                      ? 'bg-white/10 text-[#d6c9b7]'
                      : 'bg-black/40 text-[#9c8c78]'
                }`}
              >
                {unit.name} ({unit.initiative})
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Enemy Cards */}
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {combat.enemies.map((enemy) => {
          const dead = enemy.hp <= 0;
          const pct = Math.max(0, Math.min(100, Math.round((enemy.hp / Math.max(1, enemy.maxHp)) * 100)));
          const selected = targetEnemy?.id === enemy.id && !dead;
          return (
            <button
              key={enemy.id}
              type="button"
              disabled={dead}
              onClick={() => setSelectedEnemyId(enemy.id)}
              className={`rounded-xl border p-2.5 text-left transition ${
                dead
                  ? 'border-white/5 bg-black/25 opacity-45'
                  : selected
                    ? 'border-[#e9c47c] bg-[#d4a359]/12'
                    : 'border-white/10 bg-black/35 hover:border-white/25'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#f2e8d9]">
                  {enemy.name} {dead && '（已倒下）'}
                </span>
                <span className="font-dice inline-flex items-center gap-1 rounded bg-black/50 px-1.5 py-0.5 text-[10px] text-[#e9c47c]">
                  <Shield className="h-3 w-3" /> AC {enemy.ac}
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/60">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#a83232] to-[#e05b57] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="font-dice text-[11px] font-semibold text-[#f5b4b4]">
                  {enemy.hp}/{enemy.maxHp}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Step 2 Damage Roll Callout OR Combat Action Bar */}
      {pendingHit ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e9c47c]/60 bg-[#d4a359]/15 px-3.5 py-2.5">
          <div className="text-xs text-[#f2e8d9]">
            <strong className="text-[#ffe3a3]">
              {pendingHit.isCrit ? '大成功暴击！伤害骰翻倍！' : '攻击命中！'}
            </strong>{' '}
            对 {pendingHit.enemy.name} 投掷「{wpn.name}」伤害骰（{wpn.damageDice}{' '}
            {formatModifier(atkAbilityMod)}）
          </div>
          <button
            type="button"
            onClick={handleRollDamage}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#e9c47c] px-4 py-2 text-xs font-extrabold text-[#13100e] shadow-md transition hover:bg-[#fff0c4]"
          >
            <Dices className="h-4 w-4" />
            投掷伤害骰
          </button>
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={disabled || !targetEnemy}
              onClick={handleWeaponAttack}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#d4a359] px-3.5 py-2 text-xs font-bold text-[#13100e] transition hover:bg-[#e9c47c] disabled:opacity-45"
            >
              <Swords className="h-3.5 w-3.5" />
              武器攻击：{wpn.name} ({formatModifier(attackBonus)} / {wpn.damageDice})
            </button>

            {character.spells.length > 0 && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => setDrawer(drawer === 'spells' ? 'none' : 'spells')}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  drawer === 'spells'
                    ? 'border-[#d4a359] bg-[#d4a359]/20 text-[#f2e8d9]'
                    : 'border-white/15 bg-black/35 text-[#e7dccb] hover:border-[#d4a359]/50'
                }`}
              >
                <Flame className="h-3.5 w-3.5 text-[#d4a359]" />
                施放法术 ({character.spellSlots['1'] ? `${character.spellSlots['1'].max - character.spellSlots['1'].used}/${character.spellSlots['1'].max} 环位` : '戏法'})
              </button>
            )}

            {character.classFeatures.some((f) => f.maxUses > 0) && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => setDrawer(drawer === 'features' ? 'none' : 'features')}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  drawer === 'features'
                    ? 'border-[#d4a359] bg-[#d4a359]/20 text-[#f2e8d9]'
                    : 'border-white/15 bg-black/35 text-[#e7dccb] hover:border-[#d4a359]/50'
                }`}
              >
                <Zap className="h-3.5 w-3.5 text-[#e9c47c]" />
                职业技能
              </button>
            )}

            {potionItem && (
              <button
                type="button"
                disabled={disabled}
                onClick={handleDrinkPotion}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#4ca878]/50 bg-[#3f825f]/15 px-3 py-2 text-xs font-semibold text-[#9ee6be] transition hover:bg-[#3f825f]/30 disabled:opacity-45"
              >
                <Heart className="h-3.5 w-3.5" />
                {potionItem.name} ×{potionItem.qty} (2d4+2)
              </button>
            )}
          </div>

          {drawer === 'spells' && (
            <div className="grid grid-cols-1 gap-1.5 rounded-xl border border-white/10 bg-black/45 p-2.5 sm:grid-cols-2">
              {character.spells.map((sp) => {
                const slotPool = sp.level > 0 ? character.spellSlots[String(sp.level)] : null;
                const exhausted = Boolean(slotPool && slotPool.used >= slotPool.max);
                return (
                  <button
                    key={sp.id}
                    type="button"
                    disabled={disabled || exhausted}
                    onClick={() => handleCastSpell(sp)}
                    className="flex items-center justify-between rounded-lg border border-white/10 bg-[#1a1512] px-3 py-2 text-left text-xs transition hover:border-[#d4a359] disabled:opacity-40"
                  >
                    <div>
                      <div className="font-semibold text-[#f2e8d9]">{sp.name}</div>
                      <div className="text-[10px] text-[#9c8c78]">
                        {sp.level === 0 ? '戏法 · 免费' : `${sp.level}环法术位`}
                        {sp.dice ? ` · ${sp.dice}` : ''}
                      </div>
                    </div>
                    <Sparkles className="h-3.5 w-3.5 text-[#d4a359]" />
                  </button>
                );
              })}
            </div>
          )}

          {drawer === 'features' && (
            <div className="grid grid-cols-1 gap-1.5 rounded-xl border border-white/10 bg-black/45 p-2.5 sm:grid-cols-2">
              {character.classFeatures
                .filter((f) => f.maxUses > 0)
                .map((feat) => (
                  <button
                    key={feat.id}
                    type="button"
                    disabled={disabled || feat.usesRemaining <= 0}
                    onClick={() => handleUseFeature(feat)}
                    className="flex items-center justify-between rounded-lg border border-white/10 bg-[#1a1512] px-3 py-2 text-left text-xs transition hover:border-[#d4a359] disabled:opacity-40"
                  >
                    <div>
                      <div className="font-semibold text-[#f2e8d9]">{feat.name}</div>
                      <div className="text-[10px] text-[#9c8c78]">
                        剩余 {feat.usesRemaining}/{feat.maxUses} 次
                        {feat.dice ? ` · ${feat.dice}` : ''}
                      </div>
                    </div>
                    <Zap className="h-3.5 w-3.5 text-[#e9c47c]" />
                  </button>
                ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
