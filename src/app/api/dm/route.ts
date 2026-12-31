import { NextRequest, NextResponse } from 'next/server';
import type {
  AbilityKey,
  CampaignMessage,
  CharacterSheet,
  CombatState,
  CombatTriggerPayload,
  DiceRollRecord,
  DMProviderPreset,
  DMResponsePayload,
  MapNode,
  NpcRecord,
  PendingCheck,
  QuestItem,
  RollMode,
  SceneTheme,
  SkillKey,
  WorldUpdatesPayload,
} from '@/types/dnd';

interface DMRequestBody {
  testConnection?: boolean;
  character?: CharacterSheet;
  scenario?: string;
  location?: string;
  sceneTheme?: SceneTheme;
  mapNodes?: MapNode[];
  quests?: QuestItem[];
  npcs?: NpcRecord[];
  combat?: CombatState | null;
  history?: CampaignMessage[];
  actionText?: string;
  roll?: DiceRollRecord | null;
  provider?: {
    preset: DMProviderPreset;
    baseUrl?: string;
    model?: string;
    apiKey?: string;
  };
}

const VALID_ABILITIES = new Set<AbilityKey>(['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA']);
const VALID_MODES = new Set<RollMode>(['normal', 'advantage', 'disadvantage']);
const VALID_THEMES = new Set<SceneTheme>([
  'forest_ruins',
  'harbor_tavern',
  'frost_monastery',
  'dungeon_sanctum',
]);
const VALID_SKILLS = new Set<SkillKey>([
  'athletics',
  'acrobatics',
  'sleight_of_hand',
  'stealth',
  'arcana',
  'history',
  'investigation',
  'nature',
  'religion',
  'animal_handling',
  'insight',
  'medicine',
  'perception',
  'survival',
  'deception',
  'intimidation',
  'performance',
  'persuasion',
]);

function isSafeEndpointUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host === '169.254.169.254' ||
      host.endsWith('.internal') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function sanitizePendingCheck(raw: unknown): PendingCheck | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const ability = String(obj.ability || '').toUpperCase() as AbilityKey;
  if (!VALID_ABILITIES.has(ability)) return null;
  const dcNum = Number(obj.dc);
  const dc = Number.isFinite(dcNum) ? Math.min(30, Math.max(5, Math.round(dcNum))) : 12;
  const rawSkill = typeof obj.skill === 'string' ? (obj.skill as SkillKey) : null;
  const skill = rawSkill && VALID_SKILLS.has(rawSkill) ? rawSkill : null;
  const rawMode = typeof obj.mode === 'string' ? (obj.mode as RollMode) : 'normal';
  const mode = VALID_MODES.has(rawMode) ? rawMode : 'normal';

  return {
    id: `check-${Date.now()}`,
    label: String(obj.label || `${ability} 检定`).slice(0, 80),
    ability,
    skill,
    dc,
    reason: String(obj.reason || '判定当前行动的结果').slice(0, 180),
    mode,
  };
}

