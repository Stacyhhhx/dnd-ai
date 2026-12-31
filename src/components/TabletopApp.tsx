'use client';

import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Dices,
  LogIn,
  LogOut,
  Plus,
  Settings,
  Trash2,
  BookOpen,
  ExternalLink,
  Heart,
  MapPin,
  Sparkles,
  KeyRound,
  Swords,
} from 'lucide-react';
import {
  auth,
  getStandaloneUrl,
  isEmbeddedIframe,
  signInWithGoogle,
  signOutUser,
} from '@/lib/firebase';
import {
  createCampaignDoc,
  DEFAULT_USER_SETTINGS,
  deleteCampaignDoc,
  loadUserSettings,
  saveUserSettings,
  subscribeUserCampaigns,
  updateCampaignDoc,
} from '@/lib/firestore-store';
import {
  applyLevelUp,
  getAbilityModifier,
  rollDie,
  SCENE_ART_MAP,
} from '@/lib/dnd-rules';
import { CharacterCreator } from '@/components/CharacterCreator';
import { GameTable } from '@/components/GameTable';
import { SettingsModal } from '@/components/SettingsModal';
import type {
  Campaign,
  CampaignMessage,
  CharacterSheet,
  CombatEnemy,
  CombatState,
  DiceRollRecord,
  DMResponsePayload,
  EventMilestone,
  InventoryItem,
  MapNode,
  NpcRecord,
  QuestItem,
  ScenarioBlueprint,
  SpellEntry,
  TurnOrderUnit,
  UserSettings,
} from '@/types/dnd';

type ViewMode = 'lobby' | 'create' | 'play';

