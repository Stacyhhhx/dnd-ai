export type AbilityKey = 'STR' | 'DEX' | 'CON' | 'INT' | 'WIS' | 'CHA';

export type AbilityScores = Record<AbilityKey, number>;

export type SkillKey =
  | 'athletics'
  | 'acrobatics'
  | 'sleight_of_hand'
  | 'stealth'
  | 'arcana'
  | 'history'
  | 'investigation'
  | 'nature'
  | 'religion'
  | 'animal_handling'
  | 'insight'
  | 'medicine'
  | 'perception'
  | 'survival'
  | 'deception'
  | 'intimidation'
  | 'performance'
  | 'persuasion';

export type RollMode = 'normal' | 'advantage' | 'disadvantage';

export type SceneTheme =
  | 'forest_ruins'
  | 'harbor_tavern'
  | 'frost_monastery'
  | 'dungeon_sanctum';

export interface ClassFeature {
  id: string;
  name: string;
  description: string;
  maxUses: number; // 0 means passive/unlimited
  usesRemaining: number;
  recharge: 'short' | 'long' | 'passive';
  dice?: string;
  effectType?: 'heal' | 'damage' | 'buff' | 'utility';
}

export interface SpellEntry {
  id: string;
  name: string;
  level: number; // 0 = cantrip, 1 = 1st-level, 2 = 2nd-level
  school: string;
  dice?: string;
  effectType: 'damage' | 'heal' | 'buff' | 'utility';
  description: string;
}

export interface SpellSlotPool {
  max: number;
  used: number;
}

export interface WeaponEquip {
  name: string;
  attackAbility: AbilityKey;
  damageDice: string;
  damageType: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  qty: number;
  category: 'weapon' | 'armor' | 'potion' | 'quest' | 'gear';
  description?: string;
}

export interface CharacterSheet {
  name: string;
  race: string;
  subrace: string;
  classId: string;
  className: string;
  background: string;
  alignment: string;
  portraitUrl: string;
  level: number;
  xp: number;
  hp: number;
  maxHp: number;
  tempHp: number;
  ac: number;
  speed: number;
  hitDie: number;
  hitDiceRemaining: number;
  gold: number;
  abilities: AbilityScores;
  savingThrows: AbilityKey[];
  proficientSkills: SkillKey[];
  classFeatures: ClassFeature[];
  spells: SpellEntry[];
  spellSlots: Record<string, SpellSlotPool>;
  equippedWeapon: WeaponEquip;
  inventory: InventoryItem[];
  personality: string;
  ideal: string;
  bond: string;
  flaw: string;
  notes: string;
}

export interface MapNode {
  id: string;
  name: string;
  x: number; // 0..100 percentage coordinate in SVG canvas
  y: number; // 0..100 percentage coordinate in SVG canvas
  status: 'current' | 'visited' | 'discovered' | 'locked';
  kind: 'start' | 'explore' | 'npc' | 'combat' | 'boss' | 'mystery';
  description: string;
  sceneTheme: SceneTheme;
  connectedTo: string[];
}

export interface QuestItem {
  id: string;
  title: string;
  objective: string;
  status: 'active' | 'completed' | 'failed';
}

export interface NpcRecord {
  id: string;
  name: string;
  role: string;
  attitude: 'friendly' | 'neutral' | 'hostile';
  affinity: number; // -100 to 100
  note: string;
}

export interface EventMilestone {
  id: string;
  title: string;
  outcome: string;
  timestamp: number;
}

export interface ScenarioBlueprint {
  id: string;
  title: string;
  location: string;
  sceneTheme: SceneTheme;
  tagline: string;
  openingPrompt: string;
  initialMapNodes: MapNode[];
  initialQuests: QuestItem[];
  initialNpcs: NpcRecord[];
}

export interface CombatEnemy {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  ac: number;
  attackBonus: number;
  damageDice: string;
  initiative: number;
  status?: string;
  description?: string;
}

export interface TurnOrderUnit {
  id: string;
  name: string;
  isPlayer: boolean;
  initiative: number;
}

