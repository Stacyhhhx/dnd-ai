'use client';

import React, { useMemo, useState } from 'react';
import {
  Dices,
  Shield,
  Heart,
  Sparkles,
  Compass,
  ScrollText,
  ArrowLeft,
  ArrowRight,
  Swords,
  BookOpen,
  User,
  Wand2,
  Check,
} from 'lucide-react';
import {
  ABILITY_KEYS,
  ABILITY_LABELS,
  BACKGROUNDS,
  buildCharacterSheet,
  CLASS_PORTRAIT_MAP,
  CLASSES,
  formatModifier,
  getAbilityModifier,
  getPointBuySpent,
  POINT_BUY_BUDGET,
  RACES,
  roll4d6DropLowest,
  SCENE_ART_MAP,
  SCENARIOS,
  SKILLS,
  STANDARD_ARRAY,
} from '@/lib/dnd-rules';
import type {
  AbilityKey,
  AbilityScores,
  CharacterSheet,
  ScenarioBlueprint,
  SkillKey,
  UserSettings,
} from '@/types/dnd';

interface CharacterCreatorProps {
  submitting: boolean;
  settings: Omit<UserSettings, 'ownerId' | 'updatedAt'>;
  onBack?: () => void;
  onCreateCampaign: (payload: {
    character: CharacterSheet;
    scenario: ScenarioBlueprint;
    customOpening?: string;
    customTitle?: string;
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

const STEPS = [
  { id: 1, title: '种族与亚种', icon: User },
  { id: 2, title: '职业与特性', icon: Swords },
  { id: 3, title: '六维与技能', icon: Dices },
  { id: 4, title: '法术与装备', icon: BookOpen },
  { id: 5, title: '人物志与启程', icon: Compass },
];

type StatMethod = 'standard' | 'pointbuy' | 'roll4d6';

export function CharacterCreator({
  submitting,
  settings,
  onBack,
  onCreateCampaign,
}: CharacterCreatorProps) {
  const [step, setStep] = useState(1);

  // Step 1: Identity, Race & Subrace
  const [name, setName] = useState('艾琳娜·星语');
  const [alignment, setAlignment] = useState('中立善良');
  const [raceId, setRaceId] = useState(RACES[1].id);
  const [subraceId, setSubraceId] = useState(RACES[1].subraces[0].id);

  // Step 2: Class
  const [classId, setClassId] = useState(CLASSES[1].id);

  // Step 3: Abilities & Skills & Background
  const [backgroundId, setBackgroundId] = useState(BACKGROUNDS[4].id);
  const [statMethod, setStatMethod] = useState<StatMethod>('pointbuy');
  const [rollingStats, setRollingStats] = useState(false);
  const [baseAbilities, setBaseAbilities] = useState<AbilityScores>({
    STR: 8,
    DEX: 14,
    CON: 13,
    INT: 15,
    WIS: 12,
    CHA: 10,
  });

  const selectedRace = RACES.find((r) => r.id === raceId) ?? RACES[0];
  const selectedSubrace =
    selectedRace.subraces.find((s) => s.id === subraceId) ?? selectedRace.subraces[0];
  const selectedClass = CLASSES.find((c) => c.id === classId) ?? CLASSES[0];
  const selectedBackground = BACKGROUNDS.find((b) => b.id === backgroundId) ?? BACKGROUNDS[0];

  const [selectedSkills, setSelectedSkills] = useState<SkillKey[]>(
    selectedClass.suggestedSkills.slice(0, selectedClass.skillChoicesCount)
  );

  // Step 4: Spells & Loadout
  const [selectedCantripIds, setSelectedCantripIds] = useState<string[]>(
    selectedClass.availableCantrips.slice(0, 2).map((s) => s.id)
  );
  const [selectedSpellIds, setSelectedSpellIds] = useState<string[]>(
    selectedClass.availableLevel1Spells.slice(0, 2).map((s) => s.id)
  );
  const [loadoutId, setLoadoutId] = useState<string>(selectedClass.loadouts[0].id);

  // Step 5: Bio, Portrait & Scenario
  const [portraitUrl, setPortraitUrl] = useState<string>(
    CLASS_PORTRAIT_MAP[selectedClass.id] || '/art/portrait_wizard.jpg'
  );
  const [generatingPortrait, setGeneratingPortrait] = useState(false);
  const [portraitError, setPortraitError] = useState<string | null>(null);
  const [personality, setPersonality] = useState(selectedBackground.defaultPersonality);
  const [ideal, setIdeal] = useState(selectedBackground.defaultIdeal);
  const [bond, setBond] = useState(selectedBackground.defaultBond);
  const [flaw, setFlaw] = useState(selectedBackground.defaultFlaw);
  const [notes, setNotes] = useState('');
  const [scenarioId, setScenarioId] = useState(SCENARIOS[0].id);
  const [customScenario, setCustomScenario] = useState('');

  const pointsSpent = getPointBuySpent(baseAbilities);
  const pointsLeft = POINT_BUY_BUDGET - pointsSpent;

  const previewSheet = useMemo(
    () =>
      buildCharacterSheet({
        name,
        raceId,
        subraceId,
        classId,
        backgroundId,
        alignment,
        baseAbilities,
        selectedSkills,
        selectedCantripIds,
        selectedSpellIds,
        loadoutId,
        portraitUrl,
        personality,
        ideal,
        bond,
        flaw,
        notes,
      }),
    [
      name,
      raceId,
      subraceId,
      classId,
      backgroundId,
      alignment,
      baseAbilities,
      selectedSkills,
      selectedCantripIds,
      selectedSpellIds,
      loadoutId,
      portraitUrl,
      personality,
      ideal,
      bond,
      flaw,
      notes,
    ]
  );

  const handleRaceSelect = (nextRaceId: string) => {
    setRaceId(nextRaceId);
    const r = RACES.find((x) => x.id === nextRaceId) ?? RACES[0];
    setSubraceId(r.subraces[0].id);
  };

  const handleClassSelect = (nextClassId: string) => {
    setClassId(nextClassId);
    const cls = CLASSES.find((c) => c.id === nextClassId) ?? CLASSES[0];
    setSelectedSkills(cls.suggestedSkills.slice(0, cls.skillChoicesCount));
    setSelectedCantripIds(cls.availableCantrips.slice(0, 2).map((s) => s.id));
    setSelectedSpellIds(cls.availableLevel1Spells.slice(0, 2).map((s) => s.id));
    setLoadoutId(cls.loadouts[0].id);
    if (portraitUrl.startsWith('/art/')) {
      setPortraitUrl(CLASS_PORTRAIT_MAP[cls.id] || '/art/portrait_fighter.jpg');
    }
  };

  const handleBackgroundSelect = (nextBgId: string) => {
    setBackgroundId(nextBgId);
    const bg = BACKGROUNDS.find((b) => b.id === nextBgId) ?? BACKGROUNDS[0];
    setPersonality(bg.defaultPersonality);
    setIdeal(bg.defaultIdeal);
    setBond(bg.defaultBond);
    setFlaw(bg.defaultFlaw);
  };

  const handleApplyMethod = (method: StatMethod) => {
    setStatMethod(method);
    if (method === 'standard') {
      setBaseAbilities({
        STR: STANDARD_ARRAY[0],
        DEX: STANDARD_ARRAY[1],
        CON: STANDARD_ARRAY[2],
        INT: STANDARD_ARRAY[3],
        WIS: STANDARD_ARRAY[4],
        CHA: STANDARD_ARRAY[5],
      });
    } else if (method === 'pointbuy') {
      setBaseAbilities({ STR: 10, DEX: 12, CON: 12, INT: 12, WIS: 12, CHA: 10 });
    } else {
      handleRoll4d6();
    }
  };

  const handleRoll4d6 = () => {
    setStatMethod('roll4d6');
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
    }, 340);
  };

  const adjustAbility = (key: AbilityKey, delta: number) => {
    setBaseAbilities((prev) => {
      const minVal = statMethod === 'pointbuy' ? 8 : 6;
      const maxVal = statMethod === 'pointbuy' ? 15 : 18;
      const nextVal = Math.min(maxVal, Math.max(minVal, prev[key] + delta));
      const candidate = { ...prev, [key]: nextVal };
      if (statMethod === 'pointbuy' && getPointBuySpent(candidate) > POINT_BUY_BUDGET) {
        return prev;
      }
      return candidate;
    });
  };

  const toggleSkill = (skill: SkillKey) => {
    if (selectedBackground.bonusSkills.includes(skill)) return;
    setSelectedSkills((prev) => {
      if (prev.includes(skill)) return prev.filter((s) => s !== skill);
      if (prev.length >= selectedClass.skillChoicesCount) {
        return [...prev.slice(1), skill];
      }
      return [...prev, skill];
    });
  };

  const toggleSpell = (id: string, isCantrip: boolean) => {
    const setter = isCantrip ? setSelectedCantripIds : setSelectedSpellIds;
    const limit = isCantrip ? 2 : 2;
    setter((prev) => {
      if (prev.includes(id)) return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
      if (prev.length >= limit) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const handleGenerateCustomPortrait = async () => {
    setPortraitError(null);
    const effectiveKey = settings.imageApiKey?.trim() || settings.apiKey?.trim();
    if (settings.imageProvider === 'preset' || !effectiveKey) {
      setPortraitError('请先在右上角「设置」中开启 OpenAI 或 Gemini 动态生图引擎。');
      return;
    }
    setGeneratingPortrait(true);
    try {
      const res = await fetch('/api/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          aspectRatio: '3:4',
          imageProvider: settings.imageProvider,
          apiKey: effectiveKey,
          model: settings.imageModel,
          prompt: `Painterly dark fantasy RPG portrait of a female ${selectedRace.name} ${selectedSubrace.name} ${selectedClass.name} named ${name}, wearing ${previewSheet.inventory[1]?.name || 'adventurer gear'}, holding ${previewSheet.equippedWeapon.name}. ${personality}`,
        }),
      });
      const data = (await res.json()) as { imageUrl?: string; error?: string };
      if (!res.ok || !data.imageUrl) {
        throw new Error(data.error || '生成角色立绘失败');
      }
      setPortraitUrl(data.imageUrl);
    } catch (err) {
      setPortraitError(err instanceof Error ? err.message : '生图失败');
    } finally {
      setGeneratingPortrait(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const matched = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0];
    const isCustom = scenarioId === 'custom' && customScenario.trim().length > 0;
    await onCreateCampaign({
      character: previewSheet,
      scenario: matched,
      customTitle: isCustom ? '自定义奇幻世界' : undefined,
      customOpening: isCustom ? customScenario.trim() : undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-7xl space-y-6 pb-12">
      {/* Header & Stepper */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-wide text-[#f2e8d9] sm:text-3xl">
            D&D 5e 冒险者分步建卡工坊
          </h1>
          <p className="mt-1 text-sm text-[#b9aa96]">
            遵循第五版核心规则完成 5 步建卡，打造专属立绘、法术书、初始装备与人物羁绊。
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

      {/* 5-Step Progress Bar */}
      <nav aria-label="建卡步骤" className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {STEPS.map((st) => {
          const Icon = st.icon;
          const active = step === st.id;
          const done = step > st.id;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => setStep(st.id)}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left transition ${
                active
                  ? 'border-[#d4a359] bg-[#d4a359]/18 text-[#f2e8d9]'
                  : done
                    ? 'border-[#3f825f]/45 bg-[#3f825f]/12 text-[#b8ebd0]'
                    : 'border-white/10 bg-black/25 text-[#9c8c78] hover:border-white/20'
              }`}
            >
              <div
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  active
                    ? 'bg-[#d4a359] text-[#13100e]'
                    : done
                      ? 'bg-[#3f825f] text-white'
                      : 'bg-white/10 text-[#b9aa96]'
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : st.id}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1 truncate text-xs font-semibold">
                  <Icon className="h-3.5 w-3.5 shrink-0 opacity-80" />
                  <span className="truncate">{st.title}</span>
                </div>
              </div>
            </button>
          );
        })}
      </nav>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Active Wizard Step */}
        <div className="space-y-5 lg:col-span-8">
          {/* STEP 1: Identity, Race & Subrace */}
          {step === 1 && (
            <section className="tavern-panel space-y-5 rounded-2xl p-5 sm:p-6">
              <h2 className="font-display flex items-center gap-2 text-lg font-semibold text-[#e9c47c]">
                <ScrollText className="h-4 w-4" />
                第一步：姓名、阵营、种族与亚种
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
                    placeholder="例如：艾琳娜·星语"
                    className="w-full rounded-xl border border-white/15 bg-[#13100e] px-3.5 py-2.5 text-sm text-[#f2e8d9] outline-none focus:border-[#d4a359]"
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
                    className="w-full rounded-xl border border-white/15 bg-[#13100e] px-3.5 py-2.5 text-sm text-[#f2e8d9] outline-none focus:border-[#d4a359]"
                  >
                    {ALIGNMENTS.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="mb-2 text-xs font-medium text-[#b9aa96]">选择种族</div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {RACES.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => handleRaceSelect(r.id)}
                      className={`rounded-xl border p-3 text-left transition ${
                        raceId === r.id
                          ? 'border-[#d4a359] bg-[#d4a359]/15 text-[#f2e8d9]'
                          : 'border-white/10 bg-black/25 text-[#b9aa96] hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">{r.name}</span>
                        <span className="font-dice text-[10px] text-[#d4a359]">{r.speed}尺</span>
                      </div>
                      <div className="mt-1 text-[11px] leading-snug text-[#9c8c78]">{r.trait}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 text-xs font-medium text-[#b9aa96]">
                  选择 {selectedRace.name} 亚种 / 血脉
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {selectedRace.subraces.map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setSubraceId(sub.id)}
                      className={`rounded-xl border p-3.5 text-left transition ${
                        subraceId === sub.id
                          ? 'border-[#d4a359] bg-[#d4a359]/15 text-[#f2e8d9]'
                          : 'border-white/10 bg-black/25 text-[#b9aa96] hover:border-white/20'
                      }`}
                    >
                      <div className="text-sm font-semibold">{sub.name}</div>
                      <div className="mt-1 text-xs text-[#9c8c78]">{sub.trait}</div>
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* STEP 2: Class & Features */}
          {step === 2 && (
            <section className="tavern-panel space-y-5 rounded-2xl p-5 sm:p-6">
              <h2 className="font-display flex items-center gap-2 text-lg font-semibold text-[#e9c47c]">
                <Swords className="h-4 w-4" />
                第二步：选择职业与 1 级职业特性
              </h2>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                {CLASSES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleClassSelect(c.id)}
                    className={`group overflow-hidden rounded-xl border text-left transition ${
                      classId === c.id
                        ? 'border-[#d4a359] bg-[#d4a359]/15 text-[#f2e8d9]'
                        : 'border-white/10 bg-black/30 text-[#b9aa96] hover:border-white/25'
                    }`}
                  >
                    <div className="relative h-28 w-full overflow-hidden">
                      <img
                        src={CLASS_PORTRAIT_MAP[c.id]}
                        alt={c.name}
                        className="h-full w-full object-cover object-top transition duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#16120f] via-[#16120f]/30 to-transparent" />
                      <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between">
                        <span className="font-display text-base font-bold text-[#f2e8d9]">
                          {c.name}
                        </span>
                        <span className="font-dice rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-[#e9c47c]">
                          生命骰 d{c.hitDie}
                        </span>
                      </div>
                    </div>
                    <div className="p-3">
                      <p className="text-[11px] leading-relaxed text-[#b9aa96]">{c.summary}</p>
                      <div className="mt-2 flex flex-wrap gap-1 text-[10px]">
                        <span className="rounded bg-white/10 px-1.5 py-0.5 text-[#e9c47c]">
                          主属性：{ABILITY_LABELS[c.primaryAbility].zh}
                        </span>
                        {c.spellcastingAbility && (
                          <span className="rounded bg-[#3f825f]/25 px-1.5 py-0.5 text-[#9ee6be]">
                            施法职业
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              <div className="rounded-xl border border-[#d4a359]/30 bg-black/30 p-4">
                <div className="text-xs font-semibold text-[#e9c47c]">
                  {selectedClass.name} · 1 级核心职业特性与豁免熟练
                </div>
                <div className="mt-2 flex flex-wrap gap-2 text-xs text-[#b9aa96]">
                  <span>
                    豁免熟练：
                    {selectedClass.savingThrows.map((k) => ABILITY_LABELS[k].zh).join(' / ')}
                  </span>
                  <span>·</span>
                  <span>职业自选技能：{selectedClass.skillChoicesCount} 项</span>
                </div>
                <div className="mt-3 space-y-2">
                  {selectedClass.features.map((f) => (
                    <div
                      key={f.id}
                      className="rounded-lg border border-white/10 bg-[#181310] px-3 py-2"
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-[#f2e8d9]">
                        <span>{f.name}</span>
                        <span className="text-[10px] text-[#d4a359]">
                          {f.maxUses > 0 ? `${f.maxUses} 次/${f.recharge === 'short' ? '短休' : '长休'}` : '被动'}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#9c8c78]">{f.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* STEP 3: Abilities (Standard / 27-Point Buy / 4d6) & Skills */}
          {step === 3 && (
            <section className="tavern-panel space-y-5 rounded-2xl p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display flex items-center gap-2 text-lg font-semibold text-[#e9c47c]">
                  <Dices className="h-4 w-4" />
                  第三步：六维属性分配、出身背景与技能熟练
                </h2>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleApplyMethod('pointbuy')}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs transition ${
                      statMethod === 'pointbuy'
                        ? 'border-[#d4a359] bg-[#d4a359]/20 text-[#e9c47c]'
                        : 'border-white/15 bg-white/5 text-[#b9aa96]'
                    }`}
                  >
                    27 点购点制
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyMethod('standard')}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs transition ${
                      statMethod === 'standard'
                        ? 'border-[#d4a359] bg-[#d4a359]/20 text-[#e9c47c]'
                        : 'border-white/15 bg-white/5 text-[#b9aa96]'
                    }`}
                  >
                    标准数列
                  </button>
                  <button
                    id="roll-4d6-btn"
                    type="button"
                    onClick={handleRoll4d6}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs transition ${
                      statMethod === 'roll4d6'
                        ? 'border-[#d4a359] bg-[#d4a359]/20 text-[#e9c47c]'
                        : 'border-white/15 bg-white/5 text-[#b9aa96]'
                    }`}
                  >
                    <Dices className={`h-3.5 w-3.5 ${rollingStats ? 'animate-dice' : ''}`} />
                    4d6 去最低
                  </button>
                </div>
              </div>

              {statMethod === 'pointbuy' && (
                <div className="flex items-center justify-between rounded-xl border border-[#d4a359]/30 bg-[#d4a359]/10 px-4 py-2 text-xs">
                  <span className="text-[#e7dccb]">
                    D&D 5e 购点规则：基础属性范围 8~15（14 需 7 点，15 需 9 点），最终再叠加种族加值
                  </span>
                  <span className="font-dice font-bold text-[#e9c47c]">
                    剩余点数：{pointsLeft} / {POINT_BUY_BUDGET}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
                {ABILITY_KEYS.map((key) => {
                  const finalVal = previewSheet.abilities[key];
                  const raceBonus =
                    (selectedRace.bonuses[key] ?? 0) + (selectedSubrace.bonuses[key] ?? 0);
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
                      <span className="mt-1 text-[10px] text-[#7fb596]">
                        {raceBonus > 0 ? `基础${baseAbilities[key]} + 种族${raceBonus}` : `基础 ${baseAbilities[key]}`}
                      </span>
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

              <div>
                <div className="mb-2 text-xs font-medium text-[#b9aa96]">
                  出身背景（自动附带 2 项熟练技能、金币与人物性格模板）
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {BACKGROUNDS.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => handleBackgroundSelect(b.id)}
                      className={`rounded-xl border px-3 py-2.5 text-left transition ${
                        backgroundId === b.id
                          ? 'border-[#d4a359] bg-[#d4a359]/15 text-[#f2e8d9]'
                          : 'border-white/10 bg-black/25 text-[#b9aa96] hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center justify-between text-sm font-medium">
                        <span>{b.name}</span>
                        <span className="font-dice text-[10px] text-[#e9c47c]">{b.gold} GP</span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#9c8c78]">{b.flavor}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between text-xs text-[#b9aa96]">
                  <span>
                    职业技能熟练（可自选 {selectedClass.skillChoicesCount} 项，背景已赠送 2 项，熟练加值 +2）
                  </span>
                  <span className="font-dice text-[#e9c47c]">
                    共熟练 {previewSheet.proficientSkills.length} 项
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
          )}

          {/* STEP 4: Spells & Equipment Loadout */}
          {step === 4 && (
            <section className="tavern-panel space-y-5 rounded-2xl p-5 sm:p-6">
              <h2 className="font-display flex items-center gap-2 text-lg font-semibold text-[#e9c47c]">
                <BookOpen className="h-4 w-4" />
                第四步：法术书配置与初始装备套装
              </h2>

              <div>
                <div className="mb-2 text-xs font-medium text-[#b9aa96]">
                  选择武器与护甲套装（决定战斗伤害骰与护甲等级 AC）
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {selectedClass.loadouts.map((ld) => (
                    <button
                      key={ld.id}
                      type="button"
                      onClick={() => setLoadoutId(ld.id)}
                      className={`rounded-xl border p-3.5 text-left transition ${
                        loadoutId === ld.id
                          ? 'border-[#d4a359] bg-[#d4a359]/15 text-[#f2e8d9]'
                          : 'border-white/10 bg-black/25 text-[#b9aa96] hover:border-white/25'
                      }`}
                    >
                      <div className="text-sm font-semibold">{ld.label}</div>
                      <div className="font-dice mt-1.5 flex flex-wrap gap-2 text-[11px] text-[#e9c47c]">
                        <span>主武器：{ld.weapon.name} ({ld.weapon.damageDice} {ld.weapon.damageType})</span>
                        <span>基础护甲：{ld.armorAc}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {selectedClass.availableCantrips.length > 0 ? (
                <>
                  <div>
                    <div className="mb-2 flex items-center justify-between text-xs text-[#b9aa96]">
                      <span>选择戏法（Cantrips，无限施放，选 2 项）</span>
                      <span className="font-dice text-[#e9c47c]">
                        已选 {selectedCantripIds.length} / 2
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      {selectedClass.availableCantrips.map((sp) => {
                        const active = selectedCantripIds.includes(sp.id);
                        return (
                          <button
                            key={sp.id}
                            type="button"
                            onClick={() => toggleSpell(sp.id, true)}
                            className={`rounded-xl border p-3 text-left transition ${
                              active
                                ? 'border-[#d4a359] bg-[#d4a359]/15 text-[#f2e8d9]'
                                : 'border-white/10 bg-black/25 text-[#b9aa96] hover:border-white/20'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold">{sp.name}</span>
                              {sp.dice && (
                                <span className="font-dice text-[10px] text-[#e9c47c]">{sp.dice}</span>
                              )}
                            </div>
                            <p className="mt-1 text-[11px] leading-snug text-[#9c8c78]">
                              {sp.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between text-xs text-[#b9aa96]">
                      <span>
                        选择 1 环法术（初始拥有 {selectedClass.startingSpellSlots['1']?.max ?? 2} 个 1 环法术位，选 2 项）
                      </span>
                      <span className="font-dice text-[#e9c47c]">
                        已选 {selectedSpellIds.length} / 2
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {selectedClass.availableLevel1Spells.map((sp) => {
                        const active = selectedSpellIds.includes(sp.id);
                        return (
                          <button
                            key={sp.id}
                            type="button"
                            onClick={() => toggleSpell(sp.id, false)}
                            className={`rounded-xl border p-3 text-left transition ${
                              active
                                ? 'border-[#d4a359] bg-[#d4a359]/15 text-[#f2e8d9]'
                                : 'border-white/10 bg-black/25 text-[#b9aa96] hover:border-white/20'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold">
                                {sp.name} <span className="opacity-65">· {sp.school}</span>
                              </span>
                              {sp.dice && (
                                <span className="font-dice text-[10px] text-[#e9c47c]">{sp.dice}</span>
                              )}
                            </div>
                            <p className="mt-1 text-[11px] leading-snug text-[#9c8c78]">
                              {sp.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              ) : (
                <div className="rounded-xl border border-white/10 bg-black/25 p-4 text-xs leading-relaxed text-[#b9aa96]">
                  <strong className="text-[#e9c47c]">{selectedClass.name}</strong> 为武技专精职业（1 级无需准备法术），战斗中可凭借武器攻势与专属职业特性「
                  {selectedClass.features[0]?.name}」主导战局。
                </div>
              )}
            </section>
          )}

          {/* STEP 5: Bio, Portrait & Starting Scenario */}
          {step === 5 && (
            <section className="tavern-panel space-y-5 rounded-2xl p-5 sm:p-6">
              <h2 className="font-display flex items-center gap-2 text-lg font-semibold text-[#e9c47c]">
                <Compass className="h-4 w-4" />
                第五步：人物志、角色立绘与冒险模组
              </h2>

              {/* Portrait Selector + AI Portrait */}
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#b9aa96]">
                    角色立绘（可选用精选奇幻画作，或调用 AI 实时绘制）
                  </span>
                  <button
                    type="button"
                    disabled={generatingPortrait}
                    onClick={handleGenerateCustomPortrait}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a359]/45 bg-[#d4a359]/12 px-2.5 py-1 text-xs font-medium text-[#e9c47c] transition hover:bg-[#d4a359]/25 disabled:opacity-50"
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    {generatingPortrait ? 'AI 绘制立绘中...' : 'AI 动态绘制立绘'}
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-3">
                  {[
                    { id: 'female_fighter', label: '女战士 / 骑士', url: '/art/portrait_fighter.jpg' },
                    { id: 'female_wizard', label: '女法师 / 圣职', url: '/art/portrait_wizard.jpg' },
                    { id: 'female_rogue', label: '女游荡者 / 游侠', url: '/art/portrait_rogue.jpg' },
                  ].map((p) => {
                    const active = portraitUrl === p.url;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPortraitUrl(p.url)}
                        className={`relative aspect-[3/4] overflow-hidden rounded-xl border-2 transition ${
                          active
                            ? 'border-[#d4a359] ring-2 ring-[#d4a359]/40'
                            : 'border-white/10 opacity-80 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={p.url}
                          alt={p.label}
                          className="h-full w-full object-cover object-top"
                        />
                        <span className="absolute bottom-0 left-0 right-0 bg-black/75 py-1 text-center text-[11px] font-medium text-[#f2e8d9]">
                          {p.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {portraitError && (
                  <p className="mt-1.5 text-xs text-[#f5b4b4]">{portraitError}</p>
                )}
              </div>

              {/* Personality / Ideal / Bond / Flaw */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-[#b9aa96]">性格特点 (Personality)</label>
                  <input
                    type="text"
                    maxLength={120}
                    value={personality}
                    onChange={(e) => setPersonality(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#13100e] px-3 py-2 text-xs text-[#f2e8d9] outline-none focus:border-[#d4a359]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#b9aa96]">理想信念 (Ideal)</label>
                  <input
                    type="text"
                    maxLength={120}
                    value={ideal}
                    onChange={(e) => setIdeal(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#13100e] px-3 py-2 text-xs text-[#f2e8d9] outline-none focus:border-[#d4a359]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#b9aa96]">重要羁绊 (Bond)</label>
                  <input
                    type="text"
                    maxLength={120}
                    value={bond}
                    onChange={(e) => setBond(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#13100e] px-3 py-2 text-xs text-[#f2e8d9] outline-none focus:border-[#d4a359]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#b9aa96]">弱点瑕疵 (Flaw)</label>
                  <input
                    type="text"
                    maxLength={120}
                    value={flaw}
                    onChange={(e) => setFlaw(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#13100e] px-3 py-2 text-xs text-[#f2e8d9] outline-none focus:border-[#d4a359]"
                  />
                </div>
              </div>

              {/* Starting Scenario with Painted Art */}
              <div>
                <div className="mb-2 text-xs font-medium text-[#b9aa96]">
                  选择开局沙盘模组（内置初始区域节点地图、主线任务与 NPC）
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {SCENARIOS.map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => setScenarioId(sc.id)}
                      className={`overflow-hidden rounded-xl border text-left transition ${
                        scenarioId === sc.id
                          ? 'border-[#d4a359] bg-[#d4a359]/15 text-[#f2e8d9]'
                          : 'border-white/10 bg-black/25 text-[#b9aa96] hover:border-white/25'
                      }`}
                    >
                      <div className="relative h-24 w-full overflow-hidden">
                        <img
                          src={SCENE_ART_MAP[sc.sceneTheme]}
                          alt={sc.title}
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#16120f] via-transparent to-transparent" />
                      </div>
                      <div className="p-3">
                        <div className="text-xs font-bold text-[#f2e8d9]">{sc.title}</div>
                        <div className="mt-0.5 text-[10px] text-[#d4a359]">{sc.location}</div>
                        <p className="mt-1 text-[11px] leading-snug text-[#9c8c78]">{sc.tagline}</p>
                      </div>
                    </button>
                  ))}
                </div>

                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => setScenarioId('custom')}
                    className={`w-full rounded-xl border px-3.5 py-2 text-left text-xs transition ${
                      scenarioId === 'custom'
                        ? 'border-[#d4a359] bg-[#d4a359]/15 text-[#f2e8d9]'
                        : 'border-white/10 bg-black/25 text-[#b9aa96] hover:border-white/20'
                    }`}
                  >
                    + 自定义你的专属开局世界观与剧情起点
                  </button>
                  {scenarioId === 'custom' && (
                    <textarea
                      rows={3}
                      maxLength={400}
                      value={customScenario}
                      onChange={(e) => setCustomScenario(e.target.value)}
                      placeholder="描述你的开局世界、地点和角色当前遭遇的危机..."
                      className="mt-2 w-full rounded-xl border border-white/15 bg-[#13100e] px-3.5 py-2 text-xs text-[#f2e8d9] outline-none focus:border-[#d4a359]"
                    />
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="char-notes" className="mb-1 block text-xs text-[#b9aa96]">
                  补充角色传记（可选，AI DM 会在剧情中呼应）
                </label>
                <input
                  id="char-notes"
                  type="text"
                  maxLength={200}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="例如：曾在星辰学院修习三年，左腕留有一道发微光的旧星痕"
                  className="w-full rounded-xl border border-white/15 bg-[#13100e] px-3.5 py-2 text-xs text-[#f2e8d9] outline-none focus:border-[#d4a359]"
                />
              </div>
            </section>
          )}

          {/* Wizard Navigation Footer */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm text-[#e7dccb] transition hover:bg-white/10 disabled:opacity-35"
            >
              <ArrowLeft className="h-4 w-4" />
              上一步
            </button>

            {step < 5 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(5, s + 1))}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#d4a359] px-5 py-2.5 text-sm font-bold text-[#13100e] transition hover:bg-[#e9c47c]"
              >
                下一步：{STEPS[step].title}
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                id="start-campaign-btn"
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-[#d4a359] px-6 py-2.5 text-sm font-bold text-[#13100e] shadow-lg transition hover:bg-[#e9c47c] disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" />
                {submitting ? '正在开启沙盘冒险...' : '完成建卡，开启 AI 跑团'}
              </button>
            )}
          </div>
        </div>

        {/* Right: Sticky Live Portrait Character Sheet */}
        <aside className="lg:col-span-4">
          <div className="brass-panel sticky top-4 overflow-hidden rounded-2xl">
            <div className="relative h-56 w-full overflow-hidden">
              <img
                src={previewSheet.portraitUrl}
                alt={previewSheet.name}
                className="h-full w-full object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1e1814] via-[#1e1814]/40 to-transparent" />
              <div className="absolute bottom-3 left-4 right-4">
                <div className="text-[10px] uppercase tracking-widest text-[#e9c47c]">
                  D&D 5e 角色卡实时预览
                </div>
                <h3 className="font-display text-2xl font-bold text-[#f2e8d9]">
                  {previewSheet.name}
                </h3>
                <p className="text-xs text-[#d6c9b7]">
                  Lv.{previewSheet.level} {previewSheet.race}（{previewSheet.subrace}）·{' '}
                  {previewSheet.className} · {previewSheet.background}
                </p>
              </div>
            </div>

            <div className="space-y-4 p-4">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl border border-white/10 bg-black/30 p-2">
                  <Heart className="mx-auto h-4 w-4 text-[#c85a5a]" />
                  <div className="font-dice mt-0.5 text-lg font-bold text-[#f2e8d9]">
                    {previewSheet.maxHp}
                  </div>
                  <div className="text-[10px] text-[#9c8c78]">生命值 HP</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/30 p-2">
                  <Shield className="mx-auto h-4 w-4 text-[#d4a359]" />
                  <div className="font-dice mt-0.5 text-lg font-bold text-[#f2e8d9]">
                    {previewSheet.ac}
                  </div>
                  <div className="text-[10px] text-[#9c8c78]">护甲 AC</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/30 p-2">
                  <Swords className="mx-auto h-4 w-4 text-[#7fb596]" />
                  <div className="font-dice mt-0.5 text-sm font-bold text-[#e9c47c]">
                    {previewSheet.equippedWeapon.damageDice}
                  </div>
                  <div className="truncate text-[10px] text-[#9c8c78]">
                    {previewSheet.equippedWeapon.name}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-6 gap-1 text-center">
                {ABILITY_KEYS.map((k) => (
                  <div key={k} className="rounded-lg border border-white/10 bg-black/25 py-1.5">
                    <div className="text-[10px] text-[#9c8c78]">{ABILITY_LABELS[k].zh}</div>
                    <div className="font-dice text-xs font-bold text-[#e9c47c]">
                      {formatModifier(getAbilityModifier(previewSheet.abilities[k]))}
                    </div>
                  </div>
                ))}
              </div>

              {previewSheet.spells.length > 0 && (
                <div>
                  <div className="mb-1.5 text-[11px] font-medium text-[#b9aa96]">
                    已备法术（1 环法术位：{previewSheet.spellSlots['1']?.max ?? 0}）
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {previewSheet.spells.map((sp) => (
                      <span
                        key={sp.id}
                        className="rounded-md border border-[#d4a359]/30 bg-[#d4a359]/10 px-2 py-0.5 text-[11px] text-[#e9c47c]"
                      >
                        {sp.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="mb-1.5 text-[11px] font-medium text-[#b9aa96]">初始行囊</div>
                <div className="flex flex-wrap gap-1.5">
                  <span className="font-dice rounded-md border border-[#d4a359]/40 bg-[#d4a359]/15 px-2 py-0.5 text-[11px] text-[#e9c47c]">
                    {previewSheet.gold} GP
                  </span>
                  {previewSheet.inventory.map((item) => (
                    <span
                      key={item.id}
                      className="rounded-md border border-white/10 bg-black/30 px-2 py-0.5 text-[11px] text-[#d6c9b7]"
                    >
                      {item.name}
                      {item.qty > 1 ? ` ×${item.qty}` : ''}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </form>
  );
}
