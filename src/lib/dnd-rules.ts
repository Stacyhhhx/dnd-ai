import type {
  AbilityKey,
  AbilityScores,
  CharacterSheet,
  ClassFeature,
  DiceRollRecord,
  DMProviderPreset,
  InventoryItem,
  MapNode,
  NpcRecord,
  QuestItem,
  RollMode,
  ScenarioBlueprint,
  SceneTheme,
  SkillKey,
  SpellEntry,
  SpellSlotPool,
  WeaponEquip,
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

export const SCENE_ART_MAP: Record<SceneTheme, string> = {
  forest_ruins: '/art/scene_forest_ruins.jpg',
  harbor_tavern: '/art/scene_harbor_tavern.jpg',
  frost_monastery: '/art/scene_frost_monastery.jpg',
  dungeon_sanctum: '/art/scene_dungeon_sanctum.jpg',
};

export const CLASS_PORTRAIT_MAP: Record<string, string> = {
  fighter: '/art/portrait_fighter.jpg',
  wizard: '/art/portrait_wizard.jpg',
  rogue: '/art/portrait_rogue.jpg',
  cleric: '/art/portrait_cleric.jpg',
  ranger: '/art/portrait_ranger.jpg',
  bard: '/art/portrait_bard.jpg',
};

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

export interface SubraceOption {
  id: string;
  name: string;
  bonuses: Partial<AbilityScores>;
  trait: string;
}

export interface RaceOption {
  id: string;
  name: string;
  speed: number;
  bonuses: Partial<AbilityScores>;
  trait: string;
  subraces: SubraceOption[];
}

export const RACES: RaceOption[] = [
  {
    id: 'human',
    name: '人类',
    speed: 30,
    bonuses: { STR: 1, DEX: 1, CON: 1 },
    trait: '适应力极强，通用语及一门额外语言',
    subraces: [
      { id: 'standard', name: '标准人类', bonuses: { INT: 1, WIS: 1, CHA: 1 }, trait: '全六维属性各 +1' },
      { id: 'variant', name: '变体人类', bonuses: { CHA: 1 }, trait: '精专训练：额外洞察力与机动性' },
    ],
  },
  {
    id: 'elf',
    name: '精灵',
    speed: 30,
    bonuses: { DEX: 2 },
    trait: '黑暗视觉 (60尺)、妖精血统、免疫魔法睡眠',
    subraces: [
      { id: 'high_elf', name: '高等精灵', bonuses: { INT: 1 }, trait: '精通古代精灵秘术与长剑训练' },
      { id: 'wood_elf', name: '木精灵', bonuses: { WIS: 1 }, trait: '轻足迅行，擅长林地潜行' },
    ],
  },
  {
    id: 'dwarf',
    name: '矮人',
    speed: 25,
    bonuses: { CON: 2 },
    trait: '黑暗视觉、矮人韧性（毒素抗性）',
    subraces: [
      { id: 'hill_dwarf', name: '丘陵矮人', bonuses: { WIS: 1 }, trait: '坚毅体魄，每级额外 +1 最大生命值' },
      { id: 'mountain_dwarf', name: '山地矮人', bonuses: { STR: 2 }, trait: '精通轻中甲与战斧锻造' },
    ],
  },
  {
    id: 'halfling',
    name: '半身人',
    speed: 25,
    bonuses: { DEX: 2 },
    trait: '天生幸运（掷出 1 可重投）、无畏恐慌',
    subraces: [
      { id: 'lightfoot', name: '轻足半身人', bonuses: { CHA: 1 }, trait: '善借他人掩护隐蔽身形' },
      { id: 'stout', name: '敦实半身人', bonuses: { CON: 1 }, trait: '耐毒体质，坚韧不屈' },
    ],
  },
  {
    id: 'dragonborn',
    name: '龙裔',
    speed: 30,
    bonuses: { STR: 2, CHA: 1 },
    trait: '龙裔血脉与元素吐息武器',
    subraces: [
      { id: 'gold_dragon', name: '金龙血脉', bonuses: {}, trait: '火焰吐息 (2d6) 与火焰抗性' },
      { id: 'silver_dragon', name: '银龙血脉', bonuses: {}, trait: '寒霜吐息 (2d6) 与寒冷抗性' },
    ],
  },
  {
    id: 'tiefling',
    name: '提夫林',
    speed: 30,
    bonuses: { CHA: 2 },
    trait: '黑暗视觉、炼狱火抗、奇术血脉',
    subraces: [
      { id: 'asmodeus', name: '阿斯摩蒂尔血脉', bonuses: { INT: 1 }, trait: '天生掌握奇术与地狱叱喝' },
      { id: 'mephistopheles', name: '墨菲斯托血脉', bonuses: { INT: 1 }, trait: '掌控法师之手与炼狱烈焰' },
    ],
  },
];

export interface LoadoutOption {
  id: string;
  label: string;
  weapon: WeaponEquip;
  armorAc: number;
  armorName: string;
}

export interface ClassOption {
  id: string;
  name: string;
  hitDie: number;
  primaryAbility: AbilityKey;
  savingThrows: AbilityKey[];
  spellcastingAbility?: AbilityKey;
  skillChoicesCount: number;
  suggestedSkills: SkillKey[];
  features: ClassFeature[];
  startingSpellSlots: Record<string, SpellSlotPool>;
  availableCantrips: SpellEntry[];
  availableLevel1Spells: SpellEntry[];
  loadouts: LoadoutOption[];
  startingItems: InventoryItem[];
  summary: string;
}

export const CLASSES: ClassOption[] = [
  {
    id: 'fighter',
    name: '战士',
    hitDie: 10,
    primaryAbility: 'STR',
    savingThrows: ['STR', 'CON'],
    skillChoicesCount: 2,
    suggestedSkills: ['athletics', 'perception'],
    summary: '全能近战专家，精通重甲与兵刃，拥有回气自愈与极强前排压制力。',
    features: [
      {
        id: 'second_wind',
        name: '回气 (Second Wind)',
        description: '以附赠动作重振旗鼓，恢复 1d10 + 角色等级 点生命值（每次短休/长休恢复）。',
        maxUses: 1,
        usesRemaining: 1,
        recharge: 'short',
        dice: '1d10+1',
        effectType: 'heal',
      },
      {
        id: 'fighting_style',
        name: '战斗风格 · 防御/对决',
        description: '娴熟驾驭武器与护甲，单手近战武器伤害稳定而致命。',
        maxUses: 0,
        usesRemaining: 0,
        recharge: 'passive',
        effectType: 'buff',
      },
    ],
    startingSpellSlots: {},
    availableCantrips: [],
    availableLevel1Spells: [],
    loadouts: [
      {
        id: 'sword_shield',
        label: '长剑 + 盾牌 + 锁子甲（高防均衡）',
        weapon: { name: '精钢长剑', attackAbility: 'STR', damageDice: '1d8', damageType: '挥砍' },
        armorAc: 18,
        armorName: '锁子甲与木盾',
      },
      {
        id: 'greatsword',
        label: '双手巨剑 + 锁子甲（高伤爆发）',
        weapon: { name: '双手巨剑', attackAbility: 'STR', damageDice: '2d6', damageType: '挥砍' },
        armorAc: 16,
        armorName: '锁子甲',
      },
    ],
    startingItems: [
      { id: 'potion_1', name: '治疗药水', qty: 2, category: 'potion', description: '回复 2d4+2 生命值' },
      { id: 'pack_1', name: '探险家行囊', qty: 1, category: 'gear', description: '含火把、绳索与干粮' },
    ],
  },
  {
    id: 'wizard',
    name: '法师',
    hitDie: 6,
    primaryAbility: 'INT',
    savingThrows: ['INT', 'WIS'],
    spellcastingAbility: 'INT',
    skillChoicesCount: 2,
    suggestedSkills: ['arcana', 'investigation'],
    summary: '奥术秘法掌控者，坐拥丰富法术书，擅长远程元素爆发与解谜控场。',
    features: [
      {
        id: 'arcane_recovery',
        name: '奥术回想 (Arcane Recovery)',
        description: '短休时冥想恢复 1 个已消耗的 1 环法术位（每日一次）。',
        maxUses: 1,
        usesRemaining: 1,
        recharge: 'long',
        effectType: 'utility',
      },
    ],
    startingSpellSlots: { '1': { max: 2, used: 0 } },
    availableCantrips: [
      { id: 'fire_bolt', name: '火焰箭', level: 0, school: '塑能', dice: '1d10', effectType: 'damage', description: '射出一道灼热火矢，造成 1d10 火焰伤害。' },
      { id: 'ray_of_frost', name: '冷冻射线', level: 0, school: '塑能', dice: '1d8', effectType: 'damage', description: '冰蓝射线造成 1d8 冷冻伤害并减速目标。' },
      { id: 'mage_hand', name: '法师之手', level: 0, school: '咒法', effectType: 'utility', description: '召唤幽灵之手远程触碰机关或拾取物品。' },
    ],
    availableLevel1Spells: [
      { id: 'magic_missile', name: '魔法飞弹', level: 1, school: '塑能', dice: '3d4+3', effectType: 'damage', description: '三枚必中力场飞弹，总计造成 3d4+3 力场伤害。' },
      { id: 'burning_hands', name: '燃烧之手', level: 1, school: '塑能', dice: '3d6', effectType: 'damage', description: '扇形烈焰喷涌，造成 3d6 火焰伤害。' },
      { id: 'shield', name: '护盾术', level: 1, school: '防护', effectType: 'buff', description: '构筑无形力场，本轮 AC +5 并免疫魔法飞弹。' },
      { id: 'sleep', name: '睡眠术', level: 1, school: '附魔', effectType: 'utility', description: '令低生命值目标陷入沉睡，轻松化解冲突。' },
    ],
    loadouts: [
      {
        id: 'arcane_staff',
        label: '星辰奥术法杖 + 学者长袍',
        weapon: { name: '奥术法杖', attackAbility: 'INT', damageDice: '1d6', damageType: '力场' },
        armorAc: 12,
        armorName: '符文法袍',
      },
      {
        id: 'ritual_dagger',
        label: '秘银仪式匕首 + 法师护甲',
        weapon: { name: '秘银仪式匕首', attackAbility: 'DEX', damageDice: '1d4', damageType: '穿刺' },
        armorAc: 13,
        armorName: '常驻微光护甲',
      },
    ],
    startingItems: [
      { id: 'grimoire', name: '星象法术书', qty: 1, category: 'gear', description: '记录着你的全部奥术咒文' },
      { id: 'potion_1', name: '治疗药水', qty: 1, category: 'potion', description: '回复 2d4+2 生命值' },
    ],
  },
  {
    id: 'rogue',
    name: '游荡者',
    hitDie: 8,
    primaryAbility: 'DEX',
    savingThrows: ['DEX', 'INT'],
    skillChoicesCount: 4,
    suggestedSkills: ['stealth', 'sleight_of_hand', 'perception', 'investigation'],
    summary: '潜行与偷袭大师，精通开锁拆陷阱，拥有极高技能覆盖率与爆发偷袭伤害。',
    features: [
      {
        id: 'sneak_attack',
        name: '偷袭 (Sneak Attack)',
        description: '命中处于劣势或破绽中的敌人时，额外附加 1d6 精准穿刺伤害。',
        maxUses: 2,
        usesRemaining: 2,
        recharge: 'short',
        dice: '1d6',
        effectType: 'damage',
      },
      {
        id: 'thieves_cant',
        name: '盗贼黑话与开锁专精',
        description: '熟知地下世界暗语，使用盗贼工具解除陷阱与门锁得心应手。',
        maxUses: 0,
        usesRemaining: 0,
        recharge: 'passive',
        effectType: 'utility',
      },
    ],
    startingSpellSlots: {},
    availableCantrips: [],
    availableLevel1Spells: [],
    loadouts: [
      {
        id: 'twin_daggers',
        label: '双影短剑 + 镶钉皮甲',
        weapon: { name: '双影短剑', attackAbility: 'DEX', damageDice: '1d6', damageType: '穿刺' },
        armorAc: 14,
        armorName: '镶钉皮甲',
      },
      {
        id: 'rapier_bow',
        label: '精致刺剑 + 短弓 + 皮甲',
        weapon: { name: '精致刺剑', attackAbility: 'DEX', damageDice: '1d8', damageType: '穿刺' },
        armorAc: 13,
        armorName: '暗影皮甲',
      },
    ],
    startingItems: [
      { id: 'thieves_tools', name: '盗贼工具', qty: 1, category: 'gear', description: '开锁与拆除陷阱必备' },
      { id: 'potion_1', name: '治疗药水', qty: 2, category: 'potion', description: '回复 2d4+2 生命值' },
    ],
  },
  {
    id: 'cleric',
    name: '牧师',
    hitDie: 8,
    primaryAbility: 'WIS',
    savingThrows: ['WIS', 'CHA'],
    spellcastingAbility: 'WIS',
    skillChoicesCount: 2,
    suggestedSkills: ['insight', 'medicine', 'religion'],
    summary: '神圣代行者，兼具中甲盾牌的稳健防御、强力治疗与耀眼圣光惩击。',
    features: [
      {
        id: 'disciple_of_life',
        name: '生命领域赐福',
        description: '施放治疗法术时额外恢复生命值，驱散暗影与亡灵的庇护。',
        maxUses: 1,
        usesRemaining: 1,
        recharge: 'short',
        dice: '1d8+2',
        effectType: 'heal',
      },
    ],
    startingSpellSlots: { '1': { max: 2, used: 0 } },
    availableCantrips: [
      { id: 'sacred_flame', name: '圣火术', level: 0, school: '塑能', dice: '1d8', effectType: 'damage', description: '降下神圣光焰，造成 1d8 光耀伤害。' },
      { id: 'guidance', name: '神导术', level: 0, school: '预言', dice: '1d4', effectType: 'buff', description: '祝福自己，下一次属性检定额外 +1d4。' },
    ],
    availableLevel1Spells: [
      { id: 'cure_wounds', name: '疗伤术', level: 1, school: '塑能', dice: '1d8+3', effectType: 'heal', description: '圣光抚平创伤，恢复 1d8+3 点生命值。' },
      { id: 'guiding_bolt', name: '曳光弹', level: 1, school: '塑能', dice: '4d6', effectType: 'damage', description: '炽烈圣光轰击目标，造成 4d6 光耀伤害并暴露破绽。' },
      { id: 'bless', name: '祝福术', level: 1, school: '附魔', effectType: 'buff', description: '赋予神圣庇佑，攻击与豁免检定更具胜算。' },
    ],
    loadouts: [
      {
        id: 'mace_shield',
        label: '圣光钉头锤 + 鳞甲与盾牌',
        weapon: { name: '圣光钉头锤', attackAbility: 'STR', damageDice: '1d6', damageType: '钝击' },
        armorAc: 16,
        armorName: '青铜鳞甲与圣盾',
      },
      {
        id: 'warhammer',
        label: '战锤 + 链甲衫',
        weapon: { name: '祝圣战锤', attackAbility: 'STR', damageDice: '1d8', damageType: '钝击' },
        armorAc: 15,
        armorName: '圣殿链甲衫',
      },
    ],
    startingItems: [
      { id: 'holy_symbol', name: '鎏金圣徽', qty: 1, category: 'gear', description: '施法法器与神圣象征' },
      { id: 'potion_1', name: '治疗药水', qty: 1, category: 'potion', description: '回复 2d4+2 生命值' },
    ],
  },
  {
    id: 'ranger',
    name: '游侠',
    hitDie: 10,
    primaryAbility: 'DEX',
    savingThrows: ['STR', 'DEX'],
    skillChoicesCount: 3,
    suggestedSkills: ['survival', 'perception', 'nature'],
    summary: '荒野猎手与神射手，精通远程长弓狙击、追踪足迹与野外求生。',
    features: [
      {
        id: 'hunters_mark',
        name: '猎人印记 (Hunter’s Mark)',
        description: '标记一名敌人，对其发动的攻击获得精准追踪并额外造成 1d6 伤害。',
        maxUses: 2,
        usesRemaining: 2,
        recharge: 'long',
        dice: '1d6',
        effectType: 'damage',
      },
    ],
    startingSpellSlots: {},
    availableCantrips: [],
    availableLevel1Spells: [],
    loadouts: [
      {
        id: 'longbow',
        label: '紫杉长弓 + 镶钉皮甲（远程狙击）',
        weapon: { name: '紫杉长弓', attackAbility: 'DEX', damageDice: '1d8', damageType: '穿刺' },
        armorAc: 14,
        armorName: '林地皮甲',
      },
      {
        id: 'dual_scimitar',
        label: '双弯刀 + 鳞甲（近战游击）',
        weapon: { name: '双持弯刀', attackAbility: 'DEX', damageDice: '1d6', damageType: '挥砍' },
        armorAc: 15,
        armorName: '轻鳞甲',
      },
    ],
    startingItems: [
      { id: 'quiver', name: '箭袋 (20支精钢箭)', qty: 1, category: 'gear', description: '远程射击弹药' },
      { id: 'potion_1', name: '治疗药水', qty: 2, category: 'potion', description: '回复 2d4+2 生命值' },
    ],
  },
  {
    id: 'bard',
    name: '吟游诗人',
    hitDie: 8,
    primaryAbility: 'CHA',
    savingThrows: ['DEX', 'CHA'],
    spellcastingAbility: 'CHA',
    skillChoicesCount: 3,
    suggestedSkills: ['persuasion', 'performance', 'deception'],
    summary: '多才多艺的魅力旅者，用弦音、言辞与幻术掌控社交交涉与战场节奏。',
    features: [
      {
        id: 'bardic_inspiration',
        name: '诗人激励 (Bardic Inspiration)',
        description: '拨响鲁特琴激发豪情，赋予自己 1d6 激励骰增强关键检定或恢复士气。',
        maxUses: 2,
        usesRemaining: 2,
        recharge: 'long',
        dice: '1d6',
        effectType: 'buff',
      },
    ],
    startingSpellSlots: { '1': { max: 2, used: 0 } },
    availableCantrips: [
      { id: 'vicious_mockery', name: '恶言相加', level: 0, school: '附魔', dice: '1d4', effectType: 'damage', description: '以蕴含魔力的讽刺造成 1d4 心灵伤害并干扰敌人。' },
      { id: 'minor_illusion', name: '次级幻象', level: 0, school: '幻术', effectType: 'utility', description: '制造逼真声响或幻影分散敌人注意力。' },
    ],
    availableLevel1Spells: [
      { id: 'healing_word', name: '治愈真言', level: 1, school: '塑能', dice: '1d4+3', effectType: 'heal', description: '附赠动作吟唱真言，立刻回复 1d4+3 生命值。' },
      { id: 'thunderwave', name: '雷鸣波', level: 1, school: '塑能', dice: '2d8', effectType: 'damage', description: '释放轰鸣音浪，造成 2d8 雷鸣伤害并震退近身敌人。' },
      { id: 'charm_person', name: '魅惑人类', level: 1, school: '附魔', effectType: 'utility', description: '令类人生物将你视为可信赖的挚友。' },
    ],
    loadouts: [
      {
        id: 'rapier_lute',
        label: '贵族刺剑 + 鲁特琴 + 皮甲',
        weapon: { name: '贵族刺剑', attackAbility: 'DEX', damageDice: '1d8', damageType: '穿刺' },
        armorAc: 13,
        armorName: '华丽暗纹皮甲',
      },
    ],
    startingItems: [
      { id: 'lute', name: '雕花鲁特琴', qty: 1, category: 'gear', description: '诗人施法法器与乐器' },
      { id: 'potion_1', name: '治疗药水', qty: 1, category: 'potion', description: '回复 2d4+2 生命值' },
    ],
  },
];

export interface BackgroundOption {
  id: string;
  name: string;
  bonusSkills: SkillKey[];
  gold: number;
  flavor: string;
  defaultPersonality: string;
  defaultIdeal: string;
  defaultBond: string;
  defaultFlaw: string;
}

export const BACKGROUNDS: BackgroundOption[] = [
  {
    id: 'acolyte',
    name: '侍僧',
    bonusSkills: ['insight', 'religion'],
    gold: 15,
    flavor: '曾在神殿研习古籍与礼仪。',
    defaultPersonality: '总能在绝境中保持沉静，喜欢引用古老箴言。',
    defaultIdeal: '守护弱者与古老誓约是不可动摇的信仰。',
    defaultBond: '我发誓查明圣殿遗失圣物的下落。',
    defaultFlaw: '有时对异端或违背规矩者过于固执。',
  },
  {
    id: 'criminal',
    name: '罪犯',
    bonusSkills: ['deception', 'stealth'],
    gold: 15,
    flavor: '熟悉地下黑市与暗巷规矩。',
    defaultPersonality: '进入任何房间都会第一时间观察退路与值钱物件。',
    defaultIdeal: '自由高于一切，规则只束缚不懂变通的人。',
    defaultBond: '曾经救过我一命的旧搭档至今下落不明。',
    defaultFlaw: '面对闪闪发光的秘宝时总忍不住伸手一试。',
  },
  {
    id: 'folk_hero',
    name: '平民英雄',
    bonusSkills: ['animal_handling', 'survival'],
    gold: 10,
    flavor: '因挺身而出赢得乡民敬重。',
    defaultPersonality: '直爽真诚，讨厌拐弯抹角的权贵做派。',
    defaultIdeal: '即便无人喝彩，也要在危难时站出来。',
    defaultBond: '家乡的铁匠铺与亲友是我最想守护的归宿。',
    defaultFlaw: '遇到挑衅容易冲动迎战，不善撤退。',
  },
  {
    id: 'noble',
    name: '贵族',
    bonusSkills: ['history', 'persuasion'],
    gold: 25,
    flavor: '出身显赫，深谙宫廷礼节。',
    defaultPersonality: '举止优雅从容，习惯以礼服人而非粗鲁动武。',
    defaultIdeal: '荣誉与责任重于生命。',
    defaultBond: '家族徽记背后隐藏着一段必须洗刷的秘史。',
    defaultFlaw: '骨子里偶尔会流露出对简陋环境的挑剔。',
  },
  {
    id: 'sage',
    name: '学者',
    bonusSkills: ['arcana', 'history'],
    gold: 10,
    flavor: '痴迷失落秘史与禁忌知识。',
    defaultPersonality: '对古老符文与未知生物充满近乎狂热的好奇心。',
    defaultIdeal: '知识应当被探索与传承，而非被黑暗掩埋。',
    defaultBond: '我正在寻找失踪导师留下的星象研究手稿。',
    defaultFlaw: '沉迷解谜时常忽略身旁迫近的危险。',
  },
  {
    id: 'soldier',
    name: '士兵',
    bonusSkills: ['athletics', 'intimidation'],
    gold: 10,
    flavor: '身经百战，纪律严明。',
    defaultPersonality: '言简意赅，面对危机总是冷静评估战术。',
    defaultIdeal: '绝不抛下并肩作战的同伴。',
    defaultBond: '我仍佩戴着老兵团幸存者留下的青铜徽章。',
    defaultFlaw: '对曾经的败仗心存执念，难以释怀。',
  },
];

export const SCENARIOS: ScenarioBlueprint[] = [
  {
    id: 'whispering-ruins',
    title: '微光森林的失落星坛',
    location: '微光森林 · 苔藓石阶',
    sceneTheme: 'forest_ruins',
    tagline: '古老精灵遗迹深夜亮起淡金符文，失踪商队的线索直指地底星坛。',
    openingPrompt:
      '暮色笼罩微光森林，你沿着商队遗落的青铜徽章一路追踪，来到一座半淹没在藤蔓中的古老精灵石阶前。潮湿的空气里飘来铁锈与臭氧的味道，石阶上的淡金符文正随地底隐约传来的低沉嗡鸣微微明灭。灌木阴影里似乎有人影闪动，而前方的星纹拱门正静静敞开。你决定如何展开这场冒险？',
    initialMapNodes: [
      {
        id: 'node_steps',
        name: '苔藓石阶',
        x: 18,
        y: 72,
        status: 'current',
        kind: 'start',
        description: '精灵遗迹的外围入口，散落着失踪商队的青铜徽章。',
        sceneTheme: 'forest_ruins',
        connectedTo: ['node_cart', 'node_atrium'],
      },
      {
        id: 'node_cart',
        name: '倾覆马车',
        x: 24,
        y: 34,
        status: 'discovered',
        kind: 'npc',
        description: '林间灌木后藏着一辆被劫掠的商队马车，似有幸存者。',
        sceneTheme: 'forest_ruins',
        connectedTo: ['node_steps', 'node_atrium'],
      },
      {
        id: 'node_atrium',
        name: '星纹前庭',
        x: 50,
        y: 54,
        status: 'discovered',
        kind: 'explore',
        description: '刻满上古星轨的半塌穹顶大厅，通向密文书库与青铜兵营。',
        sceneTheme: 'forest_ruins',
        connectedTo: ['node_steps', 'node_cart', 'node_library', 'node_barracks'],
      },
      {
        id: 'node_library',
        name: '密文书库',
        x: 68,
        y: 25,
        status: 'locked',
        kind: 'mystery',
        description: '尘封千年的星象典籍室，传闻藏着解除星坛护盾的秘法。',
        sceneTheme: 'dungeon_sanctum',
        connectedTo: ['node_atrium', 'node_sanctum'],
      },
      {
        id: 'node_barracks',
        name: '青铜兵营',
        x: 70,
        y: 78,
        status: 'locked',
        kind: 'combat',
        description: '古代遗迹构装哨兵巡逻之处，也封存着附魔军械。',
        sceneTheme: 'dungeon_sanctum',
        connectedTo: ['node_atrium', 'node_sanctum'],
      },
      {
        id: 'node_sanctum',
        name: '失落星坛',
        x: 88,
        y: 50,
        status: 'locked',
        kind: 'boss',
        description: '地底最深处的古代星坛核心，异常魔力波动的源头。',
        sceneTheme: 'dungeon_sanctum',
        connectedTo: ['node_library', 'node_barracks'],
      },
    ],
    initialQuests: [
      {
        id: 'q_caravan',
        title: '失踪的青铜商队',
        objective: '追踪线索查明商队失踪真相，并探查微光森林地底星坛的异动。',
        status: 'active',
      },
    ],
    initialNpcs: [
      {
        id: 'npc_caravan_master',
        name: '银铃商队',
        role: '失踪委托方',
        attitude: 'friendly',
        affinity: 20,
        note: '三日前进入微光森林后音讯全无。',
      },
    ],
  },
  {
    id: 'harbor-tavern',
    title: '灰锚港的午夜委托',
    location: '灰锚港 · 断桅酒馆',
    sceneTheme: 'harbor_tavern',
    tagline: '暴雨夜的港口酒馆，戴兜帽的信使将封蜡密信拍在你的桌上。',
    openingPrompt:
      '咸湿的海风拍打着断桅酒馆的木窗，壁炉里的松木噼啪作响。一名浑身湿透的半精灵快步走近，将一枚盖着鸦羽火漆的信封压在你的杯垫下，低声说：“子夜钟响前，别相信穿红斗篷的人，三号码头有大事发生。”说完便转身消失在暴雨中。吧台后的老酒保正朝你投来意味深长的目光。你打算怎么做？',
    initialMapNodes: [
      {
        id: 'node_tavern',
        name: '断桅酒馆',
        x: 16,
        y: 62,
        status: 'current',
        kind: 'start',
        description: '暴雨夜人声鼎沸的港口酒馆，暗藏无数线人与耳目。',
        sceneTheme: 'harbor_tavern',
        connectedTo: ['node_alley', 'node_warehouse'],
      },
      {
        id: 'node_alley',
        name: '雾港暗巷',
        x: 42,
        y: 30,
        status: 'discovered',
        kind: 'explore',
        description: '通往码头的隐蔽石板巷道，常有红斗篷耳目出没。',
        sceneTheme: 'harbor_tavern',
        connectedTo: ['node_tavern', 'node_pier'],
      },
      {
        id: 'node_warehouse',
        name: '港务货栈',
        x: 46,
        y: 76,
        status: 'discovered',
        kind: 'mystery',
        description: '存放航运账本与封箱货物的仓库，戒备森严。',
        sceneTheme: 'harbor_tavern',
        connectedTo: ['node_tavern', 'node_pier'],
      },
      {
        id: 'node_pier',
        name: '三号码头·黑帆船',
        x: 70,
        y: 54,
        status: 'locked',
        kind: 'combat',
        description: '停泊着神秘黑帆货船的泊位，子夜交货就在这里。',
        sceneTheme: 'harbor_tavern',
        connectedTo: ['node_alley', 'node_warehouse', 'node_clocktower'],
      },
      {
        id: 'node_clocktower',
        name: '港务钟楼',
        x: 88,
        y: 36,
        status: 'locked',
        kind: 'boss',
        description: '俯瞰整座灰锚港的石砌钟楼，幕后黑手的最终汇合点。',
        sceneTheme: 'dungeon_sanctum',
        connectedTo: ['node_pier'],
      },
    ],
    initialQuests: [
      {
        id: 'q_redcloak',
        title: '鸦羽密信与红斗篷',
        objective: '在子夜钟响前调查三号码头的秘密交易，揭开红斗篷的阴谋。',
        status: 'active',
      },
    ],
    initialNpcs: [
      {
        id: 'npc_bob',
        name: '老鲍勃',
        role: '断桅酒馆酒保',
        attitude: 'neutral',
        affinity: 10,
        note: '消息灵通，似乎认得刚才的半精灵信使。',
      },
    ],
  },
  {
    id: 'frost-monastery',
    title: '霜脊修道院的沉默钟声',
    location: '霜脊山道 · 冰封山门',
    sceneTheme: 'frost_monastery',
    tagline: '大雪封山的古修道院三日无人应答，唯有钟楼在无风时自行敲响。',
    openingPrompt:
      '凛冽的寒风卷起雪雾，你终于登上霜脊修道院的石桥。厚重的橡木山门虚掩着，门环结着厚厚冰霜，院内一片死寂，只有雪地里留着一串通向地下藏书室的新鲜脚印。就在此刻，高耸的冰封钟楼顶层突然在无风的暮色中发出了一声沉重而诡异的钟鸣。你的下一步行动是？',
    initialMapNodes: [
      {
        id: 'node_gate',
        name: '冰封山门',
        x: 16,
        y: 66,
        status: 'current',
        kind: 'start',
        description: '霜脊山巅的石桥与橡木山门，雪地上留有新鲜脚印。',
        sceneTheme: 'frost_monastery',
        connectedTo: ['node_chapel', 'node_cloister'],
      },
      {
        id: 'node_chapel',
        name: '寒霜礼拜堂',
        x: 42,
        y: 34,
        status: 'discovered',
        kind: 'npc',
        description: '彩窗覆雪的礼拜堂，忏悔室里似乎藏着幸存修士。',
        sceneTheme: 'frost_monastery',
        connectedTo: ['node_gate', 'node_crypt'],
      },
      {
        id: 'node_cloister',
        name: '冰封守望廊',
        x: 46,
        y: 76,
        status: 'discovered',
        kind: 'combat',
        description: '结满冰棱的修道院回廊，阴影中回荡着骨甲摩擦声。',
        sceneTheme: 'frost_monastery',
        connectedTo: ['node_gate', 'node_crypt'],
      },
      {
        id: 'node_crypt',
        name: '地下藏书室',
        x: 68,
        y: 54,
        status: 'locked',
        kind: 'mystery',
        description: '珍藏三百年前封印手稿与《镇钟圣典》的密室。',
        sceneTheme: 'dungeon_sanctum',
        connectedTo: ['node_chapel', 'node_cloister', 'node_belltower'],
      },
      {
        id: 'node_belltower',
        name: '钟楼之巅',
        x: 88,
        y: 32,
        status: 'locked',
        kind: 'boss',
        description: '黑冰缠绕的古老青铜圣钟所在，凛冬异变的中心。',
        sceneTheme: 'frost_monastery',
        connectedTo: ['node_crypt'],
      },
    ],
    initialQuests: [
      {
        id: 'q_bell',
        title: '无风自鸣的古钟',
        objective: '探查霜脊修道院失联之谜，查明古钟异响的原因并平息寒潮。',
        status: 'active',
      },
    ],
    initialNpcs: [
      {
        id: 'npc_abbot',
        name: '老院长',
        role: '霜脊修道院院长',
        attitude: 'friendly',
        affinity: 15,
        note: '传闻三日前独自进入了地下藏书室。',
      },
    ],
  },
];

export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];

