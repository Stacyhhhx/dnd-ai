'use client';

import React, { useEffect, useState } from 'react';
import { Sparkles, Check } from 'lucide-react';
import { formatModifier } from '@/lib/dnd-rules';
import type { DiceRollRecord } from '@/types/dnd';

interface DiceRollerModalProps {
  roll: DiceRollRecord | null;
  onConfirm: (roll: DiceRollRecord) => void;
}

export function DiceRollerModal({ roll, onConfirm }: DiceRollerModalProps) {
  const [rolling, setRolling] = useState(true);
  const [displayNum, setDisplayNum] = useState<number>(20);

  useEffect(() => {
    if (!roll) return;
    setRolling(true);
    let ticks = 0;
    const sides = roll.dieType || 20;
    const timer = setInterval(() => {
      ticks += 1;
      setDisplayNum(Math.floor(Math.random() * sides) + 1);
      if (ticks >= 12) {
        clearInterval(timer);
        setDisplayNum(roll.chosenRoll);
        setRolling(false);
      }
    }, 55);

    return () => clearInterval(timer);
  }, [roll]);

  if (!roll) return null;

  const isCritSuccess = !rolling && roll.outcome === 'crit_success';
  const isCritFail = !rolling && roll.outcome === 'crit_failure';
  const isSuccess = !rolling && (roll.outcome === 'success' || roll.outcome === 'heal');
  const isDamage = !rolling && roll.outcome === 'damage';

  const badgeText =
    roll.outcome === 'crit_success'
      ? '大成功 · NATURAL 20'
      : roll.outcome === 'crit_failure'
        ? '大失败 · NATURAL 1'
        : roll.outcome === 'success'
          ? `检定成功 (目标 ${roll.dc})`
          : roll.outcome === 'failure'
            ? `检定失败 (目标 ${roll.dc})`
            : roll.outcome === 'damage'
              ? '伤害骰结算'
              : roll.outcome === 'heal'
                ? '治疗恢复结算'
                : '自由掷骰结果';

  const ringColor = isCritSuccess
    ? 'border-[#e9c47c] shadow-[0_0_45px_rgba(233,196,124,0.45)]'
    : isCritFail
      ? 'border-[#c84b4b] shadow-[0_0_45px_rgba(184,59,59,0.45)]'
      : isSuccess
        ? 'border-[#4ca878] shadow-[0_0_32px_rgba(76,168,120,0.3)]'
        : isDamage
          ? 'border-[#d4823a] shadow-[0_0_35px_rgba(212,130,58,0.35)]'
          : 'border-[#d4a359]/60';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="命运骰子判定"
    >
      <div className={`brass-panel w-full max-w-md rounded-3xl border-2 p-6 text-center transition-all duration-300 ${ringColor}`}>
        <div className="text-xs font-semibold uppercase tracking-widest text-[#d4a359]">
          {roll.mode === 'advantage'
            ? '优势双骰 · 取高值'
            : roll.mode === 'disadvantage'
              ? '劣势双骰 · 取低值'
              : '命运检定'}
        </div>
        <h3 className="font-display mt-1 text-xl font-bold text-[#f2e8d9]">{roll.label}</h3>

        {/* Polyhedral SVG Die Stage */}
        <div className="my-6 flex flex-col items-center justify-center">
          <div className={`relative flex h-32 w-32 items-center justify-center ${rolling ? 'animate-dice' : ''}`}>
            <svg viewBox="0 0 120 120" className="h-full w-full drop-shadow-[0_8px_20px_rgba(0,0,0,0.7)]">
              <defs>
                <linearGradient id="dieGold" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={isCritFail ? '#5b1e1e' : '#3a2d22'} />
                  <stop offset="100%" stopColor={isCritSuccess ? '#5a4320' : '#1b1511'} />
                </linearGradient>
              </defs>
              <polygon
                points="60,6 110,33 110,87 60,114 10,87 10,33"
                fill="url(#dieGold)"
                stroke={isCritFail ? '#d9534f' : '#d4a359'}
                strokeWidth="3"
              />
              <polygon
                points="60,18 98,40 98,80 60,102 22,80 22,40"
                fill="none"
                stroke={isCritFail ? 'rgba(217,83,79,0.4)' : 'rgba(233,196,124,0.35)'}
                strokeWidth="1.5"
              />
              <line x1="60" y1="6" x2="60" y2="18" stroke="rgba(233,196,124,0.3)" strokeWidth="1.2" />
              <line x1="110" y1="33" x2="98" y2="40" stroke="rgba(233,196,124,0.3)" strokeWidth="1.2" />
              <line x1="10" y1="33" x2="22" y2="40" stroke="rgba(233,196,124,0.3)" strokeWidth="1.2" />
              <line x1="60" y1="114" x2="60" y2="102" stroke="rgba(233,196,124,0.3)" strokeWidth="1.2" />
            </svg>
            <div className="font-dice absolute inset-0 flex flex-col items-center justify-center">
              <span
                className={`text-4xl font-extrabold ${
                  isCritSuccess
                    ? 'text-[#ffe19c]'
                    : isCritFail
                      ? 'text-[#ff8585]'
                      : 'text-[#f2e8d9]'
                }`}
              >
                {rolling ? displayNum : roll.total}
              </span>
              <span className="text-[10px] uppercase tracking-wider text-[#b9aa96]">
                {rolling ? `d${roll.dieType}` : roll.expression || `总计`}
              </span>
            </div>
          </div>

          {/* Outcome Badge */}
          <div className="mt-4 min-h-[28px]">
            {rolling ? (
              <span className="text-xs text-[#b9aa96]">骰子正在羊皮纸桌面上翻滚...</span>
            ) : (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold ${
                  isCritSuccess
                    ? 'bg-[#e9c47c] text-[#13100e]'
                    : isCritFail
                      ? 'bg-[#b83b3b] text-[#f2e8d9]'
                      : isSuccess
                        ? 'bg-[#3f825f]/30 text-[#9ee6be]'
                        : isDamage
                          ? 'bg-[#d4823a]/30 text-[#ffd2a1]'
                          : roll.outcome === 'failure'
                            ? 'bg-[#b83b3b]/25 text-[#f5b4b4]'
                            : 'bg-white/10 text-[#f2e8d9]'
                }`}
              >
                {isCritSuccess && <Sparkles className="h-3.5 w-3.5" />}
                {badgeText}
              </span>
            )}
          </div>
        </div>

        {/* Detailed Math Breakdown */}
        {!rolling && (
          <div className="mb-5 rounded-xl border border-white/10 bg-black/35 px-4 py-3 text-xs">
            <div className="font-dice flex flex-wrap items-center justify-center gap-2 text-[#d6c9b7]">
              <span className="rounded bg-white/10 px-2 py-0.5">
                {roll.breakdown?.baseDie || `d${roll.dieType}`}: [{roll.rolls.join(' / ')}]
                {roll.rolls.length > 1 && ` → ${roll.chosenRoll}`}
              </span>
              {typeof roll.breakdown?.abilityMod === 'number' && roll.breakdown.abilityMod !== 0 && (
                <span className="rounded bg-[#d4a359]/15 px-2 py-0.5 text-[#e9c47c]">
                  {roll.breakdown.abilityLabel || '属性'} {formatModifier(roll.breakdown.abilityMod)}
                </span>
              )}
              {typeof roll.breakdown?.profBonus === 'number' && roll.breakdown.profBonus > 0 && (
                <span className="rounded bg-[#3f825f]/20 px-2 py-0.5 text-[#9ee6be]">
                  熟练 +{roll.breakdown.profBonus}
                </span>
              )}
              {typeof roll.breakdown?.abilityMod !== 'number' && roll.modifier !== 0 && (
                <span className="rounded bg-[#d4a359]/15 px-2 py-0.5 text-[#e9c47c]">
                  修正 {formatModifier(roll.modifier)}
                </span>
              )}
              <span className="font-bold text-[#f2e8d9]">= {roll.total}</span>
            </div>
          </div>
        )}

        <button
          id="confirm-dice-roll-btn"
          type="button"
          disabled={rolling}
          onClick={() => onConfirm(roll)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#d4a359] px-5 py-3 text-sm font-bold text-[#13100e] transition hover:bg-[#e9c47c] disabled:opacity-45"
        >
          <Check className="h-4 w-4" />
          {rolling ? '判定中...' : '确认结果并继续剧情'}
        </button>
      </div>
    </div>
  );
}
