import type {
  AbilityKey,
  AbilityScores,
  CharacterSheet,
  DiceRollRecord,
  DMProviderPreset,
  RollMode,
  SkillKey,
} from '@/types/dnd';

export const ABILITY_LABELS: Record<AbilityKey, { zh: string; en: string }> = {
  STR: { zh: '力量', en: 'STR' },
  DEX: { zh: '敏捷', en: 'DEX' },
  CON: { zh: '体质', en: 'CON' },
  INT: { zh: '智力', en: 'INT' },
  WIS: { zh: '感知', en: 'WIS' },
  CHA: { zh: '魅力', en: 'CHA' },
};

export const ABILITY_KEYS: AbilityKey[] = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];

export interface SkillDefinition {
  key: SkillKey;
  zh: string;
  ability: AbilityKey;
}

export const SKILLS: SkillDefinition[] = [
  { key: 'athletics', zh: '运动', ability: 'STR' },
  { key: 'acrobatics', zh: '特技', ability: 'DEX' },
  { key: 'sleight_of_hand', zh: '巧手', ability: 'DEX' },
  { key: 'stealth', zh: '隐匿', ability: 'DEX' },
  { key: 'arcana', zh: '奥秘', ability: 'INT' },
  { key: 'history', zh: '历史', ability: 'INT' },
  { key: 'investigation', zh: '调查', ability: 'INT' },
  { key: 'nature', zh: '自然', ability: 'INT' },
  { key: 'religion', zh: '宗教', ability: 'INT' },
  { key: 'animal_handling', zh: '驯兽', ability: 'WIS' },
  { key: 'insight', zh: '洞悉', ability: 'WIS' },
  { key: 'medicine', zh: '医药', ability: 'WIS' },
  { key: 'perception', zh: '察觉', ability: 'WIS' },
  { key: 'survival', zh: '求生', ability: 'WIS' },
  { key: 'deception', zh: '欺瞒', ability: 'CHA' },
  { key: 'intimidation', zh: '威吓', ability: 'CHA' },
  { key: 'performance', zh: '表演', ability: 'CHA' },
  { key: 'persuasion', zh: '游说', ability: 'CHA' },
];

export interface RaceOption {
  id: string;
  name: string;
  speed: number;
  bonuses: Partial<AbilityScores>;
  trait: string;
}

export const RACES: RaceOption[] = [
  {
    id: 'human',
    name: '人类',
    speed: 30,
    bonuses: { STR: 1, DEX: 1, CON: 1, INT: 1, WIS: 1, CHA: 1 },
    trait: '全属性 +1，适应力极强',
  },
  {
    id: 'elf',
    name: '精灵',
    speed: 30,
    bonuses: { DEX: 2, INT: 1 },
    trait: '黑暗视觉、敏锐感官、免疫魔法睡眠',
  },
  {
    id: 'dwarf',
    name: '矮人',
    speed: 25,
    bonuses: { CON: 2, STR: 1 },
    trait: '黑暗视觉、矮人韧性（抗毒）',
  },
  {
    id: 'halfling',
    name: '半身人',
    speed: 25,
    bonuses: { DEX: 2, CHA: 1 },
    trait: '幸运（掷出 1 可重投）、勇敢',
  },
  {
    id: 'dragonborn',
    name: '龙裔',
    speed: 30,
    bonuses: { STR: 2, CHA: 1 },
    trait: '龙息吐息、元素伤害抗性',
  },
  {
    id: 'tiefling',
    name: '提夫林',
    speed: 30,
    bonuses: { CHA: 2, INT: 1 },
    trait: '黑暗视觉、火焰抗性、炼狱血统',
  },
];

export interface ClassOption {
  id: string;
  name: string;
  hitDie: number;
  baseAc: number;
  primaryAbility: AbilityKey;
  suggestedSkills: SkillKey[];
  startingEquipment: string[];
  summary: string;
}

