'use client';

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '@/lib/firebase';
import {
  CLASS_PORTRAIT_MAP,
  CLASSES,
  SCENE_ART_MAP,
  SCENARIOS,
} from '@/lib/dnd-rules';
import type {
  Campaign,
  CharacterSheet,
  InventoryItem,
  SceneTheme,
  UserSettings,
} from '@/types/dnd';

export const DEFAULT_USER_SETTINGS: Omit<UserSettings, 'ownerId' | 'updatedAt'> = {
  preset: 'deepseek',
  baseUrl: 'https://api.deepseek.com/v1',
  model: 'deepseek-chat',
  apiKey: '',
  imageProvider: 'preset',
  imageApiKey: '',
  imageModel: 'dall-e-3',
};

function normalizeCharacter(raw: Partial<CharacterSheet>): CharacterSheet {
  const matchedClass =
    CLASSES.find((c) => c.id === raw.classId || c.name === raw.className) ?? CLASSES[0];
  const rawInv = Array.isArray(raw.inventory) ? raw.inventory : [];
  const inventory: InventoryItem[] = rawInv.map((item: unknown, idx: number) => {
    if (typeof item === 'string') {
      const isPotion = item.includes('药水') || item.includes('药剂');
      return {
        id: `legacy_${idx}`,
        name: item,
        qty: 1,
        category: isPotion ? 'potion' : 'gear',
      };
    }
    const obj = item as Partial<InventoryItem>;
    return {
      id: obj.id || `item_${idx}`,
      name: obj.name || '未知物品',
      qty: typeof obj.qty === 'number' ? obj.qty : 1,
      category: obj.category || 'gear',
      description: obj.description || '',
    };
  });

  return {
    name: raw.name || '无名旅者',
    race: raw.race || '人类',
    subrace: raw.subrace || '标准',
    classId: raw.classId || matchedClass.id,
    className: raw.className || matchedClass.name,
    background: raw.background || '学者',
    alignment: raw.alignment || '中立善良',
    portraitUrl: raw.portraitUrl || CLASS_PORTRAIT_MAP[matchedClass.id] || '/art/portrait_fighter.jpg',
    level: raw.level ?? 1,
    xp: raw.xp ?? 0,
    hp: raw.hp ?? 10,
    maxHp: raw.maxHp ?? 10,
    tempHp: raw.tempHp ?? 0,
    ac: raw.ac ?? 14,
    speed: raw.speed ?? 30,
    hitDie: raw.hitDie ?? matchedClass.hitDie,
    hitDiceRemaining: raw.hitDiceRemaining ?? (raw.level ?? 1),
    gold: raw.gold ?? 10,
    abilities: raw.abilities ?? { STR: 12, DEX: 12, CON: 12, INT: 12, WIS: 12, CHA: 12 },
    savingThrows: raw.savingThrows ?? [...matchedClass.savingThrows],
    proficientSkills: raw.proficientSkills ?? [],
    classFeatures: raw.classFeatures ?? matchedClass.features.map((f) => ({ ...f })),
    spells: raw.spells ?? [...matchedClass.availableCantrips.slice(0, 2), ...matchedClass.availableLevel1Spells.slice(0, 2)],
    spellSlots: raw.spellSlots ?? { ...matchedClass.startingSpellSlots },
    equippedWeapon: raw.equippedWeapon ?? { ...matchedClass.loadouts[0].weapon },
    inventory,
    personality: raw.personality || '',
    ideal: raw.ideal || '',
    bond: raw.bond || '',
    flaw: raw.flaw || '',
    notes: raw.notes || '',
  };
}

function normalizeCampaign(id: string, raw: Record<string, unknown>): Campaign {
  const scenarioTitle = String(raw.scenario || SCENARIOS[0].title);
  const matchedScenario =
    SCENARIOS.find((s) => scenarioTitle.includes(s.title.slice(0, 4))) ?? SCENARIOS[0];
  const sceneTheme = (raw.sceneTheme as SceneTheme) || matchedScenario.sceneTheme;

  return {
    id,
    ownerId: String(raw.ownerId || ''),
    title: String(raw.title || '未命名冒险'),
    scenario: scenarioTitle,
    location: String(raw.location || matchedScenario.location),
    sceneTheme,
    sceneImageUrl: String(raw.sceneImageUrl || SCENE_ART_MAP[sceneTheme]),
    status: raw.status === 'completed' ? 'completed' : 'active',
    character: normalizeCharacter((raw.character as Partial<CharacterSheet>) || {}),
    mapNodes: Array.isArray(raw.mapNodes) && raw.mapNodes.length > 0
      ? (raw.mapNodes as Campaign['mapNodes'])
      : matchedScenario.initialMapNodes.map((n) => ({ ...n })),
    quests: Array.isArray(raw.quests)
      ? (raw.quests as Campaign['quests'])
      : matchedScenario.initialQuests.map((q) => ({ ...q })),
    npcs: Array.isArray(raw.npcs)
      ? (raw.npcs as Campaign['npcs'])
      : matchedScenario.initialNpcs.map((n) => ({ ...n })),
    eventNodes: Array.isArray(raw.eventNodes) ? (raw.eventNodes as Campaign['eventNodes']) : [],
    combat: (raw.combat as Campaign['combat']) ?? null,
    pendingCheck: (raw.pendingCheck as Campaign['pendingCheck']) ?? null,
    suggestedActions: Array.isArray(raw.suggestedActions)
      ? (raw.suggestedActions as string[])
      : [],
    messages: Array.isArray(raw.messages) ? (raw.messages as Campaign['messages']) : [],
    createdAt: Number(raw.createdAt) || Date.now(),
    updatedAt: Number(raw.updatedAt) || Date.now(),
  };
}