function sanitizeWorldUpdates(raw: unknown): WorldUpdatesPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const out: WorldUpdatesPayload = {};

  if (typeof obj.moveToNodeId === 'string' && obj.moveToNodeId.trim()) {
    out.moveToNodeId = obj.moveToNodeId.trim().slice(0, 64);
  }

  if (Array.isArray(obj.unlockNodes) && obj.unlockNodes.length > 0) {
    out.unlockNodes = obj.unlockNodes
      .filter((n): n is Record<string, unknown> => Boolean(n && typeof n === 'object'))
      .slice(0, 3)
      .map((n, idx) => ({
        id: String(n.id || `node_dyn_${Date.now()}_${idx}`).slice(0, 64),
        name: String(n.name || '未知地点').slice(0, 40),
        kind: (['start', 'explore', 'npc', 'combat', 'boss', 'mystery'].includes(String(n.kind))
          ? String(n.kind)
          : 'explore') as MapNode['kind'],
        description: String(n.description || '新发现的探索区域').slice(0, 140),
        connectFromId: typeof n.connectFromId === 'string' ? n.connectFromId.slice(0, 64) : undefined,
        sceneTheme: VALID_THEMES.has(String(n.sceneTheme) as SceneTheme)
          ? (String(n.sceneTheme) as SceneTheme)
          : undefined,
      }));
  }

  if (Array.isArray(obj.questUpdates) && obj.questUpdates.length > 0) {
    out.questUpdates = obj.questUpdates
      .filter((q): q is Record<string, unknown> => Boolean(q && typeof q === 'object'))
      .slice(0, 3)
      .map((q) => ({
        id: typeof q.id === 'string' ? q.id.slice(0, 64) : undefined,
        title: String(q.title || '冒险目标').slice(0, 60),
        objective: String(q.objective || '').slice(0, 160),
        status: (['active', 'completed', 'failed'].includes(String(q.status))
          ? String(q.status)
          : 'active') as QuestItem['status'],
      }));
  }

  if (Array.isArray(obj.npcUpdates) && obj.npcUpdates.length > 0) {
    out.npcUpdates = obj.npcUpdates
      .filter((n): n is Record<string, unknown> => Boolean(n && typeof n === 'object'))
      .slice(0, 3)
      .map((n) => ({
        id: typeof n.id === 'string' ? n.id.slice(0, 64) : undefined,
        name: String(n.name || '神秘人物').slice(0, 40),
        role: String(n.role || '未知身份').slice(0, 40),
        attitude: (['friendly', 'neutral', 'hostile'].includes(String(n.attitude))
          ? String(n.attitude)
          : 'neutral') as NpcRecord['attitude'],
        affinityDelta: Number.isFinite(Number(n.affinityDelta))
          ? Math.max(-50, Math.min(50, Math.round(Number(n.affinityDelta))))
          : 0,
        note: String(n.note || '').slice(0, 140),
      }));
  }

  if (obj.eventNode && typeof obj.eventNode === 'object') {
    const ev = obj.eventNode as Record<string, unknown>;
    if (typeof ev.title === 'string' && ev.title.trim()) {
      out.eventNode = {
        title: ev.title.trim().slice(0, 60),
        outcome: String(ev.outcome || '').trim().slice(0, 140),
      };
    }
  }

  return Object.keys(out).length > 0 ? out : null;
}

function sanitizeCombatTrigger(raw: unknown): CombatTriggerPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const out: CombatTriggerPayload = {};

  if (typeof obj.startCombat === 'boolean') out.startCombat = obj.startCombat;
  if (typeof obj.endCombat === 'boolean') out.endCombat = obj.endCombat;
  if (typeof obj.enemyActionNarration === 'string' && obj.enemyActionNarration.trim()) {
    out.enemyActionNarration = obj.enemyActionNarration.trim().slice(0, 400);
  }
  if (Number.isFinite(Number(obj.playerDamageTaken)) && Number(obj.playerDamageTaken) > 0) {
    out.playerDamageTaken = Math.min(100, Math.round(Number(obj.playerDamageTaken)));
  }

  if (Array.isArray(obj.enemies) && obj.enemies.length > 0) {
    out.enemies = obj.enemies
      .filter((e): e is Record<string, unknown> => Boolean(e && typeof e === 'object'))
      .slice(0, 4)
      .map((e, idx) => {
        const hp = Math.max(1, Math.min(300, Math.round(Number(e.hp) || 12)));
        const maxHp = Math.max(hp, Math.min(300, Math.round(Number(e.maxHp) || hp)));
        return {
          id: typeof e.id === 'string' && e.id.trim() ? e.id.trim().slice(0, 48) : `enemy_${Date.now()}_${idx}`,
          name: String(e.name || '敌对生物').slice(0, 40),
          hp,
          maxHp,
          ac: Math.max(8, Math.min(25, Math.round(Number(e.ac) || 12))),
          attackBonus: Math.max(-2, Math.min(15, Math.round(Number(e.attackBonus) || 3))),
          damageDice:
            typeof e.damageDice === 'string' && /^\d+d\d+([+-]\d+)?$/i.test(e.damageDice.trim())
              ? e.damageDice.trim()
              : '1d6+2',
          status: typeof e.status === 'string' ? e.status.slice(0, 40) : undefined,
          description: typeof e.description === 'string' ? e.description.slice(0, 120) : undefined,
        };
      });
  }

  return Object.keys(out).length > 0 ? out : null;
}