export const POINT_BUY_BUDGET = 27;

export const POINT_BUY_COSTS: Record<number, number> = {
  8: 0,
  9: 1,
  10: 2,
  11: 3,
  12: 4,
  13: 5,
  14: 7,
  15: 9,
};

export function getPointBuySpent(abilities: AbilityScores): number {
  return ABILITY_KEYS.reduce((sum, key) => {
    const val = Math.min(15, Math.max(8, abilities[key]));
    return sum + (POINT_BUY_COSTS[val] ?? 0);
  }, 0);
}

export const PROVIDER_PRESETS: Record<
  DMProviderPreset,
  { label: string; baseUrl: string; defaultModel: string; hint: string }
> = {
  deepseek: {
    label: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
    hint: '中文叙事极佳、性价比高',
  },
  openai: {
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    hint: '指令遵循精准，同 Key 可直接启用动态生图',
  },
  qwen: {
    label: '通义千问 (DashScope)',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    defaultModel: 'qwen-plus',
    hint: '国内直连稳定，中文奇幻文风自然',
  },
  gemini: {
    label: 'Google Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-2.5-flash',
    hint: '超长上下文记忆，同 Key 支持生图',
  },
  openrouter: {
    label: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'openai/gpt-4o-mini',
    hint: '一站式聚合 Claude / GPT / DeepSeek 等模型',
  },
  custom: {
    label: '自定义 OpenAI 兼容',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    hint: '任意兼容 /chat/completions 的中转或本地接口',
  },
};