export function TabletopApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [activeCampaignId, setActiveCampaignId] = useState<string | null>(null);
  const [view, setView] = useState<ViewMode>('lobby');

  const [settings, setSettings] = useState<Omit<UserSettings, 'ownerId' | 'updatedAt'>>(
    DEFAULT_USER_SETTINGS
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsBannerHint, setSettingsBannerHint] = useState<string | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [creatingCampaign, setCreatingCampaign] = useState(false);
  const [dmLoading, setDmLoading] = useState(false);
  const [dmError, setDmError] = useState<string | null>(null);
  const [generatingScene, setGeneratingScene] = useState(false);
  const [liveSceneCache, setLiveSceneCache] = useState<Record<string, string>>({});
  const [authNotice, setAuthNotice] = useState<{
    message: string;
    needsStandalone?: boolean;
  } | null>(null);

  const hasApiKey = Boolean(settings.apiKey?.trim());
  const effectiveImageKey = settings.imageApiKey?.trim() || settings.apiKey?.trim();
  const canGenerateImages = settings.imageProvider !== 'preset' && Boolean(effectiveImageKey);

  useEffect(() => {
    let unsubCampaigns: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (unsubCampaigns) {
        unsubCampaigns();
        unsubCampaigns = null;
      }

      if (!nextUser) {
        setCampaigns([]);
        setActiveCampaignId(null);
        setSettings(DEFAULT_USER_SETTINGS);
        return;
      }

      setAuthNotice(null);

      unsubCampaigns = subscribeUserCampaigns(
        nextUser.uid,
        (items) => setCampaigns(items),
        (err) => setDmError(`存档同步出错：${err.message}`)
      );

      loadUserSettings(nextUser.uid)
        .then((loaded) => {
          setSettings({
            preset: loaded.preset,
            baseUrl: loaded.baseUrl,
            model: loaded.model,
            apiKey: loaded.apiKey ?? '',
            imageProvider: loaded.imageProvider ?? 'preset',
            imageApiKey: loaded.imageApiKey ?? '',
            imageModel: loaded.imageModel ?? 'dall-e-3',
          });
        })
        .catch(() => {
          // Use default settings when doc does not exist yet
        });
    });

    return () => {
      unsubAuth();
      unsubCampaigns?.();
    };
  }, []);

  const ensureSignedIn = async (): Promise<boolean> => {
    if (auth.currentUser) return true;
    if (isEmbeddedIframe()) {
      setAuthNotice({
        message: '检测到当前处于内嵌预览窗口，请在独立浏览器标签页中打开以完成 Google 登录。',
        needsStandalone: true,
      });
    }
    const res = await signInWithGoogle();
    if (!res.success) {
      setAuthNotice({
        message: res.errorMessage || '请先完成 Google 登录以保存和同步你的跑团存档。',
        needsStandalone: res.needsStandaloneBrowser || isEmbeddedIframe(),
      });
      return false;
    }
    setAuthNotice(null);
    return true;
  };

  const openSettings = (hint?: string) => {
    setSettingsBannerHint(hint ?? null);
    setSettingsOpen(true);
  };

  const handleSaveSettings = async (
    next: Omit<UserSettings, 'ownerId' | 'updatedAt'>
  ) => {
    setSavingSettings(true);
    try {
      const ok = await ensureSignedIn();
      if (!ok) return;
      const saved = await saveUserSettings(next);
      setSettings({
        preset: saved.preset,
        baseUrl: saved.baseUrl,
        model: saved.model,
        apiKey: saved.apiKey ?? '',
        imageProvider: saved.imageProvider,
        imageApiKey: saved.imageApiKey ?? '',
        imageModel: saved.imageModel ?? 'dall-e-3',
      });
      setDmError(null);
    } finally {
      setSavingSettings(false);
    }
  };

  const handleStartNewWizard = () => {
    setView('create');
  };

  const handleCreateCampaign = async (payload: {
    character: CharacterSheet;
    scenario: ScenarioBlueprint;
    customOpening?: string;
    customTitle?: string;
  }) => {
    setCreatingCampaign(true);
    setDmError(null);
    try {
      const ok = await ensureSignedIn();
      if (!ok) return;

      const now = Date.now();
      const sc = payload.scenario;
      const titleText = payload.customTitle || sc.title;
      const openingText = payload.customOpening || sc.openingPrompt;

      const openingMessage: CampaignMessage = {
        id: `dm-open-${now}`,
        role: 'dm',
        content: openingText,
        createdAt: now,
      };

      const created = await createCampaignDoc({
        title: `${payload.character.name} · ${titleText}`,
        scenario: titleText,
        location: payload.customTitle ? '未知边境 · 启程之地' : sc.location,
        sceneTheme: sc.sceneTheme,
        sceneImageUrl: SCENE_ART_MAP[sc.sceneTheme],
        status: 'active',
        character: payload.character,
        mapNodes: sc.initialMapNodes.map((n) => ({ ...n })),
        quests: sc.initialQuests.map((q) => ({ ...q })),
        npcs: sc.initialNpcs.map((n) => ({ ...n })),
        eventNodes: [],
        combat: null,
        pendingCheck: null,
        suggestedActions: [
          '仔细观察四周环境，寻找隐藏线索',
          '向附近的知情者打听情报',
          '点亮火把，步入前方未知区域',
        ],
        messages: [openingMessage],
        createdAt: now,
        updatedAt: now,
      });

      setActiveCampaignId(created.id);
      setView('play');

      if (!hasApiKey) {
        openSettings(
          '角色卡与沙盘世界已创建！为了由真正的 AI 地下城主实时主持你的冒险，请先填入你的 DeepSeek / OpenAI / 通义千问 / Gemini API Key（支持一键测试连接）。'
        );
      }
    } catch (err) {
      setDmError(err instanceof Error ? err.message : '创建冒险失败，请重试。');
    } finally {
      setCreatingCampaign(false);
    }
  };

  const activeCampaign = campaigns.find((c) => c.id === activeCampaignId) ?? null;

  // Apply character stat/inventory updates returned by AI DM
  const applyCharacterUpdates = (
    character: CharacterSheet,
    updates?: DMResponsePayload['stateUpdates'],
    extraDamage?: number
  ): CharacterSheet => {
    const rawDelta = (updates?.hpDelta ?? 0) - (extraDamage ?? 0);
    let tempHp = Math.max(0, character.tempHp + (updates?.tempHpDelta ?? 0));
    let hp = character.hp;

    if (rawDelta < 0) {
      const dmg = Math.abs(rawDelta);
      const absorbed = Math.min(tempHp, dmg);
      tempHp -= absorbed;
      hp = Math.max(0, hp - (dmg - absorbed));
    } else if (rawDelta > 0) {
      hp = Math.min(character.maxHp, hp + rawDelta);
    }

    const nextXp = Math.max(0, character.xp + (updates?.xpDelta ?? 0));
    const nextGold = Math.max(0, character.gold + (updates?.goldDelta ?? 0));

    const inv: InventoryItem[] = character.inventory.map((i) => ({ ...i }));
    if (updates?.addItems?.length) {
      for (const name of updates.addItems) {
        const existing = inv.find((i) => i.name === name);
        if (existing) {
          existing.qty += 1;
        } else {
          const isPotion = name.includes('药水') || name.includes('药剂');
          inv.push({
            id: `item_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            name,
            qty: 1,
            category: isPotion ? 'potion' : 'gear',
          });
        }
      }
    }
    if (updates?.removeItems?.length) {
      for (const name of updates.removeItems) {
        const idx = inv.findIndex((i) => i.name === name);
        if (idx !== -1) {
          if (inv[idx].qty > 1) inv[idx].qty -= 1;
          else inv.splice(idx, 1);
        }
      }
    }

    return {
      ...character,
      hp,
      tempHp,
      xp: nextXp,
      gold: nextGold,
      inventory: inv.slice(0, 45),
    };
  };

  // Merge AI DM world updates into Sandbox Map, Quests, NPCs, Event Milestones
  const applyWorldUpdates = (
    campaign: Campaign,
    worldUpdates?: DMResponsePayload['worldUpdates']
  ): {
    mapNodes: MapNode[];
    quests: QuestItem[];
    npcs: NpcRecord[];
    eventNodes: EventMilestone[];
  } => {
    let mapNodes = campaign.mapNodes.map((n) => ({ ...n, connectedTo: [...n.connectedTo] }));
    let quests = campaign.quests.map((q) => ({ ...q }));
    let npcs = campaign.npcs.map((n) => ({ ...n }));
    let eventNodes = campaign.eventNodes.map((e) => ({ ...e }));

    if (!worldUpdates) {
      return { mapNodes, quests, npcs, eventNodes };
    }

    if (worldUpdates.moveToNodeId) {
      const target = mapNodes.find((n) => n.id === worldUpdates.moveToNodeId);
      if (target) {
        mapNodes = mapNodes.map((n) => {
          if (n.id === target.id) return { ...n, status: 'current' };
          if (n.status === 'current') return { ...n, status: 'visited' };
          // Auto-discover neighbors of newly entered node
          if (target.connectedTo.includes(n.id) && n.status === 'locked') {
            return { ...n, status: 'discovered' };
          }
          return n;
        });
      }
    }

    if (worldUpdates.unlockNodes?.length) {
      for (const u of worldUpdates.unlockNodes) {
        const existing = mapNodes.find((n) => n.id === u.id || n.name === u.name);
        if (existing) {
          if (existing.status === 'locked') existing.status = 'discovered';
          if (u.description) existing.description = u.description;
        } else if (mapNodes.length < 14) {
          const anchor =
            mapNodes.find((n) => n.id === u.connectFromId) ??
            mapNodes.find((n) => n.status === 'current') ??
            mapNodes[mapNodes.length - 1];
          const newX = Math.min(92, Math.max(12, (anchor?.x ?? 50) + (Math.random() > 0.5 ? 16 : -14)));
          const newY = Math.min(82, Math.max(18, (anchor?.y ?? 50) + (Math.random() > 0.5 ? 18 : -18)));
          const newNode: MapNode = {
            id: u.id,
            name: u.name,
            x: Math.round(newX),
            y: Math.round(newY),
            status: 'discovered',
            kind: u.kind || 'explore',
            description: u.description,
            sceneTheme: u.sceneTheme || campaign.sceneTheme,
            connectedTo: anchor ? [anchor.id] : [],
          };
          if (anchor && !anchor.connectedTo.includes(newNode.id)) {
            anchor.connectedTo.push(newNode.id);
          }
          mapNodes.push(newNode);
        }
      }
    }

    if (worldUpdates.questUpdates?.length) {
      for (const qu of worldUpdates.questUpdates) {
        const existing = quests.find(
          (q) => (qu.id && q.id === qu.id) || q.title === qu.title
        );
        if (existing) {
          existing.status = qu.status;
          if (qu.objective) existing.objective = qu.objective;
        } else if (quests.length < 12) {
          quests.push({
            id: qu.id || `q_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            title: qu.title,
            objective: qu.objective,
            status: qu.status,
          });
        }
      }
    }

    if (worldUpdates.npcUpdates?.length) {
      for (const nu of worldUpdates.npcUpdates) {
        const existing = npcs.find(
          (n) => (nu.id && n.id === nu.id) || n.name === nu.name
        );
        if (existing) {
          existing.attitude = nu.attitude;
          existing.affinity = Math.max(-100, Math.min(100, existing.affinity + (nu.affinityDelta ?? 0)));
          if (nu.note) existing.note = nu.note;
        } else if (npcs.length < 16) {
          npcs.push({
            id: nu.id || `npc_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            name: nu.name,
            role: nu.role,
            attitude: nu.attitude,
            affinity: Math.max(-100, Math.min(100, nu.affinityDelta ?? 0)),
            note: nu.note,
          });
        }
      }
    }

    if (worldUpdates.eventNode) {
      eventNodes = [
        ...eventNodes,
        {
          id: `ev_${Date.now()}`,
          title: worldUpdates.eventNode.title,
          outcome: worldUpdates.eventNode.outcome,
          timestamp: Date.now(),
        },
      ].slice(-30);
    }

    return { mapNodes, quests, npcs, eventNodes };
  };

  // Merge AI DM combat trigger into structured CombatState
  const applyCombatTrigger = (
    currentCombat: CombatState | null,
    character: CharacterSheet,
    trigger?: DMResponsePayload['combatTrigger']
  ): CombatState | null => {
    if (!trigger) return currentCombat;
    if (trigger.endCombat) return null;

    if (trigger.startCombat && trigger.enemies?.length) {
      const playerInit = rollDie(20) + getAbilityModifier(character.abilities.DEX);
      const enemies: CombatEnemy[] = trigger.enemies.map((e, idx) => ({
        id: e.id || `enemy_${Date.now()}_${idx}`,
        name: e.name,
        hp: e.hp,
        maxHp: e.maxHp ?? e.hp,
        ac: e.ac,
        attackBonus: e.attackBonus ?? 3,
        damageDice: e.damageDice ?? '1d6+2',
        initiative: rollDie(20) + 1,
        status: e.status,
        description: e.description,
      }));

      const turnOrder: TurnOrderUnit[] = [
        { id: 'player', name: character.name, isPlayer: true, initiative: playerInit },
        ...enemies.map((en) => ({
          id: en.id,
          name: en.name,
          isPlayer: false,
          initiative: en.initiative,
        })),
      ].sort((a, b) => b.initiative - a.initiative);

      return {
        active: true,
        round: 1,
        turnOrder,
        activeTurnIndex: Math.max(0, turnOrder.findIndex((u) => u.isPlayer)),
        enemies,
      };
    }

    if (currentCombat && currentCombat.active) {
      const allDead = currentCombat.enemies.every((e) => e.hp <= 0);
      if (allDead) return null;
      return {
        ...currentCombat,
        round: currentCombat.round + 1,
      };
    }

    return currentCombat;
  };

  const triggerLiveSceneImage = async (campaignId: string, prompt: string) => {
    if (!canGenerateImages || !effectiveImageKey) return;
    setGeneratingScene(true);
    try {
      const res = await fetch('/api/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          aspectRatio: '16:9',
          imageProvider: settings.imageProvider,
          apiKey: effectiveImageKey,
          model: settings.imageModel,
        }),
      });
      const data = (await res.json()) as { imageUrl?: string };
      if (res.ok && data.imageUrl) {
        setLiveSceneCache((prev) => ({ ...prev, [campaignId]: data.imageUrl! }));
      }
    } catch {
      // Keep preset scene image gracefully
    } finally {
      setGeneratingScene(false);
    }
  };

  const callDMAndSync = async (params: {
    campaign: Campaign;
    actionText: string;
    roll?: DiceRollRecord | null;
    prePatchedCharacter?: CharacterSheet;
    prePatchedCombat?: CombatState | null;
    prePatchedMapNodes?: MapNode[];
  }) => {
    const { campaign, actionText, roll } = params;
    if (!hasApiKey) {
      openSettings('请先配置你的 AI 模型 API Key 再向地下城主发送行动。');
      return;
    }

    setDmLoading(true);
    setDmError(null);

    const charBeforeDM = params.prePatchedCharacter ?? campaign.character;
    const combatBeforeDM =
      params.prePatchedCombat !== undefined ? params.prePatchedCombat : campaign.combat;
    const mapNodesBeforeDM = params.prePatchedMapNodes ?? campaign.mapNodes;

    const playerMsg: CampaignMessage = {
      id: `player-${Date.now()}`,
      role: 'player',
      content: actionText,
      createdAt: Date.now(),
      roll: roll ?? null,
    };

    const messagesWithPlayer = [...campaign.messages, playerMsg].slice(-120);

    try {
      await updateCampaignDoc(campaign.id, {
        character: charBeforeDM,
        combat: combatBeforeDM,
        mapNodes: mapNodesBeforeDM,
        messages: messagesWithPlayer,
        pendingCheck: roll ? null : campaign.pendingCheck,
      });

      const res = await fetch('/api/dm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          character: charBeforeDM,
          scenario: campaign.scenario,
          location: campaign.location,
          sceneTheme: campaign.sceneTheme,
          mapNodes: mapNodesBeforeDM,
          quests: campaign.quests,
          npcs: campaign.npcs,
          combat: combatBeforeDM,
          history: messagesWithPlayer,
          actionText,
          roll: roll ?? null,
          provider: {
            preset: settings.preset,
            baseUrl: settings.baseUrl,
            model: settings.model,
            apiKey: settings.apiKey,
          },
        }),
      });

      const data = (await res.json()) as DMResponsePayload & { error?: string; code?: string };
      if (!res.ok || data.error) {
        if (data.code === 'MISSING_API_KEY') {
          openSettings(data.error);
        }
        throw new Error(data.error || 'AI DM 响应异常，请检查模型设置。');
      }

      const enemyDmg = data.combatTrigger?.playerDamageTaken ?? 0;
      const updatedChar = applyCharacterUpdates(charBeforeDM, data.stateUpdates, enemyDmg);
      const nextWorld = applyWorldUpdates(
        { ...campaign, mapNodes: mapNodesBeforeDM },
        data.worldUpdates
      );
      const nextCombat = applyCombatTrigger(combatBeforeDM, updatedChar, data.combatTrigger);

      const nextTheme = data.sceneTheme || campaign.sceneTheme;
      const nextSceneUrl = SCENE_ART_MAP[nextTheme] || campaign.sceneImageUrl;

      const combinedNarrative = data.combatTrigger?.enemyActionNarration
        ? `${data.narrative}\n\n**【敌方回合】** ${data.combatTrigger.enemyActionNarration}`
        : data.narrative;

      const mergedStateUpdates =
        data.stateUpdates || enemyDmg > 0
          ? {
              ...(data.stateUpdates ?? {}),
              hpDelta: (data.stateUpdates?.hpDelta ?? 0) - enemyDmg,
            }
          : null;

      const dmMsg: CampaignMessage = {
        id: `dm-${Date.now()}`,
        role: 'dm',
        content: combinedNarrative,
        createdAt: Date.now(),
        stateUpdates: mergedStateUpdates,
      };

      await updateCampaignDoc(campaign.id, {
        character: updatedChar,
        location: data.location || campaign.location,
        sceneTheme: nextTheme,
        sceneImageUrl: nextSceneUrl,
        mapNodes: nextWorld.mapNodes,
        quests: nextWorld.quests,
        npcs: nextWorld.npcs,
        eventNodes: nextWorld.eventNodes,
        combat: nextCombat,
        pendingCheck: data.pendingCheck ?? null,
        suggestedActions: data.suggestedActions ?? [],
        messages: [...messagesWithPlayer, dmMsg].slice(-120),
      });

      if (data.sceneImagePrompt && canGenerateImages) {
        triggerLiveSceneImage(campaign.id, data.sceneImagePrompt);
      }
    } catch (err) {
      setDmError(err instanceof Error ? err.message : '与 AI DM 通信失败');
    } finally {
      setDmLoading(false);
    }
  };

  const handleSendPlayerAction = async (actionText: string, roll?: DiceRollRecord | null) => {
    if (!activeCampaign) return;
    await callDMAndSync({ campaign: activeCampaign, actionText, roll });
  };

  const handleTravelToNode = async (node: MapNode) => {
    if (!activeCampaign) return;
    const nextNodes = activeCampaign.mapNodes.map((n) => {
      if (n.id === node.id) return { ...n, status: 'current' as const };
      if (n.status === 'current') return { ...n, status: 'visited' as const };
      if (node.connectedTo.includes(n.id) && n.status === 'locked') {
        return { ...n, status: 'discovered' as const };
      }
      return n;
    });
    await callDMAndSync({
      campaign: {
        ...activeCampaign,
        location: node.name,
        sceneTheme: node.sceneTheme,
        sceneImageUrl: SCENE_ART_MAP[node.sceneTheme],
      },
      actionText: `沿沙盘路线前往探索「${node.name}」`,
      prePatchedMapNodes: nextNodes,
    });
  };

  const handleResolveCombatTurn = async (payload: {
    actionText: string;
    roll: DiceRollRecord;
    targetEnemyId?: string;
    damageToEnemy?: number;
    healPlayer?: number;
    spellLevelUsed?: number;
    featureUsedId?: string;
    potionConsumed?: boolean;
  }) => {
    if (!activeCampaign || !activeCampaign.combat) return;

    // 1. Update player character locally (heal / spell slot / feature use / potion)
    let nextChar: CharacterSheet = {
      ...activeCampaign.character,
      hp: Math.min(
        activeCampaign.character.maxHp,
        activeCampaign.character.hp + (payload.healPlayer ?? 0)
      ),
      spellSlots: { ...activeCampaign.character.spellSlots },
      classFeatures: activeCampaign.character.classFeatures.map((f) =>
        f.id === payload.featureUsedId
          ? { ...f, usesRemaining: Math.max(0, f.usesRemaining - 1) }
          : { ...f }
      ),
      inventory: activeCampaign.character.inventory.map((i) => ({ ...i })),
    };

    if (payload.spellLevelUsed && nextChar.spellSlots[String(payload.spellLevelUsed)]) {
      const k = String(payload.spellLevelUsed);
      nextChar.spellSlots[k] = {
        ...nextChar.spellSlots[k],
        used: Math.min(nextChar.spellSlots[k].max, nextChar.spellSlots[k].used + 1),
      };
    }

    if (payload.potionConsumed) {
      const pIdx = nextChar.inventory.findIndex((i) => i.category === 'potion' && i.qty > 0);
      if (pIdx !== -1) {
        if (nextChar.inventory[pIdx].qty > 1) nextChar.inventory[pIdx].qty -= 1;
        else nextChar.inventory.splice(pIdx, 1);
      }
    }

    // 2. Apply damage to targeted enemy
    const nextEnemies = activeCampaign.combat.enemies.map((e) =>
      e.id === payload.targetEnemyId && payload.damageToEnemy
        ? { ...e, hp: Math.max(0, e.hp - payload.damageToEnemy) }
        : { ...e }
    );
    const allDefeated = nextEnemies.every((e) => e.hp <= 0);
    const nextCombat: CombatState | null = allDefeated
      ? null
      : { ...activeCampaign.combat, enemies: nextEnemies };

    const combatNote = allDefeated
      ? `${payload.actionText}（所有敌人已全部倒下，请宣布战斗胜利、结算 XP 与战利品并结束战斗！）`
      : payload.actionText;

    await callDMAndSync({
      campaign: activeCampaign,
      actionText: combatNote,
      roll: payload.roll,
      prePatchedCharacter: nextChar,
      prePatchedCombat: nextCombat,
    });
  };

  const handleFreeRoll = async (roll: DiceRollRecord) => {
    if (!activeCampaign) return;
    const rollMsg: CampaignMessage = {
      id: `roll-${Date.now()}`,
      role: 'system',
      content: `${activeCampaign.character.name} 掷出了 ${roll.label}`,
      createdAt: Date.now(),
      roll,
    };
    await updateCampaignDoc(activeCampaign.id, {
      messages: [...activeCampaign.messages, rollMsg].slice(-120),
    });
  };

  const handleUsePotionOutOfCombat = async (healRoll: DiceRollRecord) => {
    if (!activeCampaign) return;
    const inv = activeCampaign.character.inventory.map((i) => ({ ...i }));
    const idx = inv.findIndex((i) => i.category === 'potion' && i.qty > 0);
    if (idx === -1) return;
    if (inv[idx].qty > 1) inv[idx].qty -= 1;
    else inv.splice(idx, 1);

    const nextHp = Math.min(
      activeCampaign.character.maxHp,
      activeCampaign.character.hp + healRoll.total
    );
    const sysMsg: CampaignMessage = {
      id: `potion-${Date.now()}`,
      role: 'system',
      content: `饮用治疗药水恢复 ${healRoll.total} 点生命值（当前 ${nextHp}/${activeCampaign.character.maxHp}）`,
      createdAt: Date.now(),
      roll: healRoll,
    };
    await updateCampaignDoc(activeCampaign.id, {
      character: { ...activeCampaign.character, hp: nextHp, inventory: inv },
      messages: [...activeCampaign.messages, sysMsg].slice(-120),
    });
  };

  const handleCastUtilitySpell = async (spell: SpellEntry, roll?: DiceRollRecord) => {
    if (!activeCampaign) return;
    const nextSlots = { ...activeCampaign.character.spellSlots };
    if (spell.level > 0 && nextSlots[String(spell.level)]) {
      const k = String(spell.level);
      nextSlots[k] = { ...nextSlots[k], used: Math.min(nextSlots[k].max, nextSlots[k].used + 1) };
    }
    const nextHp =
      spell.effectType === 'heal' && roll
        ? Math.min(activeCampaign.character.maxHp, activeCampaign.character.hp + roll.total)
        : activeCampaign.character.hp;

    const updatedChar = { ...activeCampaign.character, hp: nextHp, spellSlots: nextSlots };
    await callDMAndSync({
      campaign: activeCampaign,
      actionText: `施放法术「${spell.name}」（${spell.description}）`,
      roll: roll ?? null,
      prePatchedCharacter: updatedChar,
    });
  };

  const handleShortRest = async (healRoll: DiceRollRecord) => {
    if (!activeCampaign || activeCampaign.character.hitDiceRemaining <= 0) return;
    const nextChar: CharacterSheet = {
      ...activeCampaign.character,
      hp: Math.min(activeCampaign.character.maxHp, activeCampaign.character.hp + healRoll.total),
      hitDiceRemaining: Math.max(0, activeCampaign.character.hitDiceRemaining - 1),
      classFeatures: activeCampaign.character.classFeatures.map((f) =>
        f.recharge === 'short' ? { ...f, usesRemaining: f.maxUses } : f
      ),
    };
    const msg: CampaignMessage = {
      id: `srest-${Date.now()}`,
      role: 'system',
      content: `${nextChar.name} 完成了短休，消耗 1 颗生命骰回复 ${healRoll.total} 点生命并重置短休特性。`,
      createdAt: Date.now(),
      roll: healRoll,
    };
    await updateCampaignDoc(activeCampaign.id, {
      character: nextChar,
      messages: [...activeCampaign.messages, msg].slice(-120),
    });
  };

  const handleLongRest = async () => {
    if (!activeCampaign) return;
    const nextSlots: CharacterSheet['spellSlots'] = {};
    for (const [k, pool] of Object.entries(activeCampaign.character.spellSlots)) {
      nextSlots[k] = { ...pool, used: 0 };
    }
    const nextChar: CharacterSheet = {
      ...activeCampaign.character,
      hp: activeCampaign.character.maxHp,
      hitDiceRemaining: activeCampaign.character.level,
      spellSlots: nextSlots,
      classFeatures: activeCampaign.character.classFeatures.map((f) => ({
        ...f,
        usesRemaining: f.maxUses,
      })),
    };
    const msg: CampaignMessage = {
      id: `lrest-${Date.now()}`,
      role: 'system',
      content: `${nextChar.name} 扎营完成长休：生命值、法术位、生命骰与所有职业特性已全部恢复！`,
      createdAt: Date.now(),
    };
    await updateCampaignDoc(activeCampaign.id, {
      character: nextChar,
      messages: [...activeCampaign.messages, msg].slice(-120),
    });
  };

  const handleLevelUp = async () => {
    if (!activeCampaign) return;
    const { updated, hpGain, hitDieRoll } = applyLevelUp(activeCampaign.character);
    const msg: CampaignMessage = {
      id: `lvlup-${Date.now()}`,
      role: 'system',
      content: `【角色升级！】${updated.name} 晋升至 Lv.${updated.level}！生命骰掷出 ${hitDieRoll}，最大生命值 +${hpGain}（当前 ${updated.maxHp}），所有生命值、法术位与特性已回满！`,
      createdAt: Date.now(),
    };
    await updateCampaignDoc(activeCampaign.id, {
      character: updated,
      messages: [...activeCampaign.messages, msg].slice(-120),
    });
  };

  const handleDeleteCampaign = async (id: string) => {
    try {
      await deleteCampaignDoc(id);
      if (activeCampaignId === id) {
        setActiveCampaignId(null);
        setView('lobby');
      }
    } catch (err) {
      setDmError(err instanceof Error ? err.message : '删除存档失败');
    }
  };

  return (
    <div className="min-h-screen px-3 py-3 sm:px-5 sm:py-4">
      {/* Top Navigation Bar */}
      <header className="mx-auto mb-4 flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setView('lobby')}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d4a359]/45 bg-[#d4a359]/15 text-[#e9c47c]">
            <Dices className="h-5 w-5" />
          </div>
          <div>
            <div className="font-display text-lg font-bold leading-none tracking-wide text-[#f2e8d9]">
              龙匣纪元
            </div>
            <div className="mt-0.5 text-[11px] text-[#9c8c78]">D&D 5e 桌游沙盘 AI 跑团</div>
          </div>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            id="open-settings-btn"
            type="button"
            onClick={() => openSettings()}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
              hasApiKey
                ? 'border-[#3f825f]/50 bg-[#3f825f]/12 text-[#b8ebd0] hover:bg-[#3f825f]/20'
                : 'border-[#d4a359]/60 bg-[#d4a359]/15 text-[#ffe3a3] hover:bg-[#d4a359]/25'
            }`}
          >
            {hasApiKey ? (
              <Settings className="h-3.5 w-3.5 text-[#9ee6be]" />
            ) : (
              <KeyRound className="h-3.5 w-3.5 text-[#e9c47c]" />
            )}
            <span>{hasApiKey ? `AI DM: ${settings.model}` : '配置 AI 模型 Key'}</span>
          </button>

          {authReady && user ? (
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-3 py-1.5">
              <span className="max-w-[130px] truncate text-xs text-[#d6c9b7]">
                {user.displayName || user.email}
              </span>
              <button
                id="sign-out-btn"
                type="button"
                onClick={signOutUser}
                className="rounded-lg p-1 text-[#9c8c78] transition hover:bg-white/10 hover:text-[#f2e8d9]"
                title="退出登录"
                aria-label="退出登录"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              id="sign-in-btn"
              type="button"
              onClick={ensureSignedIn}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#d4a359] px-3.5 py-2 text-xs font-bold text-[#13100e] transition hover:bg-[#e9c47c]"
            >
              <LogIn className="h-3.5 w-3.5" />
              使用 Google 登录
            </button>
          )}
        </div>
      </header>

      {/* Auth / Embedded Webview Banner */}
      {authNotice && (
        <div
          role="alert"
          className="mx-auto mb-4 flex max-w-4xl flex-wrap items-center justify-between gap-3 rounded-xl border border-[#d4a359]/40 bg-[#d4a359]/12 px-4 py-3 text-xs text-[#f2e8d9]"
        >
          <span>{authNotice.message}</span>
          {authNotice.needsStandalone && (
            <a
              href={getStandaloneUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#d4a359] px-3 py-1.5 font-semibold text-[#13100e] hover:bg-[#e9c47c]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open in Browser to Sign In
            </a>
          )}
        </div>
      )}

      {/* Views */}
      {view === 'create' && (
        <CharacterCreator
          submitting={creatingCampaign}
          settings={settings}
          onBack={() => setView('lobby')}
          onCreateCampaign={handleCreateCampaign}
        />
      )}

      {view === 'play' && activeCampaign && (
        <GameTable
          campaign={activeCampaign}
          dmLoading={dmLoading}
          dmError={dmError}
          hasApiKey={hasApiKey}
          canGenerateImages={canGenerateImages}
          generatingScene={generatingScene}
          liveSceneOverride={liveSceneCache[activeCampaign.id] ?? null}
          onOpenAISettings={() => openSettings()}
          onRegenerateScene={() =>
            triggerLiveSceneImage(
              activeCampaign.id,
              `Dark fantasy RPG scene at ${activeCampaign.location} in ${activeCampaign.scenario}`
            )
          }
          onBackToLobby={() => setView('lobby')}
          onSendPlayerAction={handleSendPlayerAction}
          onFreeRoll={handleFreeRoll}
          onTravelToNode={handleTravelToNode}
          onResolveCombatTurn={handleResolveCombatTurn}
          onUsePotionOutOfCombat={handleUsePotionOutOfCombat}
          onCastUtilitySpell={handleCastUtilitySpell}
          onShortRest={handleShortRest}
          onLongRest={handleLongRest}
          onLevelUp={handleLevelUp}
        />
      )}

      {view === 'lobby' && (
        <main className="mx-auto max-w-6xl space-y-8 pb-12">
          {/* Painted Fantasy Hero Banner */}
          <section className="relative overflow-hidden rounded-3xl border border-[#d4a359]/35 shadow-2xl">
            <img
              src="/art/scene_dungeon_sanctum.jpg"
              alt="龙匣纪元奇幻沙盘"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#120e0c]/95 via-[#120e0c]/82 to-[#120e0c]/45" />
            <div className="relative max-w-2xl p-6 sm:p-10">
              <h1 className="font-display text-3xl font-bold leading-tight tracking-wide text-[#f2e8d9] sm:text-4xl">
                铺开星辰沙盘，掷下命运之骰
                <br />
                与 AI 地下城主共创 D&D 5e 史诗
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[#d6c9b7] sm:text-base">
                完整 5 步 D&D 5e 建卡（亚种、27 点购点、法术位、装备与人物志）、可视化区域节点探索地图、独立先攻与伤害骰回合制战斗，接入你的 DeepSeek / OpenAI / 通义千问 / Gemini 密钥即可享受真正自由的跑团世界。
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  id="new-adventure-btn"
                  type="button"
                  onClick={handleStartNewWizard}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#d4a359] px-5 py-3 text-sm font-bold text-[#13100e] shadow-lg transition hover:bg-[#e9c47c]"
                >
                  <Plus className="h-4 w-4" />
                  5 步建卡并开启新冒险
                </button>
                <button
                  type="button"
                  onClick={() => openSettings()}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#d4a359]/50 bg-black/55 px-4 py-3 text-sm font-semibold text-[#ffe3a3] backdrop-blur-sm transition hover:bg-[#d4a359]/20"
                >
                  <Sparkles className="h-4 w-4 text-[#d4a359]" />
                  {hasApiKey ? `已连接 ${settings.model}` : '配置 AI DM 模型（支持 DeepSeek / Gemini / OpenAI）'}
                </button>
              </div>
            </div>
          </section>

          {/* Saved Campaigns Grid */}
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display flex items-center gap-2 text-xl font-semibold text-[#f2e8d9]">
                <BookOpen className="h-5 w-5 text-[#d4a359]" />
                我的冒险沙盘存档
              </h2>
              {user && <span className="text-xs text-[#9c8c78]">共 {campaigns.length} 场冒险</span>}
            </div>

            {!user ? (
              <div className="tavern-panel rounded-2xl p-8 text-center">
                <p className="text-sm text-[#b9aa96]">
                  你可以直接点击上方「5 步建卡并开启新冒险」开始捏人，保存存档与 AI 模型配置时登录 Google 账号即可自动开启跨设备云端同步。
                </p>
                <button
                  type="button"
                  onClick={ensureSignedIn}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-[#d4a359]/50 bg-[#d4a359]/15 px-4 py-2 text-xs font-semibold text-[#e9c47c] transition hover:bg-[#d4a359]/25"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  登录以读取已有存档
                </button>
              </div>
            ) : campaigns.length === 0 ? (
              <div className="tavern-panel rounded-2xl p-8 text-center">
                <p className="text-sm text-[#b9aa96]">
                  你还没有已保存的冒险存档，点击上方按钮创建你的第一位 D&D 5e 冒险者吧！
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {campaigns.map((camp) => (
                  <div
                    key={camp.id}
                    className="tavern-panel group flex flex-col justify-between overflow-hidden rounded-2xl transition hover:border-[#d4a359]/45"
                  >
                    <div>
                      <div className="relative h-28 w-full overflow-hidden">
                        <img
                          src={camp.sceneImageUrl}
                          alt={camp.title}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#1b1613] via-[#1b1613]/40 to-transparent" />
                        <button
                          type="button"
                          onClick={() => handleDeleteCampaign(camp.id)}
                          className="absolute right-2.5 top-2.5 rounded-lg bg-black/60 p-1.5 text-[#b9aa96] transition hover:bg-[#b83b3b]/80 hover:text-white"
                          aria-label="删除存档"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                        <div className="absolute bottom-2 left-3 flex items-center gap-2">
                          <img
                            src={camp.character.portraitUrl}
                            alt={camp.character.name}
                            className="h-10 w-10 rounded-lg border border-[#d4a359]/50 object-cover object-top"
                          />
                          <div>
                            <h3 className="font-display text-sm font-bold text-[#f2e8d9]">
                              {camp.title}
                            </h3>
                            <p className="text-[11px] text-[#d6c9b7]">
                              Lv.{camp.character.level} {camp.character.race} · {camp.character.className}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="p-4">
                        <div className="flex flex-wrap items-center gap-3 text-xs text-[#9c8c78]">
                          <span className="flex items-center gap-1 text-[#d6c9b7]">
                            <Heart className="h-3.5 w-3.5 text-[#c85a5a]" />
                            {camp.character.hp}/{camp.character.maxHp}
                          </span>
                          <span className="flex items-center gap-1 text-[#d4a359]">
                            <MapPin className="h-3.5 w-3.5" />
                            {camp.location}
                          </span>
                          {camp.combat?.active && (
                            <span className="flex items-center gap-1 text-[#f5b4b4]">
                              <Swords className="h-3 w-3" /> 战斗中
                            </span>
                          )}
                        </div>

                        <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-[#847563]">
                          {camp.messages[camp.messages.length - 1]?.content || ''}
                        </p>
                      </div>
                    </div>

                    <div className="px-4 pb-4">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveCampaignId(camp.id);
                          setView('play');
                        }}
                        className="w-full rounded-xl border border-[#d4a359]/40 bg-[#d4a359]/12 py-2 text-xs font-semibold text-[#e9c47c] transition hover:bg-[#d4a359] hover:text-[#13100e]"
                      >
                        进入沙盘继续冒险
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </main>
      )}

      <SettingsModal
        open={settingsOpen}
        bannerHint={settingsBannerHint}
        settings={settings}
        isSignedIn={Boolean(user)}
        saving={savingSettings}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveSettings}
      />
    </div>
  );
}