export interface CombatState {
  active: boolean;
  round: number;
  turnOrder: TurnOrderUnit[];
  activeTurnIndex: number;
  enemies: CombatEnemy[];
}

export interface PendingCheck {
  id: string;
  label: string;
  ability: AbilityKey;
  skill?: SkillKey | null;
  dc: number;
  reason: string;
  mode: RollMode;
}

export interface DiceRollBreakdown {
  baseDie: string;
  rolls: number[];
  chosenRoll: number;
  abilityMod?: number;
  abilityLabel?: string;
  profBonus?: number;
  extraBonus?: number;
}

export interface DiceRollRecord {
  dieType: number;
  expression?: string;
  rolls: number[];
  chosenRoll: number;
  modifier: number;
  total: number;
  mode: RollMode;
  dc?: number;
  label: string;
  outcome?: 'crit_success' | 'success' | 'failure' | 'crit_failure' | 'free' | 'damage' | 'heal';
  breakdown?: DiceRollBreakdown;
}

export interface StateUpdateSummary {
  hpDelta?: number;
  tempHpDelta?: number;
  xpDelta?: number;
  goldDelta?: number;
  addItems?: string[];
  removeItems?: string[];
  location?: string;
}

export interface CampaignMessage {
  id: string;
  role: 'dm' | 'player' | 'system';
  content: string;
  createdAt: number;
  roll?: DiceRollRecord | null;
  stateUpdates?: StateUpdateSummary | null;
}

export interface Campaign {
  id: string;
  ownerId: string;
  title: string;
  scenario: string;
  location: string;
  sceneTheme: SceneTheme;
  sceneImageUrl: string;
  status: 'active' | 'completed';
  character: CharacterSheet;
  mapNodes: MapNode[];
  quests: QuestItem[];
  npcs: NpcRecord[];
  eventNodes: EventMilestone[];
  combat: CombatState | null;
  pendingCheck: PendingCheck | null;
  suggestedActions: string[];
  messages: CampaignMessage[];
  createdAt: number;
  updatedAt: number;
}

export type DMProviderPreset =
  | 'deepseek'
  | 'openai'
  | 'qwen'
  | 'gemini'
  | 'openrouter'
  | 'custom';

export type ImageProviderMode = 'preset' | 'openai' | 'gemini';

export interface UserSettings {
  ownerId: string;
  preset: DMProviderPreset;
  baseUrl: string;
  model: string;
  apiKey?: string;
  imageProvider: ImageProviderMode;
  imageApiKey?: string;
  imageModel?: string;
  updatedAt: number;
}

export interface WorldUpdatesPayload {
  moveToNodeId?: string;
  unlockNodes?: Array<{
    id: string;
    name: string;
    kind?: MapNode['kind'];
    description: string;
    connectFromId?: string;
    sceneTheme?: SceneTheme;
  }>;
  questUpdates?: Array<{
    id?: string;
    title: string;
    objective: string;
    status: 'active' | 'completed' | 'failed';
  }>;
  npcUpdates?: Array<{
    id?: string;
    name: string;
    role: string;
    attitude: 'friendly' | 'neutral' | 'hostile';
    affinityDelta?: number;
    note: string;
  }>;
  eventNode?: {
    title: string;
    outcome: string;
  } | null;
}

export interface CombatTriggerPayload {
  startCombat?: boolean;
  endCombat?: boolean;
  enemies?: Array<{
    id?: string;
    name: string;
    hp: number;
    maxHp?: number;
    ac: number;
    attackBonus?: number;
    damageDice?: string;
    status?: string;
    description?: string;
  }>;
  enemyActionNarration?: string;
  playerDamageTaken?: number;
}

export interface DMResponsePayload {
  narrative: string;
  location?: string;
  sceneTheme?: SceneTheme;
  sceneImagePrompt?: string;
  pendingCheck: PendingCheck | null;
  stateUpdates?: StateUpdateSummary | null;
  worldUpdates?: WorldUpdatesPayload | null;
  combatTrigger?: CombatTriggerPayload | null;
  suggestedActions: string[];
}