export const LEVEL_XP_THRESHOLDS = [0, 300, 900, 2700, 6500, 14000];

export function getXpForNextLevel(level: number): number {
  return LEVEL_XP_THRESHOLDS[Math.min(level, LEVEL_XP_THRESHOLDS.length - 1)] ?? 14000;
}

export function canCharacterLevelUp(character: CharacterSheet): boolean {
  return character.level < 5 && character.xp >= getXpForNextLevel(character.level);
}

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

/**
 * Rolls any standard D&D dice expression like "1d8+3", "2d6", "3d4+3".
 * Doubles the number of dice on a critical hit!
 */
export function rollDiceExpression(
  expression: string,
  options?: { isCrit?: boolean; extraBonus?: number; label?: string; outcome?: DiceRollRecord['outcome'] }
): DiceRollRecord {
  const cleaned = expression.replace(/\s+/g, '').toLowerCase();
  const match = cleaned.match(/^(\d+)d(\d+)([+-]\d+)?$/);
  const rawCount = match ? parseInt(match[1], 10) : 1;
  const sides = match ? parseInt(match[2], 10) : 6;
  const exprMod = match && match[3] ? parseInt(match[3], 10) : 0;

  const diceCount = options?.isCrit ? rawCount * 2 : rawCount;
  const rolls: number[] = [];
  for (let i = 0; i < Math.min(20, Math.max(1, diceCount)); i++) {
    rolls.push(rollDie(sides));
  }
  const diceSum = rolls.reduce((a, b) => a + b, 0);
  const modifier = exprMod + (options?.extraBonus ?? 0);
  const total = Math.max(1, diceSum + modifier);

  return {
    dieType: sides,
    expression: `${diceCount}d${sides}${modifier !== 0 ? formatModifier(modifier) : ''}`,
    rolls,
    chosenRoll: diceSum,
    modifier,
    total,
    mode: 'normal',
    label: options?.label ?? `掷骰 ${expression}`,
    outcome: options?.outcome ?? 'damage',
    breakdown: {
      baseDie: `${diceCount}d${sides}`,
      rolls,
      chosenRoll: diceSum,
      extraBonus: modifier,
    },
  };
}

