'use client';

import React, { useMemo, useState } from 'react';
import { Dices, Shield, Heart, Sparkles, Compass, ScrollText, ArrowLeft } from 'lucide-react';
import {
  ABILITY_KEYS,
  ABILITY_LABELS,
  BACKGROUNDS,
  buildCharacterSheet,
  CLASSES,
  formatModifier,
  getAbilityModifier,
  RACES,
  roll4d6DropLowest,
  SCENARIOS,
  SKILLS,
  STANDARD_ARRAY,
} from '@/lib/dnd-rules';
import type { AbilityKey, AbilityScores, CharacterSheet, SkillKey } from '@/types/dnd';

interface CharacterCreatorProps {
  submitting: boolean;
  onBack?: () => void;
  onCreateCampaign: (payload: {
    character: CharacterSheet;
    scenarioTitle: string;
    location: string;
    openingPrompt: string;
  }) => Promise<void>;
}

const ALIGNMENTS = [
  '守序善良',
  '中立善良',
  '混乱善良',
  '守序中立',
  '绝对中立',
  '混乱中立',
  '守序邪恶',
  '中立邪恶',
  '混乱邪恶',
];

export function CharacterCreator({
  submitting,
  onBack,
  onCreateCampaign,
}: CharacterCreatorProps) {
  const [name, setName] = useState('艾琳娜·星语');
  const [raceId, setRaceId] = useState(RACES[1].id);
  const [classId, setClassId] = useState(CLASSES[0].id);
  const [backgroundId, setBackgroundId] = useState(BACKGROUNDS[4].id);
  const [alignment, setAlignment] = useState('中立善良');
  const [scenarioId, setScenarioId] = useState(SCENARIOS[0].id);
  const [customScenario, setCustomScenario] = useState('');
  const [notes, setNotes] = useState('');
  const [rollingStats, setRollingStats] = useState(false);

  const [baseAbilities, setBaseAbilities] = useState<AbilityScores>({
    STR: 15,
    DEX: 14,
    CON: 13,
    INT: 12,
    WIS: 10,
    CHA: 8,
  });

  const selectedClass = CLASSES.find((c) => c.id === classId) ?? CLASSES[0];
  const selectedRace = RACES.find((r) => r.id === raceId) ?? RACES[0];
  const selectedBackground = BACKGROUNDS.find((b) => b.id === backgroundId) ?? BACKGROUNDS[0];
  const selectedScenario = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0];

  const [selectedSkills, setSelectedSkills] = useState<SkillKey[]>(
    selectedClass.suggestedSkills.slice(0, 2)
  );

  const previewSheet = useMemo(
    () =>
      buildCharacterSheet({
        name,
        raceId,
        classId,
        backgroundId,
        alignment,
        baseAbilities,
        selectedSkills,
        notes,
      }),
    [name, raceId, classId, backgroundId, alignment, baseAbilities, selectedSkills, notes]
  );

  const handleClassSelect = (nextClassId: string) => {
    setClassId(nextClassId);
    const cls = CLASSES.find((c) => c.id === nextClassId);
    if (cls) {
      setSelectedSkills(cls.suggestedSkills.slice(0, 2));
    }
  };

  const handleRoll4d6 = () => {
    setRollingStats(true);
    setTimeout(() => {
      setBaseAbilities({
        STR: roll4d6DropLowest(),
        DEX: roll4d6DropLowest(),
        CON: roll4d6DropLowest(),
        INT: roll4d6DropLowest(),
        WIS: roll4d6DropLowest(),
        CHA: roll4d6DropLowest(),
      });
      setRollingStats(false);
    }, 320);
  };

  const handleApplyStandardArray = () => {
    setBaseAbilities({
      STR: STANDARD_ARRAY[0],
      DEX: STANDARD_ARRAY[1],
      CON: STANDARD_ARRAY[2],
      INT: STANDARD_ARRAY[3],
      WIS: STANDARD_ARRAY[4],
      CHA: STANDARD_ARRAY[5],
    });
  };

  const adjustAbility = (key: AbilityKey, delta: number) => {
    setBaseAbilities((prev) => ({
      ...prev,
      [key]: Math.min(18, Math.max(6, prev[key] + delta)),
    }));
  };

  const toggleSkill = (skill: SkillKey) => {
    if (selectedBackground.bonusSkills.includes(skill)) return;
    setSelectedSkills((prev) => {
      if (prev.includes(skill)) return prev.filter((s) => s !== skill);
      if (prev.length >= 3) return [...prev.slice(1), skill];
      return [...prev, skill];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isCustom = scenarioId === 'custom' && customScenario.trim().length > 0;
    await onCreateCampaign({
      character: previewSheet,
      scenarioTitle: isCustom ? '自定义奇幻冒险' : selectedScenario.title,
      location: isCustom ? '未知边境 · 启程之地' : selectedScenario.location,
      openingPrompt: isCustom ? customScenario.trim() : selectedScenario.openingPrompt,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-6xl space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-wide text-[#f2e8d9] sm:text-3xl">
            创建你的 D&D 5e 冒险者角色卡
          </h1>
          <p className="mt-1 text-sm text-[#b9aa96]">
            选择种族、职业与六维属性，挑选开局模组后即可投身由你与 AI DM 共创的跑团世界。
          </p>
        </div>
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-[#e7dccb] transition hover:bg-white/10"
          >
            <ArrowLeft className="h-4 w-4" />
            返回冒险大厅
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Form Builder */}
        <div className="space-y-6 lg:col-span-8">
          {/* 1. Identity & Race/Class */}
          <section className="tavern-panel rounded-2xl p-5 sm:p-6">
            <h2 className="font-display mb-4 flex items-center gap-2 text-lg font-semibold text-[#e9c47c]">
              <ScrollText className="h-4 w-4" />
              一、身份、种族与职业
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="char-name" className="mb-1.5 block text-xs font-medium text-[#b9aa96]">
                  角色姓名
                </label>
                <input
                  id="char-name"
                  type="text"
                  required
                  maxLength={40}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="例如：凯尔文·灰鬃"
                  className="w-full rounded-xl border border-white/15 bg-[#13100e] px-3.5 py-2.5 text-sm text-[#f2e8d9] outline-none transition focus:border-[#d4a359]"
                />
              </div>

              <div>
                <label htmlFor="char-alignment" className="mb-1.5 block text-xs font-medium text-[#b9aa96]">
                  阵营倾向
                </label>
                <select
                  id="char-alignment"
                  value={alignment}
                  onChange={(e) => setAlignment(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#13100e] px-3.5 py-2.5 text-sm text-[#f2e8d9] outline-none transition focus:border-[#d4a359]"
                >
                  {ALIGNMENTS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-5">
              <div className="mb-2 text-xs font-medium text-[#b9aa96]">种族（含种族属性加值）</div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {RACES.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRaceId(r.id)}
                    className={`rounded-xl border p-3 text-left transition ${
                      raceId === r.id
                        ? 'border-[#d4a359] bg-[#d4a359]/15 text-[#f2e8d9]'
                        : 'border-white/10 bg-black/25 text-[#b9aa96] hover:border-white/20'
                    }`}
                  >
                    <div className="text-sm font-semibold">{r.name}</div>
                    <div className="mt-0.5 text-[11px] leading-snug text-[#9c8c78]">{r.trait}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5">
              <div className="mb-2 text-xs font-medium text-[#b9aa96]">职业（决定生命骰、护甲与初始装备）</div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {CLASSES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleClassSelect(c.id)}
                    className={`rounded-xl border p-3 text-left transition ${
                      classId === c.id
                        ? 'border-[#d4a359] bg-[#d4a359]/15 text-[#f2e8d9]'
                        : 'border-white/10 bg-black/25 text-[#b9aa96] hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold">{c.name}</span>
                      <span className="font-dice rounded bg-black/35 px-1.5 py-0.5 text-[10px] text-[#d4a359]">
                        d{c.hitDie}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] leading-snug text-[#9c8c78]">{c.summary}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5">
              <div className="mb-2 text-xs font-medium text-[#b9aa96]">出身背景（附带 2 项熟练技能与初始金币）</div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {BACKGROUNDS.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBackgroundId(b.id)}
                    className={`rounded-xl border px-3 py-2.5 text-left transition ${
                      backgroundId === b.id
                        ? 'border-[#d4a359] bg-[#d4a359]/15 text-[#f2e8d9]'
                        : 'border-white/10 bg-black/25 text-[#b9aa96] hover:border-white/20'
                    }`}
                  >
                    <div className="text-sm font-medium">{b.name}</div>
                    <div className="mt-0.5 text-[11px] text-[#9c8c78]">{b.flavor}</div>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* 2. Ability Scores & Skills */}
          <section className="tavern-panel rounded-2xl p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display flex items-center gap-2 text-lg font-semibold text-[#e9c47c]">
                <Dices className="h-4 w-4" />
                二、六维属性与技能熟练
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleApplyStandardArray}
                  className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-[#e7dccb] transition hover:bg-white/10"
                >
                  标准数列 (15-8)
                </button>
                <button
                  id="roll-4d6-btn"
                  type="button"
                  onClick={handleRoll4d6}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a359]/50 bg-[#d4a359]/15 px-3 py-1.5 text-xs font-medium text-[#e9c47c] transition hover:bg-[#d4a359]/25"
                >
                  <Dices className={`h-3.5 w-3.5 ${rollingStats ? 'animate-dice' : ''}`} />
                  4d6 去最低随机掷骰
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
              {ABILITY_KEYS.map((key) => {
                const finalVal = previewSheet.abilities[key];
                const bonus = selectedRace.bonuses[key] ?? 0;
                const mod = getAbilityModifier(finalVal);
                return (
                  <div
                    key={key}
                    className="flex flex-col items-center rounded-xl border border-white/10 bg-[#15110e] p-3"
                  >
                    <span className="text-xs font-medium text-[#b9aa96]">
                      {ABILITY_LABELS[key].zh}
                    </span>
                    <span className="font-dice mt-1 text-2xl font-bold text-[#f2e8d9]">
                      {finalVal}
                    </span>
                    <span className="font-dice mt-0.5 rounded bg-[#d4a359]/15 px-2 py-0.5 text-xs font-semibold text-[#e9c47c]">
                      {formatModifier(mod)}
                    </span>
                    {bonus > 0 && (
                      <span className="mt-1 text-[10px] text-[#7fb596]">种族 +{bonus}</span>
                    )}
                    <div className="mt-2 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => adjustAbility(key, -1)}
                        className="h-6 w-6 rounded bg-white/10 text-xs text-[#e7dccb] hover:bg-white/20"
                        aria-label={`降低${ABILITY_LABELS[key].zh}`}
                      >
                        -
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustAbility(key, 1)}
                        className="h-6 w-6 rounded bg-white/10 text-xs text-[#e7dccb] hover:bg-white/20"
                        aria-label={`提高${ABILITY_LABELS[key].zh}`}
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between text-xs text-[#b9aa96]">
                <span>额外熟练技能（最多自选 3 项，背景已自带 2 项，熟练加值 +2）</span>
                <span className="font-dice text-[#e9c47c]">
                  已选 {previewSheet.proficientSkills.length} 项
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {SKILLS.map((s) => {
                  const fromBg = selectedBackground.bonusSkills.includes(s.key);
                  const active = previewSheet.proficientSkills.includes(s.key);
                  return (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => toggleSkill(s.key)}
                      className={`rounded-lg border px-2.5 py-1 text-xs transition ${
                        active
                          ? 'border-[#d4a359] bg-[#d4a359]/20 text-[#f2e8d9]'
                          : 'border-white/10 bg-black/25 text-[#9c8c78] hover:border-white/25'
                      } ${fromBg ? 'cursor-default opacity-90' : ''}`}
                    >
                      {s.zh}
                      <span className="ml-1 text-[10px] opacity-70">
                        ({ABILITY_LABELS[s.ability].zh})
                      </span>
                      {fromBg && <span className="ml-1 text-[10px] text-[#e9c47c]">·背景</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 3. Starting Scenario */}
          <section className="tavern-panel rounded-2xl p-5 sm:p-6">
            <h2 className="font-display mb-4 flex items-center gap-2 text-lg font-semibold text-[#e9c47c]">
              <Compass className="h-4 w-4" />
              三、选择冒险开局模组
            </h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setScenarioId(sc.id)}
                  className={`rounded-xl border p-3.5 text-left transition ${
                    scenarioId === sc.id
                      ? 'border-[#d4a359] bg-[#d4a359]/15 text-[#f2e8d9]'
                      : 'border-white/10 bg-black/25 text-[#b9aa96] hover:border-white/20'
                  }`}
                >
                  <div className="text-sm font-semibold">{sc.title}</div>
                  <div className="mt-1 text-[11px] text-[#d4a359]">{sc.location}</div>
                  <div className="mt-1.5 text-xs leading-relaxed text-[#9c8c78]">{sc.tagline}</div>
                </button>
              ))}
            </div>

            <div className="mt-3">
              <button
                type="button"
                onClick={() => setScenarioId('custom')}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
                  scenarioId === 'custom'
                    ? 'border-[#d4a359] bg-[#d4a359]/15 text-[#f2e8d9]'
                    : 'border-white/10 bg-black/25 text-[#b9aa96] hover:border-white/20'
                }`}
              >
                或自定义你的开局世界观与剧情起点
              </button>
              {scenarioId === 'custom' && (
                <textarea
                  rows={3}
                  maxLength={400}
                  value={customScenario}
                  onChange={(e) => setCustomScenario(e.target.value)}
                  placeholder="描述你的开局地点、世界观和角色当前处境..."
                  className="mt-2.5 w-full rounded-xl border border-white/15 bg-[#13100e] px-3.5 py-2.5 text-sm text-[#f2e8d9] outline-none focus:border-[#d4a359]"
                />
              )}
            </div>

            <div className="mt-4">
              <label htmlFor="char-notes" className="mb-1.5 block text-xs font-medium text-[#b9aa96]">
                角色背景故事 / 性格特点（可选）
              </label>
              <input
                id="char-notes"
                type="text"
                maxLength={160}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="例如：正在寻找失踪导师的年轻旅人，对古老星图有着异乎寻常的直觉"
                className="w-full rounded-xl border border-white/15 bg-[#13100e] px-3.5 py-2.5 text-sm text-[#f2e8d9] outline-none focus:border-[#d4a359]"
              />
            </div>
          </section>
        </div>

        {/* Right: Sticky Character Sheet Preview */}
        <aside className="lg:col-span-4">
          <div className="brass-panel sticky top-6 rounded-2xl p-5">
            <div className="border-b border-white/10 pb-4">
              <div className="text-xs uppercase tracking-widest text-[#d4a359]">
                D&D 5e 角色卡预览
              </div>
              <h3 className="font-display mt-1 text-2xl font-bold text-[#f2e8d9]">
                {previewSheet.name}
              </h3>
              <p className="mt-1 text-sm text-[#b9aa96]">
                Lv.{previewSheet.level} {previewSheet.race} · {previewSheet.className}（
                {previewSheet.background}）
              </p>
              <p className="mt-0.5 text-xs text-[#847563]">{previewSheet.alignment}</p>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl border border-white/10 bg-black/30 p-2.5">
                <Heart className="mx-auto h-4 w-4 text-[#c85a5a]" />
                <div className="font-dice mt-1 text-lg font-bold text-[#f2e8d9]">
                  {previewSheet.maxHp}
                </div>
                <div className="text-[11px] text-[#9c8c78]">生命值 HP</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/30 p-2.5">
                <Shield className="mx-auto h-4 w-4 text-[#d4a359]" />
                <div className="font-dice mt-1 text-lg font-bold text-[#f2e8d9]">
                  {previewSheet.ac}
                </div>
                <div className="text-[11px] text-[#9c8c78]">护甲 AC</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/30 p-2.5">
                <Compass className="mx-auto h-4 w-4 text-[#7fb596]" />
                <div className="font-dice mt-1 text-lg font-bold text-[#f2e8d9]">
                  {previewSheet.speed}尺
                </div>
                <div className="text-[11px] text-[#9c8c78]">移动速度</div>
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-2 text-xs font-medium text-[#b9aa96]">初始行囊与金币</div>
              <div className="flex flex-wrap gap-1.5">
                <span className="font-dice rounded-md border border-[#d4a359]/40 bg-[#d4a359]/15 px-2 py-0.5 text-xs text-[#e9c47c]">
                  {previewSheet.gold} GP
                </span>
                {previewSheet.inventory.map((item) => (
                  <span
                    key={item}
                    className="rounded-md border border-white/10 bg-black/30 px-2 py-0.5 text-xs text-[#d6c9b7]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <button
              id="start-campaign-btn"
              type="submit"
              disabled={submitting}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#d4a359] px-5 py-3 text-sm font-bold text-[#13100e] shadow-lg transition hover:bg-[#e9c47c] disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {submitting ? '正在开启冒险...' : '保存角色卡并开启跑团'}
            </button>
            <p className="mt-2.5 text-center text-[11px] text-[#847563]">
              角色卡与后续剧情将自动同步到你的账号，随时可在手机或电脑继续游玩。
            </p>
          </div>
        </aside>
      </div>
    </form>
  );
}