/**
 * Keeps stored image URLs safe for Firestore (never persisting multi-megabyte data URIs).
 */
function sanitizeStoredImageUrl(url: string, fallback: string): string {
  if (!url) return fallback;
  if (url.startsWith('/art/') || url.startsWith('https://')) {
    return url.slice(0, 1024);
  }
  return fallback;
}

export function subscribeUserCampaigns(
  uid: string,
  onData: (campaigns: Campaign[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'campaigns'), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: Campaign[] = snapshot.docs.map((d) =>
        normalizeCampaign(d.id, d.data() as Record<string, unknown>)
      );
      items.sort((a, b) => b.updatedAt - a.updatedAt);
      onData(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'campaigns');
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    }
  );
}

export async function createCampaignDoc(
  campaign: Omit<Campaign, 'id' | 'ownerId'>
): Promise<Campaign> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('请先登录后再保存冒险存档。');
  }

  const ref = doc(collection(db, 'campaigns'));
  const safePortrait = sanitizeStoredImageUrl(
    campaign.character.portraitUrl,
    CLASS_PORTRAIT_MAP[campaign.character.classId] || '/art/portrait_fighter.jpg'
  );
  const safeScene = sanitizeStoredImageUrl(
    campaign.sceneImageUrl,
    SCENE_ART_MAP[campaign.sceneTheme] || '/art/scene_forest_ruins.jpg'
  );

  const payload: Omit<Campaign, 'id'> = {
    ...campaign,
    ownerId: user.uid,
    sceneImageUrl: safeScene,
    character: {
      ...campaign.character,
      portraitUrl: safePortrait,
    },
  };

  try {
    await setDoc(ref, payload);
    return { ...payload, id: ref.id };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `campaigns/${ref.id}`);
  }
}

export async function updateCampaignDoc(
  campaignId: string,
  patch: Partial<Omit<Campaign, 'id' | 'ownerId' | 'createdAt'>>
): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('请先登录后再同步冒险进度。');
  }

  const safePatch: Record<string, unknown> = {
    ...patch,
    updatedAt: Date.now(),
  };

  if (typeof patch.sceneImageUrl === 'string') {
    safePatch.sceneImageUrl = sanitizeStoredImageUrl(
      patch.sceneImageUrl,
      SCENE_ART_MAP[patch.sceneTheme ?? 'forest_ruins']
    );
  }
  if (patch.character) {
    safePatch.character = {
      ...patch.character,
      portraitUrl: sanitizeStoredImageUrl(
        patch.character.portraitUrl,
        CLASS_PORTRAIT_MAP[patch.character.classId] || '/art/portrait_fighter.jpg'
      ),
    };
  }

  const ref = doc(db, 'campaigns', campaignId);
  try {
    await updateDoc(ref, safePatch);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `campaigns/${campaignId}`);
  }
}

export async function deleteCampaignDoc(campaignId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('请先登录后再删除存档。');
  }

  const ref = doc(db, 'campaigns', campaignId);
  try {
    await deleteDoc(ref);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `campaigns/${campaignId}`);
  }
}

export async function loadUserSettings(uid: string): Promise<UserSettings> {
  const ref = doc(db, 'userSettings', uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      return {
        ...DEFAULT_USER_SETTINGS,
        ownerId: uid,
        updatedAt: Date.now(),
      };
    }
    const raw = snap.data() as Partial<UserSettings>;
    return {
      ownerId: uid,
      preset: raw.preset ?? DEFAULT_USER_SETTINGS.preset,
      baseUrl: raw.baseUrl ?? DEFAULT_USER_SETTINGS.baseUrl,
      model: raw.model ?? DEFAULT_USER_SETTINGS.model,
      apiKey: raw.apiKey ?? '',
      imageProvider: raw.imageProvider ?? 'preset',
      imageApiKey: raw.imageApiKey ?? '',
      imageModel: raw.imageModel ?? 'dall-e-3',
      updatedAt: raw.updatedAt ?? Date.now(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `userSettings/${uid}`);
  }
}

export async function saveUserSettings(
  settings: Omit<UserSettings, 'ownerId' | 'updatedAt'>
): Promise<UserSettings> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('请先登录后再保存 AI DM 设置。');
  }

  const ref = doc(db, 'userSettings', user.uid);
  const payload: UserSettings = {
    ownerId: user.uid,
    preset: settings.preset,
    baseUrl: settings.baseUrl.trim().slice(0, 300),
    model: settings.model.trim().slice(0, 120),
    apiKey: (settings.apiKey ?? '').trim().slice(0, 512),
    imageProvider: settings.imageProvider || 'preset',
    imageApiKey: (settings.imageApiKey ?? '').trim().slice(0, 512),
    imageModel: (settings.imageModel ?? 'dall-e-3').trim().slice(0, 120),
    updatedAt: Date.now(),
  };

  try {
    await setDoc(ref, payload);
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `userSettings/${user.uid}`);
  }
}