function parseDMJson(
  rawContent: string,
  fallbackLocation: string,
  fallbackTheme: SceneTheme
): DMResponsePayload {
  const cleaned = rawContent
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  // Extract outermost JSON object if the model added surrounding text
  const startIdx = cleaned.indexOf('{');
  const endIdx = cleaned.lastIndexOf('}');
  const jsonCandidate =
    startIdx !== -1 && endIdx > startIdx ? cleaned.slice(startIdx, endIdx + 1) : cleaned;

  try {
    const parsed = JSON.parse(jsonCandidate) as Record<string, unknown>;
    const narrative =
      typeof parsed.narrative === 'string' && parsed.narrative.trim()
        ? parsed.narrative.trim()
        : rawContent.trim();

    const location =
      typeof parsed.location === 'string' && parsed.location.trim()
        ? parsed.location.trim().slice(0, 100)
        : fallbackLocation;

    const rawTheme = String(parsed.sceneTheme || '') as SceneTheme;
    const sceneTheme = VALID_THEMES.has(rawTheme) ? rawTheme : fallbackTheme;

    const sceneImagePrompt =
      typeof parsed.sceneImagePrompt === 'string' && parsed.sceneImagePrompt.trim()
        ? parsed.sceneImagePrompt.trim().slice(0, 320)
        : undefined;

    const pendingCheck = sanitizePendingCheck(parsed.pendingCheck);
    const worldUpdates = sanitizeWorldUpdates(parsed.worldUpdates);
    const combatTrigger = sanitizeCombatTrigger(parsed.combatTrigger);

    let stateUpdates: DMResponsePayload['stateUpdates'] = null;
    if (parsed.stateUpdates && typeof parsed.stateUpdates === 'object') {
      const su = parsed.stateUpdates as Record<string, unknown>;
      const hpDelta = Number.isFinite(Number(su.hpDelta)) ? Math.round(Number(su.hpDelta)) : 0;
      const tempHpDelta = Number.isFinite(Number(su.tempHpDelta))
        ? Math.round(Number(su.tempHpDelta))
        : 0;
      const xpDelta = Number.isFinite(Number(su.xpDelta)) ? Math.round(Number(su.xpDelta)) : 0;
      const goldDelta = Number.isFinite(Number(su.goldDelta)) ? Math.round(Number(su.goldDelta)) : 0;
      const addItems = Array.isArray(su.addItems)
        ? su.addItems.map((x) => String(x).trim()).filter(Boolean).slice(0, 5)
        : [];
      const removeItems = Array.isArray(su.removeItems)
        ? su.removeItems.map((x) => String(x).trim()).filter(Boolean).slice(0, 5)
        : [];
      if (hpDelta || tempHpDelta || xpDelta || goldDelta || addItems.length || removeItems.length) {
        stateUpdates = {
          ...(hpDelta ? { hpDelta } : {}),
          ...(tempHpDelta ? { tempHpDelta } : {}),
          ...(xpDelta ? { xpDelta } : {}),
          ...(goldDelta ? { goldDelta } : {}),
          ...(addItems.length ? { addItems } : {}),
          ...(removeItems.length ? { removeItems } : {}),
          location,
        };
      }
    }

    const suggestedActions = Array.isArray(parsed.suggestedActions)
      ? parsed.suggestedActions
          .map((x) => String(x).trim())
          .filter(Boolean)
          .slice(0, 4)
      : ['仔细观察周围环境', '尝试与眼前的线索互动', '检查随身装备并规划下一步'];

    return {
      narrative,
      location,
      sceneTheme,
      sceneImagePrompt,
      pendingCheck,
      stateUpdates,
      worldUpdates,
      combatTrigger,
      suggestedActions,
    };
  } catch {
    return {
      narrative: rawContent.trim() || '迷雾在前方缓缓散开，等待着你的下一步抉择。',
      location: fallbackLocation,
      sceneTheme: fallbackTheme,
      pendingCheck: null,
      stateUpdates: null,
      worldUpdates: null,
      combatTrigger: null,
      suggestedActions: ['继续向前探索', '仔细调查周围环境', '保持戒备并聆听动静'],
    };
  }
}

