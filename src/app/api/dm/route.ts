import { NextRequest, NextResponse } from 'next/server';
import { generateDemoDMResponse } from '@/lib/demo-dm';
import type {
  AbilityKey,
  CampaignMessage,
  CharacterSheet,
  DiceRollRecord,
  DMResponsePayload,
  PendingCheck,
  RollMode,
  SkillKey,
} from '@/types/dnd';

interface DMRequestBody {
  character: CharacterSheet;
  scenario: string;
  location: string;
  history: CampaignMessage[];
  actionText: string;
  roll?: DiceRollRecord | null;
  provider?: {
    mode: 'demo' | 'openai-compatible';
    baseUrl?: string;
    model?: string;
    apiKey?: string;
  };
}

const VALID_ABILITIES = new Set<AbilityKey>(['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA']);
const VALID_MODES = new Set<RollMode>(['normal', 'advantage', 'disadvantage']);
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
    reason: String(obj.reason || '判定当前行动的结果').slice(0, 160),
    mode,
  };
}

function parseDMJson(rawContent: string, fallbackLocation: string): DMResponsePayload {
  const cleaned = rawContent
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    const parsed = JSON.parse(cleaned) as Record<string, unknown>;
    const narrative =
      typeof parsed.narrative === 'string' && parsed.narrative.trim()
        ? parsed.narrative.trim()
        : rawContent.trim();

    const location =
      typeof parsed.location === 'string' && parsed.location.trim()
        ? parsed.location.trim().slice(0, 100)
        : fallbackLocation;

    const pendingCheck = sanitizePendingCheck(parsed.pendingCheck);

    let stateUpdates: DMResponsePayload['stateUpdates'] = null;
    if (parsed.stateUpdates && typeof parsed.stateUpdates === 'object') {
      const su = parsed.stateUpdates as Record<string, unknown>;
      const hpDelta = Number.isFinite(Number(su.hpDelta)) ? Math.round(Number(su.hpDelta)) : 0;
      const xpDelta = Number.isFinite(Number(su.xpDelta)) ? Math.round(Number(su.xpDelta)) : 0;
      const goldDelta = Number.isFinite(Number(su.goldDelta)) ? Math.round(Number(su.goldDelta)) : 0;
      const addItems = Array.isArray(su.addItems)
        ? su.addItems.map((x) => String(x).trim()).filter(Boolean).slice(0, 5)
        : [];
      const removeItems = Array.isArray(su.removeItems)
        ? su.removeItems.map((x) => String(x).trim()).filter(Boolean).slice(0, 5)
        : [];
      if (hpDelta || xpDelta || goldDelta || addItems.length || removeItems.length) {
        stateUpdates = {
          ...(hpDelta ? { hpDelta } : {}),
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
      : ['观察四周环境', '尝试与眼前的线索互动', '检查行囊并稍作休整'];

    return {
      narrative,
      location,
      pendingCheck,
      stateUpdates,
      suggestedActions,
    };
  } catch {
    return {
      narrative: rawContent.trim() || '迷雾在前方缓缓散开，等待着你的下一步抉择。',
      location: fallbackLocation,
      pendingCheck: null,
      stateUpdates: null,
      suggestedActions: ['继续向前探索', '仔细调查周围环境', '保持戒备并聆听动静'],
    };
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as DMRequestBody;
    const { character, scenario, location, history = [], actionText, roll, provider } = body;

    if (!character || !actionText) {
      return NextResponse.json({ error: '缺少角色或行动参数' }, { status: 400 });
    }

    if (
      !provider ||
      provider.mode === 'demo' ||
      !provider.apiKey ||
      !provider.apiKey.trim()
    ) {
      const demoReply = generateDemoDMResponse({
        character,
        scenario: scenario || '',
        location: location || '未知之地',
        actionText,
        roll,
        history,
      });
      return NextResponse.json(demoReply);
    }

    const baseUrl = (provider.baseUrl || 'https://api.openai.com/v1').trim().replace(/\/+$/, '');
    if (!isSafeEndpointUrl(baseUrl)) {
      return NextResponse.json(
        { error: 'API Base URL 无效或不允许访问内网地址，请检查设置。' },
        { status: 400 }
      );
    }

    const model = (provider.model || 'gpt-4o-mini').trim();
    const systemPrompt = `你是一位经验丰富、极具叙事张力的中文 D&D 5e 地下城主 (DM)，正在主持一场单人自主跑团冒险。
规则要求：
1. 故事走向由你和玩家共同决定。尊重玩家的创意行动，给出有因果、有风险、有细节的奇幻叙事（使用第二人称“你”，每次 120~260 字）。
2. 当玩家面对不确定结果的关键事件节点（探索、潜行、交涉、解密、战斗、闪避等）且本轮尚未掷骰时，请通过 pendingCheck 要求玩家进行一次 D&D 5e 检定（指定 ability、可选 skill、合理 DC 10~18、以及检定原因）。
3. 当本轮已包含玩家的骰子检定结果（大成功 Nat 20 / 成功 / 失败 / 大失败 Nat 1）时，请严格依据该结果演绎剧情分支、给出相应的状态变化 stateUpdates（如 HP 增减、获得物品、XP/金币奖励），并将 pendingCheck 设为 null（除非立刻触发新的紧急豁免）。
4. 仅返回合法的 JSON 对象，不要包含任何 Markdown 代码块或多余说明，字段结构如下：
{
  "narrative": "剧情描写",
  "location": "当前地点名",
  "pendingCheck": {
    "label": "例如：察觉检定 (感知)",
    "ability": "STR|DEX|CON|INT|WIS|CHA",
    "skill": "athletics|acrobatics|sleight_of_hand|stealth|arcana|history|investigation|nature|religion|animal_handling|insight|medicine|perception|survival|deception|intimidation|performance|persuasion 或 null",
    "dc": 13,
    "reason": "检定原因",
    "mode": "normal|advantage|disadvantage"
  } 或 null,
  "stateUpdates": {
    "hpDelta": 0,
    "xpDelta": 0,
    "goldDelta": 0,
    "addItems": [],
    "removeItems": []
  } 或 null,
  "suggestedActions": ["简短行动建议1", "简短行动建议2", "简短行动建议3"]
}

当前冒险模组：${scenario}
当前地点：${location}
玩家角色卡：
- 姓名：${character.name}（${character.race} · ${character.className} Lv.${character.level} · ${character.background} · ${character.alignment}）
- 生命值：${character.hp}/${character.maxHp} | AC：${character.ac} | 金币：${character.gold}
- 六维属性：力量${character.abilities.STR} 敏捷${character.abilities.DEX} 体质${character.abilities.CON} 智力${character.abilities.INT} 感知${character.abilities.WIS} 魅力${character.abilities.CHA}
- 熟练技能：${character.proficientSkills.join(', ') || '无'}
- 背包物品：${character.inventory.join('、') || '空'}`;

    const recentMessages = history.slice(-10).map((m) => ({
      role: m.role === 'dm' ? ('assistant' as const) : ('user' as const),
      content: m.roll
        ? `${m.content}\n[骰子检定结果: ${m.roll.label}, 骰面 ${m.roll.rolls.join('/')}, 修正 ${m.roll.modifier >= 0 ? '+' : ''}${m.roll.modifier}, 总计 ${m.roll.total}${m.roll.dc ? ` vs DC ${m.roll.dc}` : ''}, 结果: ${m.roll.outcome}]`
        : m.content,
    }));

    const userTurnContent = roll
      ? `${actionText}\n\n[系统掷骰记录] 检定：${roll.label} | 掷出：${roll.rolls.join(' / ')}（取 ${roll.chosenRoll}）| 修正：${roll.modifier >= 0 ? '+' : ''}${roll.modifier} | 总计：${roll.total}${typeof roll.dc === 'number' ? ` | 难度 DC：${roll.dc}` : ''} | 判定结果：${roll.outcome}`
      : actionText;

    const upstreamRes = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${provider.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.85,
        messages: [
          { role: 'system', content: systemPrompt },
          ...recentMessages,
          { role: 'user', content: userTurnContent },
        ],
      }),
      signal: AbortSignal.timeout(45000),
    });

    if (!upstreamRes.ok) {
      const errText = await upstreamRes.text().catch(() => '');
      return NextResponse.json(
        {
          error: `大模型接口返回错误 (${upstreamRes.status})：${errText.slice(0, 200) || upstreamRes.statusText}`,
        },
        { status: 502 }
      );
    }

    const json = (await upstreamRes.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = json.choices?.[0]?.message?.content ?? '';
    const parsed = parseDMJson(content, location || '未知之地');

    return NextResponse.json(parsed);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'DM 服务请求失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