export const CLASSES: ClassOption[] = [
  {
    id: 'fighter',
    name: '战士',
    hitDie: 10,
    baseAc: 16,
    primaryAbility: 'STR',
    suggestedSkills: ['athletics', 'perception'],
    startingEquipment: ['长剑', '锁子甲', '木盾', '探险家行囊', '治疗药水'],
    summary: '前排近战专家，精通武器与护甲，拥有极高生存力。',
  },
  {
    id: 'wizard',
    name: '法师',
    hitDie: 6,
    baseAc: 12,
    primaryAbility: 'INT',
    suggestedSkills: ['arcana', 'investigation'],
    startingEquipment: ['奥术法杖', '法术书', '学者行囊', '火焰箭卷轴', '治疗药水'],
    summary: '奥术知识的掌控者，擅长破解谜题与施放元素法术。',
  },
  {
    id: 'rogue',
    name: '游荡者',
    hitDie: 8,
    baseAc: 14,
    primaryAbility: 'DEX',
    suggestedSkills: ['stealth', 'sleight_of_hand', 'perception', 'investigation'],
    startingEquipment: ['双短剑', '皮甲', '盗贼工具', '绳索 (50尺)', '治疗药水'],
    summary: '潜行与偷袭大师，擅长开锁、解除陷阱和敏锐侦察。',
  },
  {
    id: 'cleric',
    name: '牧师',
    hitDie: 8,
    baseAc: 15,
    primaryAbility: 'WIS',
    suggestedSkills: ['insight', 'medicine', 'religion'],
    startingEquipment: ['钉头锤', '鳞甲', '圣徽', '祭司行囊', '治疗药水'],
    summary: '神圣力量的代行者，兼具治疗支援与坚实防御。',
  },
  {
    id: 'ranger',
    name: '游侠',
    hitDie: 10,
    baseAc: 14,
    primaryAbility: 'DEX',
    suggestedSkills: ['survival', 'nature', 'perception'],
    startingEquipment: ['长弓', '箭袋 (20支箭)', '短剑', '皮甲', '探险家行囊'],
    summary: '荒野追踪者，擅长远程精准射击与野外生存。',
  },
  {
    id: 'bard',
    name: '吟游诗人',
    hitDie: 8,
    baseAc: 13,
    primaryAbility: 'CHA',
    suggestedSkills: ['persuasion', 'performance', 'deception'],
    startingEquipment: ['刺剑', '鲁特琴', '皮甲', '艺人行囊', '治疗药水'],
    summary: '魅力非凡的游吟旅者，善用言辞、音乐与幻术扭转局势。',
  },
];

export interface BackgroundOption {
  id: string;
  name: string;
  bonusSkills: SkillKey[];
  gold: number;
  flavor: string;
}

export const BACKGROUNDS: BackgroundOption[] = [
  { id: 'acolyte', name: '侍僧', bonusSkills: ['insight', 'religion'], gold: 15, flavor: '曾在神殿研习古籍与礼仪。' },
  { id: 'criminal', name: '罪犯', bonusSkills: ['deception', 'stealth'], gold: 15, flavor: '熟悉地下黑市与暗巷规矩。' },
  { id: 'folk_hero', name: '平民英雄', bonusSkills: ['animal_handling', 'survival'], gold: 10, flavor: '因挺身而出赢得乡民敬重。' },
  { id: 'noble', name: '贵族', bonusSkills: ['history', 'persuasion'], gold: 25, flavor: '出身显赫，深谙宫廷礼节。' },
  { id: 'sage', name: '学者', bonusSkills: ['arcana', 'history'], gold: 10, flavor: '痴迷失落秘史与禁忌知识。' },
  { id: 'soldier', name: '士兵', bonusSkills: ['athletics', 'intimidation'], gold: 10, flavor: '身经百战，纪律严明。' },
];

export interface ScenarioOption {
  id: string;
  title: string;
  location: string;
  tagline: string;
  openingPrompt: string;
}

export const SCENARIOS: ScenarioOption[] = [
  {
    id: 'whispering-ruins',
    title: '微光森林的失落星坛',
    location: '微光森林 · 苔藓石阶',
    tagline: '古老精灵遗迹深夜亮起淡金符文，失踪的商队线索指向地底祭坛。',
    openingPrompt: '暮色笼罩微光森林，你沿着商队遗落的青铜徽章一路追踪，来到一座半淹没在藤蔓中的古老石阶前。潮湿的空气里飘来铁锈与臭氧的味道，地底隐约传来低沉的嗡鸣。',
  },
  {
    id: 'harbor-tavern',
    title: '灰锚港的午夜委托',
    location: '灰锚港 · 断桅酒馆',
    tagline: '暴雨夜的港口酒馆，一名戴兜帽的信使将封蜡密信拍在你的桌上。',
    openingPrompt: '咸湿的海风拍打着断桅酒馆的木窗，壁炉里的松木噼啪作响。一名浑身湿透的半精灵快步走近，将一枚盖着鸦羽火漆的信封压在你的杯垫下，低声说：“子夜钟响前，别相信穿红斗篷的人。”说完便转身消失在雨幕中。',
  },
  {
    id: 'frost-monastery',
    title: '霜脊修道院的沉默钟声',
    location: '霜脊山道 · 冰封山门',
    tagline: '大雪封山的古修道院连续三日无人应答，唯有钟楼在无风时自行敲响。',
    openingPrompt: '凛冽的寒风卷起雪雾，你终于登上霜脊修道院的石桥。厚重的橡木大门虚掩着，门环上结着厚厚的冰霜，院内一片死寂，只有雪地里留着一串通向地下藏书室的新鲜脚印。',
  },
];

export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];