async function callGeminiNative(params: {
  apiKey: string;
  model: string;
  systemPrompt: string;
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
}): Promise<string> {
  const modelName = params.model.replace(/^models\//, '').trim() || 'gemini-2.5-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent`;

  const contents = params.messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': params.apiKey,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: params.systemPrompt }],
      },
      contents,
      generationConfig: {
        temperature: 0.85,
        responseMimeType: 'application/json',
      },
    }),
    signal: AbortSignal.timeout(50000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gemini 接口返回错误 (${res.status})：${errText.slice(0, 220) || res.statusText}`);
  }

  const json = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  return json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
}

async function callOpenAICompatible(params: {
  baseUrl: string;
  apiKey: string;
  model: string;
  systemPrompt: string;
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
}): Promise<string> {
  const cleanBase = params.baseUrl.trim().replace(/\/+$/, '');
  if (!isSafeEndpointUrl(cleanBase)) {
    throw new Error('API Base URL 无效或不允许访问内网地址，请检查设置。');
  }

  const res = await fetch(`${cleanBase}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.apiKey}`,
    },
    body: JSON.stringify({
      model: params.model,
      temperature: 0.85,
      messages: [{ role: 'system', content: params.systemPrompt }, ...params.messages],
    }),
    signal: AbortSignal.timeout(50000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`模型接口返回错误 (${res.status})：${errText.slice(0, 220) || res.statusText}`);
  }

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return json.choices?.[0]?.message?.content ?? '';
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as DMRequestBody;
    const { provider } = body;

    if (!provider || !provider.apiKey || !provider.apiKey.trim()) {
      return NextResponse.json(
        {
          error: '尚未配置 AI 模型 API Key。请点击右上角「配置 AI 模型」填入 DeepSeek / OpenAI / 通义千问 / Gemini 密钥后再开启自由跑团。',
          code: 'MISSING_API_KEY',
        },
        { status: 400 }
      );
    }

    const apiKey = provider.apiKey.trim();
    const model = (provider.model || 'deepseek-chat').trim();
    const baseUrl = (provider.baseUrl || 'https://api.deepseek.com/v1').trim();
    const isGemini =
      provider.preset === 'gemini' || baseUrl.includes('generativelanguage.googleapis.com');

    // Quick connection test mode for SettingsModal
    if (body.testConnection) {
      const testPrompt = '你是 D&D DM 连接测试助手。请只返回 JSON: {"ok": true, "message": "连接成功"}';
      const raw = isGemini
        ? await callGeminiNative({
            apiKey,
            model,
            systemPrompt: testPrompt,
            messages: [{ role: 'user', content: 'ping' }],
          })
        : await callOpenAICompatible({
            baseUrl,
            apiKey,
            model,
            systemPrompt: testPrompt,
            messages: [{ role: 'user', content: 'ping' }],
          });
      return NextResponse.json({ ok: true, model, sample: raw.slice(0, 120) });
    }

    const {
      character,
      scenario = '',
      location = '未知之地',
      sceneTheme = 'forest_ruins',
      mapNodes = [],
      quests = [],
      npcs = [],
      combat = null,
      history = [],
      actionText = '',
      roll = null,
    } = body;

    if (!character || !actionText) {
      return NextResponse.json({ error: '缺少角色卡或玩家行动内容' }, { status: 400 });
    }

    const spellSummary =
      character.spells.length > 0
        ? character.spells
            .map((s) => `${s.name}(${s.level === 0 ? '戏法' : `${s.level}环`}${s.dice ? ` ${s.dice}` : ''})`)
            .join('、')
        : '无';

    const invSummary =
      character.inventory.length > 0
        ? character.inventory.map((i) => `${i.name}x${i.qty}`).join('、')
        : '空';

    const mapSummary = mapNodes
      .map((n) => `[${n.id}] ${n.name}(${n.status}, 相连:${n.connectedTo.join('/')})`)
      .join('；');

    const questSummary = quests.map((q) => `${q.title}(${q.status}): ${q.objective}`).join('；');
    const npcSummary = npcs
      .map((n) => `${n.name}[${n.role}/${n.attitude}/好感${n.affinity}]: ${n.note}`)
      .join('；');

    const combatSummary =
      combat && combat.active
        ? `正在战斗中（第 ${combat.round} 回合），敌人：${combat.enemies
            .map((e) => `${e.name}(HP ${e.hp}/${e.maxHp}, AC ${e.ac}, 攻击+${e.attackBonus}, 伤害${e.damageDice})`)
            .join('；')}`
        : '当前非战斗状态';

    const systemPrompt = `你是一位大师级中文 D&D 5e 地下城主 (DM)，正在主持一场高沉浸、桌游沙盘式的单人自主跑团。
