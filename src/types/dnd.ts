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

export interface CharacterSheet {
  name: string;
  race: string;
  className: string;
  background: string;
  alignment: string;
  level: number;
  xp: number;
  hp: number;
  maxHp: number;
  ac: number;
  speed: number;
  gold: number;
  abilities: AbilityScores;
  proficientSkills: SkillKey[];
  inventory: string[];
  notes: string;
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

export interface DiceRollRecord {
  dieType: number;
  rolls: number[];
  chosenRoll: number;
  modifier: number;
  total: number;
  mode: RollMode;
  dc?: number;
  label: string;
  outcome?: 'crit_success' | 'success' | 'failure' | 'crit_failure' | 'free';
}

export interface StateUpdateSummary {
  hpDelta?: number;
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
  status: 'active' | 'completed';
  character: CharacterSheet;
  pendingCheck: PendingCheck | null;
  suggestedActions: string[];
  messages: CampaignMessage[];
  createdAt: number;
  updatedAt: number;
}

export type DMProviderPreset = 'deepseek' | 'openai' | 'qwen' | 'openrouter' | 'custom';

export interface UserSettings {
  ownerId: string;
  mode: 'demo' | 'openai-compatible';
  preset: DMProviderPreset;
  baseUrl: string;
  model: string;
  apiKey?: string;
  updatedAt: number;
}

export interface DMResponsePayload {
  narrative: string;
  location?: string;
  pendingCheck: PendingCheck | null;
  stateUpdates?: StateUpdateSummary | null;
  suggestedActions: string[];
}