export function executeDiceCheck(params: {
  label: string;
  modifier: number;
  mode: RollMode;
  dc?: number;
  dieType?: number;
  abilityMod?: number;
  abilityLabel?: string;
  profBonus?: number;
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
    breakdown: {
      baseDie: `1d${dieType}`,
      rolls,
      chosenRoll,
      abilityMod: params.abilityMod,
      abilityLabel: params.abilityLabel,
      profBonus: params.profBonus,
    },
  };
}

export function applyLevelUp(character: CharacterSheet): {
  updated: CharacterSheet;
  hpGain: number;
  hitDieRoll: number;
} {
  const nextLevel = Math.min(20, character.level + 1);
  const conMod = getAbilityModifier(character.abilities.CON);
  const hitDieRoll = Math.max(Math.ceil(character.hitDie / 2) + 1, rollDie(character.hitDie));
  const hpGain = Math.max(2, hitDieRoll + conMod);

  const nextSlots: Record<string, SpellSlotPool> = {};
  for (const [lvl, pool] of Object.entries(character.spellSlots)) {
    nextSlots[lvl] = {
      max: lvl === '1' ? Math.min(4, pool.max + 1) : pool.max,
      used: 0,
    };
  }
  if (nextLevel >= 3 && Object.keys(nextSlots).length > 0 && !nextSlots['2']) {
    nextSlots['2'] = { max: 2, used: 0 };
  }

  const nextFeatures = character.classFeatures.map((f) => ({
    ...f,
    usesRemaining: f.maxUses,
  }));

  return {
    hitDieRoll,
    hpGain,
    updated: {
      ...character,
      level: nextLevel,
      maxHp: character.maxHp + hpGain,
      hp: character.maxHp + hpGain,
      hitDiceRemaining: nextLevel,
      spellSlots: nextSlots,
      classFeatures: nextFeatures,
    },
  };
}