核心主持原则：
1. **真正自由共创**：忠实响应玩家的每一句自由行动与台词，用电影感、第二人称“你”描写场景细节、感官氛围与角色互动（140~280字）。结合玩家的性格、理想、羁绊与瑕疵塑造代入感。
2. **关键节点检定**：当玩家行动面临不确定性或风险且本轮尚未掷骰时，用 pendingCheck 触发合理的 D&D 5e 技能/属性检定（DC 10~18）。严禁连续无意义强迫掷骰；普通对话与纯观察可直接推进。
3. **严肃结算掷骰后果**：当本轮附带玩家掷骰结果（大成功 Nat 20 / 成功 / 失败 / 大失败 Nat 1）时，必须依据结果演绎真实分支（如受伤扣血、惊动守卫、获得线索/物品/金币/XP），并将 pendingCheck 置为 null（除非触发紧急豁免）。
4. **桌游沙盘世界同步**：
   - 玩家移动到已知地图节点时，在 worldUpdates.moveToNodeId 填入对应节点 ID；
   - 探索出新隐藏区域时，在 worldUpdates.unlockNodes 解锁节点；
   - 遇见新 NPC 或好感变化时更新 worldUpdates.npcUpdates；
   - 任务推进/完成时更新 worldUpdates.questUpdates；
   - 发生重要剧情抉择转折时记录 worldUpdates.eventNode。
5. **独立回合制战斗**：
   - 若遭遇敌对袭击，设 combatTrigger.startCombat = true 并给出 1~3 名敌人完整数值（name, hp, maxHp, ac, attackBonus, damageDice）；
   - 战斗中若玩家刚刚执行了攻击/施法并造成伤害，描写打击感与敌人反击，并在 combatTrigger.playerDamageTaken 中给出敌人反击对玩家造成的合理伤害（若敌人全部阵亡则设 combatTrigger.endCombat = true 并奖励 XP 与战利品）。
