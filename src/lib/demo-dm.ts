import type {
  CampaignMessage,
  CharacterSheet,
  DiceRollRecord,
  DMResponsePayload,
  PendingCheck,
} from '@/types/dnd';

/**
 * Stateful fallback DM engine used when the player hasn't entered an OpenAI-compatible API key yet.
 * Generates authentic D&D 5e event nodes, skill checks, and branching outcomes.
 */
export function generateDemoDMResponse(params: {
  character: CharacterSheet;
  location: string;
  actionText: string;
  roll?: DiceRollRecord | null;
  history: CampaignMessage[];
}): DMResponsePayload {
  const { character, location, actionText, roll, history } = params;
  const turnIndex = history.filter((m) => m.role === 'dm').length;
  const lower = actionText.toLowerCase();

  // If resolving a dice roll
  if (roll) {
    if (roll.outcome === 'crit_success') {
      return {
        narrative: `【大成功！】骰子停在耀眼的 20！${character.name} 以近乎传说般的精准完成了「${roll.label}」。隐藏在石壁后的机关发出清脆的弹响，一道暗格缓缓滑开，里面躺着一枚刻有星辰纹章的秘银护符与一袋金币，同时前方的秘道也彻底向你敞开。`,
        location: `${location.split(' · ')[0]} · 秘银密室`,
        pendingCheck: null,
        stateUpdates: {
          xpDelta: 50,
          goldDelta: 25,
          addItems: ['星辰秘银护符'],
          location: `${location.split(' · ')[0]} · 秘银密室`,
        },
        suggestedActions: [
          '仔细端详星辰秘银护符上的古老铭文',
          '点亮火把，沿秘道继续深入',
          '先在密室休整并聆听前方动静',
        ],
      };
    }

    if (roll.outcome === 'success') {
      return {
        narrative: `检定通过（总计 ${roll.total} ≥ DC ${roll.dc}）。${character.name} 稳健地应对了眼前的考验。你发现了关键线索——地面上残留着淡蓝色的奥术灰烬，一直延伸向深处那扇半开的青铜门，门后隐约传来低沉的吟唱声。`,
        location: `${location.split(' · ')[0]} · 青铜门廊`,
        pendingCheck: null,
        stateUpdates: {
          xpDelta: 25,
          location: `${location.split(' · ')[0]} · 青铜门廊`,
        },
        suggestedActions: [
          '悄无声息地靠近青铜门缝窥探内部',
          '握紧武器，直接推门现身质问',
          '检查门框上的符文是否有陷阱',
        ],
      };
    }

    if (roll.outcome === 'crit_failure') {
      return {
        narrative: `【大失败！】骰子尴尬地停在 1！${character.name} 脚下猛然打滑，碰倒了墙边的古旧青铜烛台。刺耳的撞击声在回廊中炸开，一道暗箭擦过你的肩甲（HP -4），黑暗深处立刻传来急促的脚步声与低吼！`,
        location,
        pendingCheck: {
          id: `check-${Date.now()}`,
          label: '敏捷豁免 / 特技闪避',
          ability: 'DEX',
          skill: 'acrobatics',
          dc: 12,
          reason: '躲避迎面扑来的暗影守卫突袭',
          mode: 'normal',
        },
        stateUpdates: {
          hpDelta: -4,
        },
        suggestedActions: [
          '立刻掷骰闪避暗影守卫的扑击',
          '举起武器正面格挡',
        ],
      };
    }

    // Normal failure
    return {
      narrative: `检定未通过（总计 ${roll.total} < DC ${roll.dc}）。${character.name} 虽尽力尝试，但还是错失了最佳时机。一阵阴冷的穿堂风吹灭了近处的余火，你的衣角被碎石划破（HP -2），阴影中似乎有一双微光闪烁的眼睛正注视着你。`,
      location,
      pendingCheck: null,
      stateUpdates: {
        hpDelta: -2,
      },
      suggestedActions: [
        '高声表明身份，尝试与暗处存在交涉',
        '迅速寻找掩体并保持戒备',
        '取出行囊里的照明工具照亮四周',
      ],
    };
  }

  // Narrative intent -> trigger appropriate D&D 5e event node check
  if (lower.includes('潜行') || lower.includes('悄悄') || lower.includes('偷') || lower.includes('窥探')) {
    const check: PendingCheck = {
      id: `check-${Date.now()}`,
      label: '隐匿检定 (敏捷)',
      ability: 'DEX',
      skill: 'stealth',
      dc: 13,
      reason: '放轻脚步贴近阴影，避免惊动前方的守望者',
      mode: 'normal',
    };
    return {
      narrative: `${character.name} 压低身形，借着残破石柱的阴影缓缓向前移动。前方十步外，一名披着灰袍的身影正背对着你，低声摆弄着一座微光法阵。碎石遍地，你的每一步都必须极其小心。`,
      location,
      pendingCheck: check,
      suggestedActions: ['投掷隐匿检定继续潜近', '放弃潜行，改用言语试探对方'],
    };
  }

  if (lower.includes('交涉') || lower.includes('质问') || lower.includes('说服') || lower.includes('表明')) {
    const check: PendingCheck = {
      id: `check-${Date.now()}`,
      label: '游说检定 (魅力)',
      ability: 'CHA',
      skill: 'persuasion',
      dc: 13,
      reason: '用沉稳的言辞打消对方戒心，套出背后的真相',
      mode: 'normal',
    };
    return {
      narrative: `听到你的声音，暗处的兜帽人猛地停住动作，缓缓转过身来。兜帽下露出一双警惕的琥珀色眼睛，手指已搭在腰间的匕首柄上：“你是谁派来的？如果你说不出令人信服的理由，今晚这里就会多一具无名骸骨。”`,
      location,
      pendingCheck: check,
      suggestedActions: ['投掷游说检定安抚对方', '改用威吓气势压制对方'],
    };
  }

  if (lower.includes('铭文') || lower.includes('符文') || lower.includes('法阵') || lower.includes('调查') || lower.includes('检查')) {
    const check: PendingCheck = {
      id: `check-${Date.now()}`,
      label: '奥秘 / 调查检定 (智力)',
      ability: 'INT',
      skill: 'arcana',
      dc: 12,
      reason: '解读古老符文的能量回路，辨别隐藏机关或陷阱',
      mode: 'normal',
    };
    return {
      narrative: `你凑近观察，微弱的金色纹路在石面上缓缓流动，构成了一组罕见的上古星象阵列。某些节点正在不规则地闪烁，似乎既像是封印，又像是某种触发式防护结界。`,
      location,
      pendingCheck: check,
      suggestedActions: ['投掷奥秘检定破解符文', '小心绕开符文区域继续前进'],
    };
  }

  if (lower.includes('武器') || lower.includes('攻击') || lower.includes('战斗') || lower.includes('正面')) {
    const check: PendingCheck = {
      id: `check-${Date.now()}`,
      label: '先攻与力量冲击检定',
      ability: 'STR',
      skill: 'athletics',
      dc: 13,
      reason: '抢占先机发起强力突击，压制敌方攻势',
      mode: 'normal',
    };
    return {
      narrative: `${character.name} 果断亮出兵刃！寒光一闪，空气骤然紧绷。阴影中的敌人发出尖锐的嘶鸣，一具由青铜与黑雾凝聚而成的遗迹构装体迈着沉重步伐迎面冲来！`,
      location,
      pendingCheck: check,
      suggestedActions: ['投掷力量检定迎击构装体', '后撤寻找有利地形'],
    };
  }

  // Default exploration progression
  const nextDc = 11 + (turnIndex % 4);
  const check: PendingCheck = {
    id: `check-${Date.now()}`,
    label: '察觉检定 (感知)',
    ability: 'WIS',
    skill: 'perception',
    dc: nextDc,
    reason: '留意环境中的细微声响、隐藏足迹与潜在危险',
    mode: 'normal',
  };

  return {
    narrative: `${character.name} 决定「${actionText}」。随着你深入探索，四周的光线愈发幽暗，潮湿的石壁上回荡着若有若无的水滴声。突然，你的余光似乎捕捉到左侧廊柱后闪过一丝异样的微光。`,
    location,
    pendingCheck: check,
    suggestedActions: [
      '投掷察觉检定确认微光来源',
      '保持戒备并尝试与暗处对话',
      '检查脚下地面是否有隐藏机关',
    ],
  };
}