export const PROVIDER_PRESETS: Record<
  DMProviderPreset,
  { label: string; baseUrl: string; defaultModel: string }
> = {
  deepseek: {
    label: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
  },
  openai: {
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
  },
  qwen: {
    label: '通义千问 (DashScope)',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    defaultModel: 'qwen-plus',
  },
  openrouter: {
    label: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'openai/gpt-4o-mini',
  },
  custom: {
    label: '自定义 OpenAI 兼容接口',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
  },
};

export function getAbilityModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

export function formatModifier(mod: number): string {
  return mod >= 0 ? `+${mod}` : `${mod}`;
}

export function getProficiencyBonus(level: number): number {
  return 2 + Math.floor((Math.max(1, level) - 1) / 4);
}

export function getSkillModifier(character: CharacterSheet, skillKey: SkillKey): number {
  const def = SKILLS.find((s) => s.key === skillKey);
  if (!def) return 0;
  const baseMod = getAbilityModifier(character.abilities[def.ability]);
  const prof = character.proficientSkills.includes(skillKey)
    ? getProficiencyBonus(character.level)
    : 0;
  return baseMod + prof;
}

export function rollDie(sides: number): number {
  return Math.floor(Math.random() * sides) + 1;
}

export function roll4d6DropLowest(): number {
  const rolls = [rollDie(6), rollDie(6), rollDie(6), rollDie(6)].sort((a, b) => a - b);
  return rolls[1] + rolls[2] + rolls[3];
}

export function executeDiceCheck(params: {
  label: string;
  modifier: number;
  mode: RollMode;
  dc?: number;
  dieType?: number;
}): DiceRollRecord {
  const dieType = params.dieType ?? 20;
  const rolls =
    dieType === 20 && params.mode !== 'normal'
      ? [rollDie(dieType), rollDie(dieType)]
      : [rollDie(dieType)];

  const chosenRoll =
    params.mode === 'advantage'
      ? Math.max(...rolls)
      : params.mode === 'disadvantage'
        ? Math.min(...rolls)
        : rolls[0];

  const total = chosenRoll + params.modifier;

  let outcome: DiceRollRecord['outcome'] = 'free';
  if (typeof params.dc === 'number' && dieType === 20) {
    if (chosenRoll === 20) {
      outcome = 'crit_success';
    } else if (chosenRoll === 1) {
      outcome = 'crit_failure';
    } else if (total >= params.dc) {
      outcome = 'success';
    } else {
      outcome = 'failure';
    }
  }

  return {
    dieType,
    rolls,
    chosenRoll,
    modifier: params.modifier,
    total,
    mode: params.mode,
    dc: params.dc,
    label: params.label,
    outcome,
  };
}

export function buildCharacterSheet(input: {
  name: string;
  raceId: string;
  classId: string;
  backgroundId: string;
  alignment: string;
  baseAbilities: AbilityScores;
  selectedSkills: SkillKey[];
  notes: string;
}): CharacterSheet {
  const race = RACES.find((r) => r.id === input.raceId) ?? RACES[0];
  const cls = CLASSES.find((c) => c.id === input.classId) ?? CLASSES[0];
  const bg = BACKGROUNDS.find((b) => b.id === input.backgroundId) ?? BACKGROUNDS[0];

  const abilities: AbilityScores = {
    STR: Math.min(20, input.baseAbilities.STR + (race.bonuses.STR ?? 0)),
    DEX: Math.min(20, input.baseAbilities.DEX + (race.bonuses.DEX ?? 0)),
    CON: Math.min(20, input.baseAbilities.CON + (race.bonuses.CON ?? 0)),
    INT: Math.min(20, input.baseAbilities.INT + (race.bonuses.INT ?? 0)),
    WIS: Math.min(20, input.baseAbilities.WIS + (race.bonuses.WIS ?? 0)),
    CHA: Math.min(20, input.baseAbilities.CHA + (race.bonuses.CHA ?? 0)),
  };

  const conMod = getAbilityModifier(abilities.CON);
  const dexMod = getAbilityModifier(abilities.DEX);
  const maxHp = Math.max(4, cls.hitDie + conMod);
  const ac = cls.id === 'fighter' ? cls.baseAc : Math.max(10, cls.baseAc + Math.min(2, dexMod));

  const proficientSkills = Array.from(
    new Set<SkillKey>([...bg.bonusSkills, ...input.selectedSkills])
  );

  return {
    name: input.name.trim() || '无名旅者',
    race: race.name,
    className: cls.name,
    background: bg.name,
    alignment: input.alignment || '中立善良',
    level: 1,
    xp: 0,
    hp: maxHp,
    maxHp,
    ac,
    speed: race.speed,
    gold: bg.gold,
    abilities,
    proficientSkills,
    inventory: [...cls.startingEquipment],
    notes: input.notes.trim(),
  };
}