6. **只返回合法 JSON 对象**（不要输出 Markdown 代码块或任何额外解释），完整字段结构：
{
  "narrative": "沉浸式中文剧情描写（可用 **加粗** 突出关键人物、地点或危机）",
  "location": "当前地点名",
  "sceneTheme": "forest_ruins | harbor_tavern | frost_monastery | dungeon_sanctum",
  "sceneImagePrompt": "可选：若场景发生重大切换，用简短英文描述适合绘制暗黑奇幻油画场景的提示词，否则留空",
  "pendingCheck": {
    "label": "例如：隐匿检定 (敏捷)",
    "ability": "STR|DEX|CON|INT|WIS|CHA",
    "skill": "athletics|acrobatics|sleight_of_hand|stealth|arcana|history|investigation|nature|religion|animal_handling|insight|medicine|perception|survival|deception|intimidation|performance|persuasion 或 null",
    "dc": 13,
    "reason": "检定原因",
    "mode": "normal|advantage|disadvantage"
  } 或 null,
  "stateUpdates": {
    "hpDelta": 0,
    "tempHpDelta": 0,
    "xpDelta": 0,
    "goldDelta": 0,
    "addItems": [],
    "removeItems": []
  } 或 null,
  "worldUpdates": {
    "moveToNodeId": "可选节点id",
    "unlockNodes": [],
    "questUpdates": [],
    "npcUpdates": [],
    "eventNode": { "title": "事件标题", "outcome": "玩家抉择结果" } 或 null
  } 或 null,
  "combatTrigger": {
    "startCombat": false,
    "endCombat": false,
    "enemies": [],
    "enemyActionNarration": "",
    "playerDamageTaken": 0
  } 或 null,
  "suggestedActions": ["简短行动建议1", "简短行动建议2", "简短行动建议3"]
}

【当前世界状态】
- 冒险模组：${scenario}
- 当前地点：${location}
- 沙盘地图节点：${mapSummary || '自由探索'}
- 当前任务：${questSummary || '无'}
- 已知 NPC：${npcSummary || '无'}
- 战斗状态：${combatSummary}

【玩家 D&D 5e 角色卡】
- 姓名：${character.name}（Lv.${character.level} ${character.race}·${character.subrace} ${character.className}｜${character.background}｜${character.alignment}）
- 生命值：${character.hp}/${character.maxHp}（临时HP ${character.tempHp}）｜AC：${character.ac}｜金币：${character.gold}｜XP：${character.xp}
- 六维属性：力量${character.abilities.STR} 敏捷${character.abilities.DEX} 体质${character.abilities.CON} 智力${character.abilities.INT} 感知${character.abilities.WIS} 魅力${character.abilities.CHA}
- 主武器：${character.equippedWeapon.name}（${character.equippedWeapon.damageDice} ${character.equippedWeapon.damageType}）
- 已备法术：${spellSummary}
- 熟练技能：${character.proficientSkills.join(', ') || '无'}
- 随身行囊：${invSummary}
- 性格/理想/羁绊/瑕疵：${character.personality} / ${character.ideal} / ${character.bond} / ${character.flaw}`;

    const recentMessages = history.slice(-12).map((m) => ({
      role: m.role === 'dm' ? ('assistant' as const) : ('user' as const),
      content: m.roll
        ? `${m.content}\n[骰子记录: ${m.roll.label}, 骰面 ${m.roll.rolls.join('/')}, 修正 ${m.roll.modifier >= 0 ? '+' : ''}${m.roll.modifier}, 总计 ${m.roll.total}${m.roll.dc ? ` vs DC ${m.roll.dc}` : ''}, 判定: ${m.roll.outcome}]`
        : m.content,
    }));

    const userTurnContent = roll
      ? `${actionText}\n\n[系统掷骰结算] 检定/掷骰：${roll.label}｜骰面：[${roll.rolls.join(', ')}]（取 ${roll.chosenRoll}）｜修正：${roll.modifier >= 0 ? '+' : ''}${roll.modifier}｜总计：${roll.total}${typeof roll.dc === 'number' ? `｜目标 DC/AC：${roll.dc}` : ''}｜判定结果：${roll.outcome}`
      : actionText;

    const allMessages = [...recentMessages, { role: 'user' as const, content: userTurnContent }];

    const rawText = isGemini
      ? await callGeminiNative({
          apiKey,
          model,
          systemPrompt,
          messages: allMessages,
        })
      : await callOpenAICompatible({
          baseUrl,
          apiKey,
          model,
          systemPrompt,
          messages: allMessages,
        });

    const parsed = parseDMJson(rawText, location, sceneTheme);
    return NextResponse.json(parsed);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'AI DM 服务请求失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