export function buildCharacterSheet(input: {
  name: string;
  raceId: string;
  subraceId: string;
  classId: string;
  backgroundId: string;
  alignment: string;
  baseAbilities: AbilityScores;
  selectedSkills: SkillKey[];
  selectedCantripIds: string[];
  selectedSpellIds: string[];
  loadoutId: string;
  portraitUrl: string;
  personality: string;
  ideal: string;
  bond: string;
  flaw: string;
  notes: string;
}): CharacterSheet {
  const race = RACES.find((r) => r.id === input.raceId) ?? RACES[0];
  const subrace = race.subraces.find((s) => s.id === input.subraceId) ?? race.subraces[0];
  const cls = CLASSES.find((c) => c.id === input.classId) ?? CLASSES[0];
  const bg = BACKGROUNDS.find((b) => b.id === input.backgroundId) ?? BACKGROUNDS[0];
  const loadout = cls.loadouts.find((l) => l.id === input.loadoutId) ?? cls.loadouts[0];

  const abilities: AbilityScores = {
    STR: Math.min(20, input.baseAbilities.STR + (race.bonuses.STR ?? 0) + (subrace.bonuses.STR ?? 0)),
    DEX: Math.min(20, input.baseAbilities.DEX + (race.bonuses.DEX ?? 0) + (subrace.bonuses.DEX ?? 0)),
    CON: Math.min(20, input.baseAbilities.CON + (race.bonuses.CON ?? 0) + (subrace.bonuses.CON ?? 0)),
    INT: Math.min(20, input.baseAbilities.INT + (race.bonuses.INT ?? 0) + (subrace.bonuses.INT ?? 0)),
    WIS: Math.min(20, input.baseAbilities.WIS + (race.bonuses.WIS ?? 0) + (subrace.bonuses.WIS ?? 0)),
    CHA: Math.min(20, input.baseAbilities.CHA + (race.bonuses.CHA ?? 0) + (subrace.bonuses.CHA ?? 0)),
  };

  const conMod = getAbilityModifier(abilities.CON);
  const dexMod = getAbilityModifier(abilities.DEX);
  const hillDwarfBonus = subrace.id === 'hill_dwarf' ? 1 : 0;
  const maxHp = Math.max(6, cls.hitDie + conMod + hillDwarfBonus);

  // Heavy armor (chainmail) uses flat AC; light/medium armor adds capped DEX
  const ac =
    cls.id === 'fighter'
      ? loadout.armorAc
      : Math.max(10, loadout.armorAc + Math.min(2, Math.max(0, dexMod)));

  const proficientSkills = Array.from(
    new Set<SkillKey>([...bg.bonusSkills, ...input.selectedSkills])
  );

  const chosenCantrips = cls.availableCantrips.filter((s) =>
    input.selectedCantripIds.includes(s.id)
  );
  const chosenSpells = cls.availableLevel1Spells.filter((s) =>
    input.selectedSpellIds.includes(s.id)
  );

  const spells: SpellEntry[] = [
    ...(chosenCantrips.length > 0 ? chosenCantrips : cls.availableCantrips.slice(0, 2)),
    ...(chosenSpells.length > 0 ? chosenSpells : cls.availableLevel1Spells.slice(0, 2)),
  ];

  const spellSlots: Record<string, SpellSlotPool> = {};
  for (const [lvl, pool] of Object.entries(cls.startingSpellSlots)) {
    spellSlots[lvl] = { ...pool };
  }

  const inventory: InventoryItem[] = [
    {
      id: `wpn_${loadout.id}`,
      name: loadout.weapon.name,
      qty: 1,
      category: 'weapon',
      description: `${loadout.weapon.damageDice} ${loadout.weapon.damageType}伤害`,
    },
    {
      id: `arm_${loadout.id}`,
      name: loadout.armorName,
      qty: 1,
      category: 'armor',
      description: `提供护甲防御 AC ${ac}`,
    },
    ...cls.startingItems.map((it) => ({ ...it })),
  ];

  return {
    name: input.name.trim() || '无名旅者',
    race: race.name,
    subrace: subrace.name,
    classId: cls.id,
    className: cls.name,
    background: bg.name,
    alignment: input.alignment || '中立善良',
    portraitUrl: input.portraitUrl || CLASS_PORTRAIT_MAP[cls.id] || '/art/portrait_fighter.jpg',
    level: 1,
    xp: 0,
    hp: maxHp,
    maxHp,
    tempHp: 0,
    ac,
    speed: race.speed,
    hitDie: cls.hitDie,
    hitDiceRemaining: 1,
    gold: bg.gold,
    abilities,
    savingThrows: [...cls.savingThrows],
    proficientSkills,
    classFeatures: cls.features.map((f) => ({ ...f })),
    spells,
    spellSlots,
    equippedWeapon: { ...loadout.weapon },
    inventory,
    personality: input.personality.trim() || bg.defaultPersonality,
    ideal: input.ideal.trim() || bg.defaultIdeal,
    bond: input.bond.trim() || bg.defaultBond,
    flaw: input.flaw.trim() || bg.defaultFlaw,
    notes: input.notes.trim(),
  };
}
