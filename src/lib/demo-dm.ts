import type {
  AbilityKey,
  CampaignMessage,
  CharacterSheet,
  DiceRollRecord,
  DMResponsePayload,
  PendingCheck,
  SkillKey,
} from '@/types/dnd';
import { getAbilityModifier } from '@/lib/dnd-rules';

type ScenarioId = 'whispering-ruins' | 'harbor-tavern' | 'frost-monastery';

interface AdventureState {
  scenarioId: ScenarioId;
  stage: number; // 0..6 progression stages
  route: 'none' | 'puzzle' | 'stealth' | 'combat';
  cluesFound: number;
  npcTalked: boolean;
  rested: boolean;
  bossHp: number;
  bossMaxHp: number;
  bossShieldBroken: boolean;
  bossPhase: number;
  finished: boolean;
}

interface ScenarioConfig {
  id: ScenarioId;
  matchKeyword: string;
  baseArea: string;
  npcName: string;
  npcLocation: string;
  npcDialogue: string;
  npcCheck: { label: string; ability: AbilityKey; skill: SkillKey; dc: number; reason: string };
  npcRewardItem: string;
  clueLocation: string;
  clueText: string;
  clueItem: string;
  forkLocation: string;
  forkIntro: string;
  puzzleLocation: string;
  puzzleIntro: string;
  puzzleCheck: { label: string; ability: AbilityKey; skill: SkillKey; dc: number; reason: string };
  puzzleRewardItem: string;
  stealthLocation: string;
  stealthIntro: string;
  stealthCheck: { label: string; ability: AbilityKey; skill: SkillKey; dc: number; reason: string };
  stealthRewardItem: string;
  combatWingLocation: string;
  combatWingIntro: string;
  combatWingCheck: { label: string; ability: AbilityKey; skill: SkillKey; dc: number; reason: string };
  combatWingRewardItem: string;
  innerSanctumLocation: string;
  innerSanctumIntro: string;
  innerCheck: { label: string; ability: AbilityKey; skill: SkillKey; dc: number; reason: string };
  bossName: string;
  bossMaxHp: number;
  bossAc: number;
  bossLocation: string;
  bossIntro: string;
  bossPhase2Text: string;
  bossAttackName: string;
  endings: {
    perfect: { title: string; location: string; narrative: string; item: string };
    victory: { title: string; location: string; narrative: string; item: string };
    mercyOrEscape: { title: string; location: string; narrative: string; item: string };
  };
}

const SCENARIO_CONFIGS: Record<ScenarioId, ScenarioConfig> = {
  'whispering-ruins': {
    id: 'whispering-ruins',
    matchKeyword: '微光森林',
    baseArea: '微光森林',
    npcName: '受伤的商队学徒·托林',
    npcLocation: '微光森林 · 倾覆马车旁',
    npcDialogue:
      '你在灌木丛后发现了一名瑟瑟发抖的年轻商队学徒托林，他手臂缠着渗血的布条。“别往正门直接闯！”他压低声音，“我们是被一个自称‘星语者’的灰袍法师骗进来的，他唤醒了青铜哨兵，把队长和货车都抓进了地底星坛……我偷藏了一枚他在外围掉落的星纹钥匙，但我不敢再下去了。”',
    npcCheck: {
      label: '医药 / 安抚检定 (感知)',
      ability: 'WIS',
      skill: 'medicine',
      dc: 12,
      reason: '为托林处理伤口并稳定情绪，换取完整情报与关键道具',
    },
    npcRewardItem: '青铜星纹钥匙',
    clueLocation: '微光森林 · 苔藓石阶',
    clueText:
      '你蹲下身细察石阶上的拖拽痕迹与散落的青铜徽章。徽章背面刻着微小的精灵星象刻度，而地面潮湿的青苔中残留着淡蓝色奥术灰烬——说明地底的星坛法阵每隔一炷香就会脉冲一次，每次脉冲之间有短暂的魔力空窗期。',
    clueItem: '精灵星象拓片',
    forkLocation: '微光森林 · 星纹前庭',
    forkIntro:
      '穿过藤蔓垂落的石拱门，你步入宽阔的**星纹前庭**。大厅中央的石碑散发着微弱金光，左右两侧各有两条通往地底深处的岔路：\n• **左侧·密文书库**：门楣刻着上古星图，似乎隐藏着关闭星坛护盾的机关。\n• **右侧·青铜兵营**：阴影中传来金属巡逻声，若能潜行穿过或强行突破，可以直插内殿后方并夺取遗迹军械。',
    puzzleLocation: '微光森林 · 密文书库',
    puzzleIntro:
      '密文书库内堆满千年石板，三座悬浮的星象仪正逆时针缓慢旋转。中央石台上刻着一行精灵铭文：“以月为引，逆星归位，方止虚妄之潮。”你需要调整星象仪的相位，切忌触动错误的诅咒刻痕。',
    puzzleCheck: {
      label: '奥秘 / 调查检定 (智力)',
      ability: 'INT',
      skill: 'arcana',
      dc: 13,
      reason: '校准三座星象仪相位，获取削弱星坛护盾的星核共振印记',
    },
    puzzleRewardItem: '星核共振印记',
    stealthLocation: '微光森林 · 青铜兵营暗廊',
    stealthIntro:
      '青铜兵营内火盆早已熄灭，只有两具高大的青铜遗迹哨兵沿着中轴线机械巡逻。墙角的武器架上挂着一柄微光附魔短刃，而哨兵身后就是直通内殿的通风暗门。',
    stealthCheck: {
      label: '隐匿潜行检定 (敏捷)',
      ability: 'DEX',
      skill: 'stealth',
      dc: 13,
      reason: '借着廊柱阴影无声绕过青铜哨兵，顺走附魔短刃并潜入暗门',
    },
    stealthRewardItem: '星银附魔短刃',
    combatWingLocation: '微光森林 · 青铜兵营中庭',
    combatWingIntro:
      '你选择正面硬闯青铜兵营！两具青铜哨兵眼眶骤然亮起猩红魔光，沉重的青铜长戟交错砸下，石屑纷飞！',
    combatWingCheck: {
      label: '力量突击检定 (运动)',
      ability: 'STR',
      skill: 'athletics',
      dc: 13,
      reason: '以迅猛攻势击碎哨兵关节，正面打通内殿通道',
    },
    combatWingRewardItem: '青铜哨兵核心',
    innerSanctumLocation: '微光森林 · 沉星回廊',
    innerSanctumIntro:
      '越过前庭岔路，你抵达**沉星回廊**。三名神情呆滞的商队护卫被淡紫色的惑控丝线牵引着，挡在通往星坛的青铜门前。若直接开打可能会伤及无辜，但也可以尝试唤醒他们、切断魔力丝线或绕道高台。',
    innerCheck: {
      label: '游说 / 洞悉检定 (魅力)',
      ability: 'CHA',
      skill: 'persuasion',
      dc: 13,
      reason: '打破惑控低语唤醒商队护卫，避免内耗并获得他们的援助',
    },
    bossName: '堕落星象师·马洛斯',
    bossMaxHp: 32,
    bossAc: 13,
    bossLocation: '微光森林 · 失落星坛核心',
    bossIntro:
      '青铜大门轰然开启！巨大的星辰穹顶下，**堕落星象师·马洛斯**高举星陨法杖立于祭坛中央，四周悬浮着三枚旋转的奥术护盾，被捆缚的商队队长就在法阵边缘。“又一只闯入星轨的蝼蚁？”他冷笑着扬起法杖，**首领战正式打响！**',
    bossPhase2Text:
      '马洛斯发出一声怒吼，法杖顶端的星核骤然裂开！狂暴的星辉笼罩祭坛，进入**第二阶段（星陨暴走）**——他开始咏唱毁灭星瀑，空气灼热逼人！',
    bossAttackName: '星陨射线',
    endings: {
      perfect: {
        title: '完美结局 · 星灵加护，光耀凯旋',
        location: '微光森林 · 黎明林道',
        narrative:
          '马洛斯的星陨法杖应声碎裂，狂暴的魔力在你的引导下化作温柔银瀑。商队队长与全体成员安然获救，沉睡千年的星坛守护灵在晨光中向你致意，赐予你「星坛守望徽章」。你的传奇将随商队的马车传遍整片边境！',
        item: '星坛守望徽章',
      },
      victory: {
        title: '凯旋结局 · 破阵救人，满载而归',
        location: '微光森林 · 遗迹外缘',
        narrative:
          '随着最后一击落下，失落星坛的献祭法阵彻底熄灭！马洛斯在传送光阵中狼狈逃遁，而你成功解救了全部商队成员并收缴了遗迹秘图。商队队长奉上丰厚金币酬谢，你的冒险声名远扬。',
        item: '失落星坛秘图',
      },
      mercyOrEscape: {
        title: '和平 / 险胜结局 · 迷途知返',
        location: '微光森林 · 营火营地',
        narrative:
          '你的言辞与意志最终击碎了马洛斯心中的执念，他颓然放下法杖主动终止了失控的法阵，带着悔意消失在森林深处。商队全员平安脱险，夜风吹过营火，这场扣人心弦的冒险终于画上句号。',
        item: '星象师的忏悔录',
      },
    },
  },
  'harbor-tavern': {
    id: 'harbor-tavern',
    matchKeyword: '灰锚港',
    baseArea: '灰锚港',
    npcName: '断桅酒馆酒保·老鲍勃',
    npcLocation: '灰锚港 · 断桅酒馆吧台',
    npcDialogue:
      '你不动声色地凑近吧台，把鸦羽火漆信的一角露给老鲍勃看。老鲍勃手里的抹布猛地一顿，压低嗓门：“刚才那半精灵是港务巡检官的线人！红斗篷的人这三天把三号码头围得水泄不通，听说子夜要在黑帆船‘海鸦号’上交接一只会唱歌的铁木箱……”',
    npcCheck: {
      label: '游说 / 套话检定 (魅力)',
      ability: 'CHA',
      skill: 'persuasion',
      dc: 12,
      reason: '打消老鲍勃的顾虑，让他交出通往码头的暗巷钥匙与暗语',
    },
    npcRewardItem: '码头暗巷铁钥',
    clueLocation: '灰锚港 · 断桅酒馆角落',
    clueText:
      '你借着壁炉火光烘烤鸦羽密信，信纸背面竟缓缓浮现出炼金隐形墨水写就的字迹：“红斗篷首领右腕有银锚刺青；子夜三声钟响前，底舱潮汐锁唯有反向旋转三格方能开启。”',
    clueItem: '炼金密信原件',
    forkLocation: '灰锚港 · 迷雾三号码头',
    forkIntro:
      '穿过暴雨冲刷的石板暗巷，你抵达浓雾弥漫的**三号码头**。黑色风帆的「海鸦号」正停泊在泊位旁，跳板上有打手把守。前方有两条切入路线：\n• **左侧·港务货栈（调查解谜）**：堆满报关账本与封箱，能查清红斗篷背后的保护伞并破坏报警灯。\n• **右侧·船舷锚链（潜行/强攻）**：直接攀爬锚链潜入船长室，或点燃火油桶制造混乱正面夺船。',
    puzzleLocation: '灰锚港 · 港务货栈账房',
    puzzleIntro:
      '货栈账房内点着昏黄的鲸油灯，桌上锁着一本厚重的铜扣航运账本，墙边连着通向钟楼的信号铃索。若能无声破译账本并剪断警铃，红斗篷的增援就会彻底失明。',
    puzzleCheck: {
      label: '调查 / 巧手检定 (智力)',
      ability: 'INT',
      skill: 'investigation',
      dc: 13,
      reason: '破译加密航运账本并无声解除信号警铃',
    },
    puzzleRewardItem: '加密航运铁证',
    stealthLocation: '灰锚港 · 海鸦号船长室',
    stealthIntro:
      '海浪拍击船体掩盖了你的脚步声，你顺着湿滑的锚链翻上甲板，贴着舱壁摸到船长室外。里面空无一人，但桌上放着一把泛着幽蓝寒光的船长火铳与底舱钥匙。',
    stealthCheck: {
      label: '隐匿 / 巧手检定 (敏捷)',
      ability: 'DEX',
      skill: 'stealth',
      dc: 13,
      reason: '避开甲板巡哨，无声撬锁夺取底舱钥匙与海员佩刃',
    },
    stealthRewardItem: '潮汐附魔短弯刀',
    combatWingLocation: '灰锚港 · 海鸦号甲板',
    combatWingIntro:
      '你踢翻甲板火油桶，烈焰瞬间照亮雨夜！四名红斗篷走私打手怒吼着挥舞弯刀朝你围攻而来！',
    combatWingCheck: {
      label: '力量突围检定 (运动)',
      ability: 'STR',
      skill: 'athletics',
      dc: 13,
      reason: '在湿滑甲板上击退走私打手，强行控制底舱入口',
    },
    combatWingRewardItem: '红斗篷首领令牌',
    innerSanctumLocation: '灰锚港 · 海鸦号底舱',
    innerSanctumIntro:
      '潜入摇晃的**海鸦号底舱**，那只传闻中的铁木秘匣正发出鲸鸣般的低沉共鸣！一名被绑在桅杆上的港务巡检官正焦急地朝你眨眼，而头顶传来急促的脚步声——红斗篷首领正带人赶往港务钟楼！',
    innerCheck: {
      label: '巧手 / 奥秘检定 (敏捷)',
      ability: 'DEX',
      skill: 'sleight_of_hand',
      dc: 13,
      reason: '迅速解救巡检官并稳定铁木秘匣中的海渊圣物',
    },
    bossName: '红斗篷首领·维克多',
    bossMaxHp: 32,
    bossAc: 14,
    bossLocation: '灰锚港 · 港务钟楼顶层',
    bossIntro:
      '子夜钟声即将敲响，你在暴雨中登上**港务钟楼顶层**！**红斗篷首领·维克多**甩开猩红大氅，右腕银锚刺青在闪电下格外刺眼，双持寒铁细剑挡在海渊圣物前：“坏我大计者，今夜葬身海底！”**首领战爆发！**',
    bossPhase2Text:
      '维克多咬牙捏碎腰间的海雾烟弹，整座钟楼瞬间被冰冷海雾吞没！进入**第二阶段（雾夜暗杀）**，他的剑影在闪电间忽隐忽现！',
    bossAttackName: '寒铁连刺',
    endings: {
      perfect: {
        title: '完美结局 · 真相大白，港督嘉奖',
        location: '灰锚港 · 黎明港务广场',
        narrative:
          '子夜钟鸣落下，维克多被你当场制伏，铁证与海渊圣物悉数归位！次日清晨，港督当众授予你「灰锚荣誉徽章」与重金悬赏，断桅酒馆从此为你永久免单。',
        item: '灰锚荣誉徽章',
      },
      victory: {
        title: '凯旋结局 · 肃清黑帆，雾夜凯归',
        location: '灰锚港 · 断桅酒馆',
        narrative:
          '你击溃了维克多并夺回海渊圣物，红斗篷走私网一夜瓦解。虽然首领趁乱跳海遁逃，但半精灵线人奉上了丰厚酬金与鸦羽银戒，灰锚港重归安宁。',
        item: '鸦羽银戒',
      },
      mercyOrEscape: {
        title: '智取结局 · 迫降止战',
        location: '灰锚港 · 钟楼回廊',
        narrative:
          '你在港务守卫的包围圈中以铁证彻底击溃了维克多的心理防线，迫使他弃剑投降、交出所有走私赃款。一场血战在你的谋略下兵不血刃地化解！',
        item: '港务特许通行证',
      },
    },
  },
  'frost-monastery': {
    id: 'frost-monastery',
    matchKeyword: '霜脊修道院',
    baseArea: '霜脊修道院',
    npcName: '幸存的见习修士·卢卡斯',
    npcLocation: '霜脊修道院 · 礼拜堂忏悔室',
    npcDialogue:
      '你在结满冰霜的忏悔室里找到了浑身发抖的见习修士卢卡斯。“千万别靠近钟楼底层的黑冰！”他紧握圣徽，“三日前地底封印裂开，老院长带着《镇钟圣典》独自去了地下藏书室，从那以后每逢整点古钟就会无风自鸣，好像在拼命压制什么东西……”',
    npcCheck: {
      label: '安抚 / 洞悉检定 (感知)',
      ability: 'WIS',
      skill: 'insight',
      dc: 12,
      reason: '安抚卢卡斯并询问修道院密道与圣火火种的下落',
    },
    npcRewardItem: '修道院圣火火种',
    clueLocation: '霜脊修道院 · 冰封庭院',
    clueText:
      '你沿着雪地里唯一一串新鲜脚印检查，发现脚印旁滴落着尚未完全冻结的金色圣油，每隔五步还画着一枚驱魔圣印——这是老院长特意留给后来者的引路标记，指向地下藏书室与钟楼侧门。',
    clueItem: '院长的驱魔圣油',
    forkLocation: '霜脊修道院 · 寒霜回廊',
    forkIntro:
      '推开沉重的内院木门，刺骨寒潮扑面而来。**寒霜回廊**尽头分为两条通往地底与钟楼的路径：\n• **左侧·地下藏书室（解谜寻典）**：藏着记载净化古钟仪式的《镇钟圣典》，但被寒冰符文封锁。\n• **右侧·钟楼守望廊（潜行/强攻）**：游荡着被寒潮唤醒的冰霜骷髅，穿过此处可直取圣银武器库。',
    puzzleLocation: '霜脊修道院 · 地下藏书室',
    puzzleIntro:
      '地下藏书室内书架覆满幽蓝冰晶，中央石案上静静躺着泛着微光的《镇钟圣典》，四周四座圣徒雕像手持冰冷烛台，似乎必须按正确顺序点燃圣火方能解开护书结界。',
    puzzleCheck: {
      label: '宗教 / 奥秘检定 (智力)',
      ability: 'INT',
      skill: 'religion',
      dc: 13,
      reason: '按古老礼仪顺序点燃圣徒烛台，安全取出《镇钟圣典》',
    },
    puzzleRewardItem: '镇钟圣典',
    stealthLocation: '霜脊修道院 · 圣银武器库暗道',
    stealthIntro:
      '两具身披霜甲的武装骷髅在回廊中来回巡弋，而侧室圣银武器架上正供奉着一柄刻有驱邪铭文的圣银钟锤。',
    stealthCheck: {
      label: '隐匿潜行检定 (敏捷)',
      ability: 'DEX',
      skill: 'stealth',
      dc: 13,
      reason: '踩着无声雪径绕过冰霜骷髅，取走圣银钟锤',
    },
    stealthRewardItem: '圣银钟锤',
    combatWingLocation: '霜脊修道院 · 冰封守望廊',
    combatWingIntro:
      '你正面踏碎冰面迎战冰霜骷髅！冻裂的长矛裹挟着白雾刺来，寒气几乎要将你的呼吸冻结！',
    combatWingCheck: {
      label: '力量斩击检定 (运动)',
      ability: 'STR',
      skill: 'athletics',
      dc: 13,
      reason: '击碎冰霜骷髅的寒冰骨甲，夺回圣银武器',
    },
    combatWingRewardItem: '圣火祝圣战锤',
    innerSanctumLocation: '霜脊修道院 · 钟楼中层平台',
    innerSanctumIntro:
      '登上螺旋石阶来到**钟楼中层**，老院长的金色残魂正苦苦支撑着一道布满裂纹的光幕。“旅人……顶层的古钟已被凛冬魔影缠绕，唯有击碎黑冰核心或诵念圣咏，方能令钟声重归安宁……”',
    innerCheck: {
      label: '宗教 / 游说检定 (感知)',
      ability: 'WIS',
      skill: 'perception',
      dc: 13,
      reason: '承接老院长残魂的祝福，洞悉凛冬魔影的寒冰弱点',
    },
    bossName: '凛冬魔影·弗罗斯特',
    bossMaxHp: 34,
    bossAc: 13,
    bossLocation: '霜脊修道院 · 钟楼之巅',
    bossIntro:
      '推开顶层风雪呼啸的木门，巨大的青铜古钟已被黑冰死死缠绕！一道由暴雪与怨念凝聚的**凛冬魔影·弗罗斯特**挥舞冰霜巨镰从钟架扑落，整座山巅都在震颤！**首领战爆发！**',
    bossPhase2Text:
      '凛冬魔影发出撕裂风雪的尖啸，黑冰爆裂化作漫天冰刃风暴！进入**第二阶段（极寒暴风）**，古钟发出一声悲鸣般的共鸣！',
    bossAttackName: '冰霜巨镰',
    endings: {
      perfect: {
        title: '完美结局 · 钟声重归安宁，圣光净土',
        location: '霜脊修道院 · 晴空山门',
        narrative:
          '清越悠扬的圣钟声响彻霜脊群山！金色声浪击碎所有黑冰，凛冬魔影在晨曦中彻底消散。暴雪停歇，获救的修士们含泪向你致敬，并奉上代代相传的「霜脊圣钟徽记」。',
        item: '霜脊圣钟徽记',
      },
      victory: {
        title: '凯旋结局 · 重铸封印，带走秘典',
        location: '霜脊山道 · 暮雪石桥',
        narrative:
          '在你的奋战下，凛冬魔影被重新镇压回古钟深处的封印之中。修道院恢复了宁静，你带着古老秘典与丰厚谢礼踏上归途，山风中回荡着平和的余音。',
        item: '霜脊圣典抄本',
      },
      mercyOrEscape: {
        title: '净化结局 · 圣咏镇魔',
        location: '霜脊修道院 · 暖火礼拜堂',
        narrative:
          '你在狂风中诵念古老圣咏唤醒了古钟的神圣共鸣，以纯粹的信念而非杀戮净化了魔影的执念。壁炉重新燃起暖火，你的事迹被刻上了修道院的石碑。',
        item: '圣钟净化徽章',
      },
    },
  },
};

function detectScenario(scenarioText: string): ScenarioConfig {
  for (const cfg of Object.values(SCENARIO_CONFIGS)) {
    if (scenarioText.includes(cfg.matchKeyword)) return cfg;
  }
  return SCENARIO_CONFIGS['whispering-ruins'];
}

function deriveState(
  cfg: ScenarioConfig,
  location: string,
  character: CharacterSheet,
  history: CampaignMessage[]
): AdventureState {
  const dmTexts = history.filter((m) => m.role === 'dm').map((m) => m.content).join('\n');
  const finished = dmTexts.includes('本场离线剧本冒险已完结');

  const npcTalked = dmTexts.includes(cfg.npcName) || character.inventory.includes(cfg.npcRewardItem);
  const cluesFound =
    (character.inventory.includes(cfg.clueItem) ? 1 : 0) +
    (character.inventory.includes(cfg.npcRewardItem) ? 1 : 0);

  let route: AdventureState['route'] = 'none';
  if (
    location === cfg.puzzleLocation ||
    dmTexts.includes(cfg.puzzleLocation) ||
    dmTexts.includes(cfg.puzzleIntro.slice(0, 12)) ||
    character.inventory.includes(cfg.puzzleRewardItem)
  ) {
    route = 'puzzle';
  } else if (
    location === cfg.stealthLocation ||
    dmTexts.includes(cfg.stealthLocation) ||
    dmTexts.includes(cfg.stealthIntro.slice(0, 12)) ||
    character.inventory.includes(cfg.stealthRewardItem)
  ) {
    route = 'stealth';
  } else if (
    location === cfg.combatWingLocation ||
    dmTexts.includes(cfg.combatWingLocation) ||
    dmTexts.includes(cfg.combatWingIntro.slice(0, 12)) ||
    character.inventory.includes(cfg.combatWingRewardItem)
  ) {
    route = 'combat';
  }

  let stage = 0;
  if (dmTexts.includes('首领战') || location.includes(cfg.bossLocation)) {
    stage = 5;
  } else if (dmTexts.includes(cfg.innerSanctumLocation) || location.includes(cfg.innerSanctumLocation)) {
    stage = 4;
  } else if (route !== 'none') {
    const branchDone =
      character.inventory.includes(cfg.puzzleRewardItem) ||
      character.inventory.includes(cfg.stealthRewardItem) ||
      character.inventory.includes(cfg.combatWingRewardItem) ||
      dmTexts.includes('通往更深处的道路已经敞开') ||
      dmTexts.includes('勉强甩开追兵');
    stage = branchDone ? 3 : 2;
  } else if (dmTexts.includes(cfg.forkLocation) || location.includes(cfg.forkLocation)) {
    stage = 1;
  }

  // Parse Boss HP from location string if present, e.g. "(Boss HP 20/32)"
  let bossHp = cfg.bossMaxHp;
  const hpMatch = location.match(/HP\s+(\d+)\/(\d+)/);
  if (hpMatch) {
    bossHp = parseInt(hpMatch[1], 10);
  }

  const bossShieldBroken =
    dmTexts.includes('护盾彻底瓦解') ||
    character.inventory.includes(cfg.puzzleRewardItem) ||
    character.inventory.includes(cfg.npcRewardItem);
  const bossPhase = bossHp <= Math.floor(cfg.bossMaxHp / 2) ? 2 : 1;
  const rested = dmTexts.includes('短暂休整');

  return {
    scenarioId: cfg.id,
    stage,
    route,
    cluesFound,
    npcTalked,
    rested,
    bossHp,
    bossMaxHp: cfg.bossMaxHp,
    bossShieldBroken,
    bossPhase,
    finished,
  };
}

function getPrimaryCombatAbility(character: CharacterSheet): { ability: AbilityKey; label: string } {
  const cls = character.className;
  if (cls.includes('法师')) return { ability: 'INT', label: '奥术法术攻击 (智力)' };
  if (cls.includes('游荡') || cls.includes('游侠')) return { ability: 'DEX', label: '精准突袭攻击 (敏捷)' };
  if (cls.includes('牧师')) return { ability: 'WIS', label: '神圣惩击攻击 (感知)' };
  if (cls.includes('诗人')) return { ability: 'CHA', label: '魔音剑舞攻击 (魅力)' };
  return { ability: 'STR', label: '近战武器攻击 (力量)' };
}

function withDeathSaveGuard(
  character: CharacterSheet,
  reply: DMResponsePayload
): DMResponsePayload {
  if (reply.narrative.includes('本场离线剧本冒险已完结')) return reply;
  if (reply.pendingCheck?.label.includes('死亡豁免')) return reply;

  const hpDelta = reply.stateUpdates?.hpDelta ?? 0;
  const projectedHp = Math.max(0, Math.min(character.maxHp, character.hp + hpDelta));

  if (projectedHp <= 0) {
    return {
      ...reply,
      narrative: `${reply.narrative}\n\n**${character.name} 生命值归零（0/${character.maxHp}），重伤倒地！** 视线逐渐模糊，你必须立刻进行一次 **D&D 死亡豁免检定（体质 DC 10）** 来决定生死存亡！`,
      pendingCheck: {
        id: `death-save-${Date.now()}`,
        label: '死亡豁免检定 (体质)',
        ability: 'CON',
        skill: null,
        dc: 10,
        reason: '生命值归零！掷出 10 或以上即可稳住伤势重返战场，失败则行动彻底败北',
        mode: 'normal',
      },
      suggestedActions: [],
    };
  }

  return reply;
}

/**
 * Rich multi-chapter, branching-route, multi-round tactical Boss D&D 5e offline DM engine.
 * Supports free exploration, NPC dialogue, inventory potion use, short rests, route branching,
 * and multi-round Boss fights so players experience a genuine 12-20+ turn RPG session.
 */
export function generateDemoDMResponse(params: {
  character: CharacterSheet;
  scenario?: string;
  location: string;
  actionText: string;
  roll?: DiceRollRecord | null;
  history: CampaignMessage[];
}): DMResponsePayload {
  return withDeathSaveGuard(params.character, generateDemoDMResponseCore(params));
}

function generateDemoDMResponseCore(params: {
  character: CharacterSheet;
  scenario?: string;
  location: string;
  actionText: string;
  roll?: DiceRollRecord | null;
  history: CampaignMessage[];
}): DMResponsePayload {
  const { character, scenario = '', location, actionText, roll, history } = params;
  const cfg = detectScenario(scenario || location);
  const st = deriveState(cfg, location, character, history);
  const lower = actionText.toLowerCase();

  // 0. Already completed module
  if (st.finished) {
    return {
      narrative: `本场离线剧本冒险已完结！${character.name} 已在「${cfg.baseArea}」写下属于自己的传奇。\n\n你可以点击页面顶部的「切换真实 AI 模型」接入 DeepSeek / OpenAI / 通义千问，用当前角色继续完全自由的无限跑团；或返回大厅开启另外两个未体验的模组。`,
      location,
      pendingCheck: null,
      suggestedActions: ['点击顶部「切换真实 AI 模型」续写无限自由剧情'],
    };
  }

  // 0.5 Resolve Death Saving Throw when player dropped to 0 HP
  if (roll && roll.label.includes('死亡豁免')) {
    if (roll.outcome === 'crit_success' || roll.outcome === 'success') {
      const recoverHp = roll.outcome === 'crit_success' ? 4 : 2;
      const hasPotion = character.inventory.some((i) => i.includes('药水') || i.includes('药剂'));
      return {
        narrative: `${roll.outcome === 'crit_success' ? '【大成功！奇迹复苏！】' : '【死亡豁免成功！】'}${character.name} 凭借顽强的求生意志死死抓住最后一丝意识，强撑着重新站了起来（恢复 ${recoverHp} 点生命值）！此刻你命悬一线，必须立刻决定是否饮用药水或孤注一掷！`,
        location,
        pendingCheck: null,
        stateUpdates: { hpDelta: recoverHp },
        suggestedActions: [
          ...(hasPotion ? ['立刻饮用背包里的治疗药水回复生命'] : []),
          st.stage === 5 ? `咬牙继续迎战 ${cfg.bossName}` : '勉强稳住呼吸，小心翼翼地撤向掩体',
        ],
      };
    }
    const lostGold = Math.min(character.gold, 10);
    return {
      narrative: `【死亡豁免失败 · 重伤力竭】眼前彻底陷入黑暗，${character.name} 终因伤势过重倒在冰冷的地面上。所幸数小时后过路的巡林客发现了昏迷的你，将你拖回安全营地保住了性命（途中遗失 ${lostGold} 金币），但本次行动宣告失败……\n\n—— 本场离线剧本冒险已完结（战败结局 · 重伤撤退）。你可以返回大厅重新挑战，或切换真实 AI 模型开启新的冒险！`,
      location: `${cfg.baseArea} · 营地伤兵帐`,
      pendingCheck: null,
      stateUpdates: {
        ...(lostGold > 0 ? { goldDelta: -lostGold } : {}),
        location: `${cfg.baseArea} · 营地伤兵帐`,
      },
      suggestedActions: ['返回冒险大厅', '点击顶部「切换真实 AI 模型」开启新冒险'],
    };
  }

  // 0.6 Global 0-HP guard: never allow normal actions while unconscious at 0 HP
  if (character.hp <= 0) {
    return {
      narrative: `**${character.name} 当前生命值为 0/${character.maxHp}，正处于濒死倒地状态！** 在采取任何其他行动前，你必须先进行一次 **D&D 死亡豁免检定（体质 DC 10）**！`,
      location,
      pendingCheck: {
        id: `death-save-${Date.now()}`,
        label: '死亡豁免检定 (体质)',
        ability: 'CON',
        skill: null,
        dc: 10,
        reason: '生命值归零！掷出 10 或以上即可稳住伤势重返战场，失败则行动彻底败北',
        mode: 'normal',
      },
      suggestedActions: [],
    };
  }

  // 1. Universal Action: Use Healing Potion anytime!
  if (/(药水|治疗|喝药|回血)/.test(lower) && !roll) {
    const potionName = character.inventory.find((i) => i.includes('药水') || i.includes('药剂'));
    if (potionName) {
      const healAmount = Math.min(character.maxHp - character.hp, 8);
      return {
        narrative: `${character.name} 迅速拔开「${potionName}」的木塞一饮而尽！温暖的赤红灵液流遍四肢百骸，你的伤口以肉眼可见的速度愈合（回复 ${healAmount > 0 ? healAmount : 0} 点生命值）。`,
        location,
        pendingCheck: null,
        stateUpdates: {
          hpDelta: healAmount,
          removeItems: [potionName],
        },
        suggestedActions:
          st.stage === 5
            ? [
                `趁机向${cfg.bossName}发起猛攻`,
                '观察首领破绽并准备反击',
                '尝试以言辞或秘法瓦解首领战意',
              ]
            : ['继续推进当前探索', '检查随身线索与装备'],
      };
    }
    return {
      narrative: `${character.name} 翻找行囊，但里面已经没有剩余的治疗药水了。你需要更谨慎地规划接下来的行动，或在安全处尝试短暂休整。`,
      location,
      pendingCheck: null,
      suggestedActions:
        st.stage === 5
          ? [`集中精力迎战${cfg.bossName}`, '寻找掩体伺机反击']
          : ['寻找安全角落短暂休整', '继续向前探索'],
    };
  }

  // 2. Universal Action: Short Rest outside Boss combat
  if (/(休整|休息|喘口气|包扎)/.test(lower) && st.stage < 5 && !roll) {
    if (st.rested) {
      return {
        narrative: `四周的危机正在逼近，你已经没有时间再次长休了。${character.name} 整了整护甲，决定立刻继续前行。`,
        location,
        pendingCheck: null,
        suggestedActions: ['继续深入探索前方的区域', '留意四周隐藏的线索'],
      };
    }
    const heal = Math.min(character.maxHp - character.hp, 4);
    return {
      narrative: `${character.name} 找了一处隐蔽的石柱阴影坐下短暂休整，擦拭兵刃并重新包扎擦伤（恢复 ${heal} 点生命值）。片刻后，远处的异响再次提醒你时间紧迫。`,
      location,
      pendingCheck: null,
      stateUpdates: heal > 0 ? { hpDelta: heal } : null,
      suggestedActions: ['整理装备，继续深入核心区域', '先侦察前方动静再行动'],
    };
  }

  // =========================================================================
  // STAGE 5: MULTI-ROUND TACTICAL BOSS FIGHT
  // =========================================================================
  if (st.stage === 5) {
    const combatStat = getPrimaryCombatAbility(character);
    const hasBonusWeapon =
      character.inventory.includes(cfg.stealthRewardItem) ||
      character.inventory.includes(cfg.combatWingRewardItem);
    const hasShieldCounter =
      character.inventory.includes(cfg.puzzleRewardItem) ||
      character.inventory.includes(cfg.npcRewardItem);

    // Resolving a Boss combat roll
    if (roll) {
      const isParley = roll.label.includes('游说') || roll.label.includes('动摇') || roll.label.includes('圣咏');
      const isTactical = roll.label.includes('破绽') || roll.label.includes('解印') || roll.label.includes('奥秘');

      // Peaceful / Ritual victory path on high success when boss is below 60% HP or Crit
      if (isParley && (roll.outcome === 'crit_success' || (roll.outcome === 'success' && st.bossHp <= Math.ceil(st.bossMaxHp * 0.65)))) {
        const end = cfg.endings.mercyOrEscape;
        return {
          narrative: `${end.narrative}\n\n—— 本场离线剧本冒险已完结（${end.title}）。点击顶部「切换真实 AI 模型」即可用当前角色继续无限自由的史诗续篇！`,
          location: end.location,
          pendingCheck: null,
          stateUpdates: {
            xpDelta: 140,
            goldDelta: 50,
            addItems: [end.item],
            location: end.location,
          },
          suggestedActions: ['点击顶部「切换真实 AI 模型」续写无限自由剧情'],
        };
      }

      // Compute damage to Boss
      let dmgToBoss = 0;
      let dmgToPlayer = 0;
      let combatNarration = '';

      if (roll.outcome === 'crit_success') {
        dmgToBoss = (hasBonusWeapon ? 15 : 12) + Math.max(1, getAbilityModifier(character.abilities[combatStat.ability]));
        combatNarration = `【大成功！致命一击！】${character.name} 抓住转瞬即逝的空档全力爆发，对 ${cfg.bossName} 造成高达 ${dmgToBoss} 点重创！对手踉跄后退，攻势彻底被打断！`;
      } else if (roll.outcome === 'success') {
        if (isTactical) {
          dmgToBoss = 9 + (hasShieldCounter ? 4 : 0);
          combatNarration = `检定成功！你精准击中能量节点，${cfg.bossName} 的护盾剧烈震荡并受到 ${dmgToBoss} 点反噬伤害（护盾彻底瓦解）！`;
        } else {
          dmgToBoss = (hasBonusWeapon ? 10 : 7) + Math.max(1, getAbilityModifier(character.abilities[combatStat.ability]));
          dmgToPlayer = st.bossPhase === 2 ? 2 : 1;
          combatNarration = `命中！${character.name} 稳健压制了 ${cfg.bossName}，造成 ${dmgToBoss} 点伤害！对方在反扑中以「${cfg.bossAttackName}」擦伤了你（HP -${dmgToPlayer}）。`;
        }
      } else if (roll.outcome === 'failure') {
        dmgToBoss = isParley ? 0 : 2;
        dmgToPlayer = st.bossPhase === 2 ? 4 : 3;
        combatNarration = `检定失利！${cfg.bossName} 侧身避开了你的主要攻势（仅受 ${dmgToBoss} 点擦伤），顺势反手挥出凌厉的「${cfg.bossAttackName}」，击中你的侧腹（HP -${dmgToPlayer}）！`;
      } else {
        dmgToPlayer = st.bossPhase === 2 ? 5 : 4;
        combatNarration = `【大失败！】你的招式露出破绽，${cfg.bossName} 抓住机会发动致命的「${cfg.bossAttackName}」，将你震退数步（HP -${dmgToPlayer}）！`;
      }

      const nextBossHp = Math.max(0, st.bossHp - dmgToBoss);

      // Boss defeated!
      if (nextBossHp <= 0) {
        const isPerfect = character.hp - dmgToPlayer >= Math.ceil(character.maxHp * 0.5) && st.cluesFound > 0;
        const end = isPerfect ? cfg.endings.perfect : cfg.endings.victory;
        return {
          narrative: `${combatNarration}\n\n随着这决定性的一击落下，**${cfg.bossName}** 彻底倒下！\n\n${end.narrative}\n\n—— 本场离线剧本冒险已完结（${end.title}）。点击顶部「切换真实 AI 模型」即可用当前角色继续无限自由的史诗续篇！`,
          location: end.location,
          pendingCheck: null,
          stateUpdates: {
            ...(dmgToPlayer > 0 ? { hpDelta: -dmgToPlayer } : {}),
            xpDelta: isPerfect ? 180 : 130,
            goldDelta: isPerfect ? 75 : 45,
            addItems: [end.item],
            location: end.location,
          },
          suggestedActions: ['点击顶部「切换真实 AI 模型」续写无限自由剧情'],
        };
      }

      const remainingPlayerHp = Math.max(0, character.hp - dmgToPlayer);
      if (remainingPlayerHp <= 0) {
        return {
          narrative: `${combatNarration}\n\n**${character.name} 生命值归零，重伤倒地！** 视线逐渐模糊，你必须立刻进行一次 **D&D 死亡豁免检定（DC 10）** 来决定生死存亡！`,
          location: `${cfg.bossLocation} (Boss HP ${nextBossHp}/${st.bossMaxHp})`,
          pendingCheck: {
            id: `death-save-${Date.now()}`,
            label: '死亡豁免检定 (体质)',
            ability: 'CON',
            skill: null,
            dc: 10,
            reason: '生命值归零！掷出 10 或以上即可稳住伤势重返战场，失败则行动彻底败北',
            mode: 'normal',
          },
          stateUpdates: {
            ...(dmgToPlayer > 0 ? { hpDelta: -dmgToPlayer } : {}),
            location: `${cfg.bossLocation} (Boss HP ${nextBossHp}/${st.bossMaxHp})`,
          },
          suggestedActions: [],
        };
      }

      // Check Phase 2 transition
      const enteringPhase2 = st.bossPhase === 1 && nextBossHp <= Math.floor(st.bossMaxHp / 2);
      const nextLoc = `${cfg.bossLocation} (Boss HP ${nextBossHp}/${st.bossMaxHp})`;
      const phaseNote = enteringPhase2 ? `\n\n${cfg.bossPhase2Text}` : '';

      const hasPotion = character.inventory.some((i) => i.includes('药水') || i.includes('药剂'));
      const actions = [
        `继续以${combatStat.label.split(' ')[0]}猛攻 ${cfg.bossName}`,
        '寻找法阵/环境破绽进行战术反击',
        `趁对手受创，高声动摇 ${cfg.bossName} 的战意`,
        ...(hasPotion && character.hp - dmgToPlayer <= Math.ceil(character.maxHp * 0.6)
          ? ['立刻饮用背包里的治疗药水回复生命']
          : []),
      ];

      return {
        narrative: `${combatNarration}${phaseNote}\n\n当前战况：${cfg.bossName} 剩余生命 **${nextBossHp}/${st.bossMaxHp}**。请决定你的下一回合战术！`,
        location: nextLoc,
        pendingCheck: null,
        stateUpdates: {
          ...(dmgToPlayer > 0 ? { hpDelta: -dmgToPlayer } : {}),
          xpDelta: 15,
          location: nextLoc,
        },
        suggestedActions: actions,
      };
    }

    // Player chooses next Boss combat turn action -> emit tactical check
    if (/(动摇|说服|劝降|圣咏|交涉|谈判)/.test(lower)) {
      const dc = st.bossHp <= Math.floor(st.bossMaxHp * 0.65) ? 13 : 16;
      return {
        narrative: `${character.name} 在交锋间隙高声喝止，试图用真相与信念击溃 ${cfg.bossName} 的心防！对方动作微微一滞，眼神闪过一丝动摇。`,
        location,
        pendingCheck: {
          id: `boss-parley-${Date.now()}`,
          label: '首领战 · 游说动摇检定 (魅力)',
          ability: 'CHA',
          skill: 'persuasion',
          dc,
          reason: `瓦解 ${cfg.bossName} 的战意（首领血量越低越容易成功）`,
          mode: hasShieldCounter ? 'advantage' : 'normal',
        },
        suggestedActions: ['投掷魅力检定尝试不战而屈人之兵'],
      };
    }

    if (/(破绽|法阵|环境|奥秘|观察|反击|护盾)/.test(lower)) {
      return {
        narrative: `${character.name} 冷静拉开距离，目光迅速扫过 ${cfg.bossName} 的护盾回路与四周环境，寻找一击破防的致命节点！`,
        location,
        pendingCheck: {
          id: `boss-tactic-${Date.now()}`,
          label: '首领战 · 破绽洞察 / 奥秘检定 (智力)',
          ability: 'INT',
          skill: 'arcana',
          dc: hasShieldCounter ? 11 : 13,
          reason: '破解首领护盾并造成大量反噬伤害',
          mode: hasShieldCounter ? 'advantage' : 'normal',
        },
        suggestedActions: ['投掷检定瓦解首领护盾'],
      };
    }

    // Default Boss Attack
    return {
      narrative: `${character.name} 抓住战机欺身上前，向 ${cfg.bossName} 发起正面攻势！${hasBonusWeapon ? '你手中的遗迹附魔武器泛起耀眼光芒，为你带来额外精准加成！' : ''}`,
      location,
      pendingCheck: {
        id: `boss-atk-${Date.now()}`,
        label: `首领战 · ${combatStat.label}`,
        ability: combatStat.ability,
        skill: combatStat.ability === 'STR' ? 'athletics' : combatStat.ability === 'DEX' ? 'acrobatics' : 'arcana',
        dc: hasBonusWeapon ? cfg.bossAc - 1 : cfg.bossAc,
        reason: `击穿 ${cfg.bossName} 的防御（AC ${cfg.bossAc}）造成伤害`,
        mode: hasBonusWeapon ? 'advantage' : 'normal',
      },
      suggestedActions: ['投掷攻击检定对首领造成伤害'],
    };
  }

  // =========================================================================
  // STAGE 4: INNER SANCTUM -> LEAD INTO BOSS FIGHT
  // =========================================================================
  if (st.stage === 4) {
    if (roll) {
      const success = roll.outcome === 'crit_success' || roll.outcome === 'success';
      const bonusMsg = success
        ? `检定成功！你顺利化解了内殿守卫危机，并获得了针对 ${cfg.bossName} 的关键先手优势！`
        : `检定未通过，你在混乱中擦伤了手臂（HP -2），但仍咬牙冲破了最后一道防线！`;

      const bossLoc = `${cfg.bossLocation} (Boss HP ${cfg.bossMaxHp}/${cfg.bossMaxHp})`;
      return {
        narrative: `${bonusMsg}\n\n${cfg.bossIntro}`,
        location: bossLoc,
        pendingCheck: null,
        stateUpdates: {
          ...(success ? { xpDelta: 45 } : { hpDelta: -2, xpDelta: 25 }),
          location: bossLoc,
        },
        suggestedActions: [
          `率先向 ${cfg.bossName} 发起猛攻`,
          '先观察首领护盾与法阵的致命破绽',
          `尝试高声质问并动摇 ${cfg.bossName}`,
        ],
      };
    }

    if (/(直接|闯入|推门|冲进|面见)/.test(lower)) {
      const bossLoc = `${cfg.bossLocation} (Boss HP ${cfg.bossMaxHp}/${cfg.bossMaxHp})`;
      return {
        narrative: `${character.name} 不再迟疑，一把推开沉重的内殿大门！\n\n${cfg.bossIntro}`,
        location: bossLoc,
        pendingCheck: null,
        stateUpdates: { location: bossLoc },
        suggestedActions: [
          `率先向 ${cfg.bossName} 发起猛攻`,
          '先观察首领护盾与法阵的致命破绽',
          `尝试高声质问并动摇 ${cfg.bossName}`,
        ],
      };
    }

    return {
      narrative: `${character.name} 决定先稳妥处理眼前的内殿危机。你深吸一口气，准备按照自己的方式打开通往最终决战的道路。`,
      location: cfg.innerSanctumLocation,
      pendingCheck: {
        id: `inner-check-${Date.now()}`,
        label: cfg.innerCheck.label,
        ability: cfg.innerCheck.ability,
        skill: cfg.innerCheck.skill,
        dc: cfg.innerCheck.dc,
        reason: cfg.innerCheck.reason,
        mode: 'normal',
      },
      suggestedActions: ['投掷检定化解内殿危机'],
    };
  }

  // =========================================================================
  // STAGE 3: AFTER BRANCH COMPLETED -> ADVANCE TO INNER SANCTUM
  // =========================================================================
  if (st.stage === 3) {
    return {
      narrative: `${cfg.innerSanctumIntro}\n\n在踏入最终首领大厅之前，你可以选择先化解眼前的内殿危机、稍作休整恢复状态，或者直接推门直面幕后黑手。`,
      location: cfg.innerSanctumLocation,
      pendingCheck: null,
      stateUpdates: { location: cfg.innerSanctumLocation },
      suggestedActions: [
        '尝试化解眼前的内殿危机（触发检定）',
        '在阴影中短暂休整并检查药水',
        '不再等待，直接推门直面幕后黑手',
      ],
    };
  }

  // =========================================================================
  // STAGE 2: INSIDE CHOSEN BRANCH (PUZZLE / STEALTH / COMBAT WING)
  // =========================================================================
  if (st.stage === 2) {
    const rewardItem =
      st.route === 'puzzle'
        ? cfg.puzzleRewardItem
        : st.route === 'stealth'
          ? cfg.stealthRewardItem
          : cfg.combatWingRewardItem;

    if (roll) {
      // Resolving follow-up emergency escape check after a failed branch attempt
      if (roll.label.includes('紧急突围')) {
        if (roll.outcome === 'crit_success' || roll.outcome === 'success') {
          return {
            narrative: `【突围成功！】你在千钧一发之际翻滚穿过正在闭合的石门，勉强甩开追兵！虽然没能拿到这片区域的隐藏战利品，但你总算保住了性命并抵达内殿前廊。`,
            location,
            pendingCheck: null,
            stateUpdates: { xpDelta: 20 },
            suggestedActions: [
              '赶紧短暂休整或饮用药水恢复状态',
              '整理心情，继续深入内殿',
            ],
          };
        }
        const extraDmg = 3;
        const leftHp = Math.max(0, character.hp - extraDmg);
        if (leftHp <= 0) {
          return {
            narrative: `【突围失败！】追兵的重击狠狠砸在你的背上（HP -${extraDmg}），**${character.name} 生命值归零，重伤倒地！** 请立刻进行 **死亡豁免检定（DC 10）**！`,
            location,
            pendingCheck: {
              id: `death-save-${Date.now()}`,
              label: '死亡豁免检定 (体质)',
              ability: 'CON',
              skill: null,
              dc: 10,
              reason: '生命值归零！掷出 10 或以上即可勉强挣扎脱险，失败则行动败北',
              mode: 'normal',
            },
            stateUpdates: { hpDelta: -extraDmg },
            suggestedActions: [],
          };
        }
        return {
          narrative: `【突围受挫！】你在逃窜时又挨了追兵一记狠击（HP -${extraDmg}），狼狈撞开暗门滚入内殿前廊，勉强甩开追兵！此刻伤势不轻，建议先处理伤口。`,
          location,
          pendingCheck: null,
          stateUpdates: { hpDelta: -extraDmg, xpDelta: 10 },
          suggestedActions: [
            '立刻饮用治疗药水或短暂休整',
            '强忍伤痛，继续深入内殿',
          ],
        };
      }

      if (roll.outcome === 'crit_success' || roll.outcome === 'success') {
        return {
          narrative: `${roll.outcome === 'crit_success' ? '【大成功！】' : '检定成功！'}你的策略大获全胜！你成功获得了关键战利品「${rewardItem}」（将在最终首领战中为你提供巨大优势），通往更深处的道路已经敞开！`,
          location,
          pendingCheck: null,
          stateUpdates: {
            xpDelta: roll.outcome === 'crit_success' ? 60 : 40,
            goldDelta: 20,
            addItems: [rewardItem],
          },
          suggestedActions: [
            `带着「${rewardItem}」继续深入内殿`,
            '先在安全处短暂休整再出发',
          ],
        };
      }

      // First branch check failed -> real dramatic consequence + forced emergency escape check!
      const dmg = roll.outcome === 'crit_failure' ? 5 : 4;
      const lostGold = st.route === 'combat' ? Math.min(character.gold, 5) : 0;
      const failText =
        st.route === 'stealth'
          ? `【潜行暴露！】你的靴底踢翻了地上的青铜护盾，刺耳的金属撞击声响彻暗廊！巡逻守卫瞬间锁定了你的位置，一道凌厉的挥砍划破你的侧腹（HP -${dmg}），你**彻底错失了「${rewardItem}」**，而且守卫正从两侧合围！`
          : st.route === 'puzzle'
            ? `【机关反噬！】错误的星象相位瞬间引爆了防御结界！炽热的奥术雷弧劈中你的胸口（HP -${dmg}），「${rewardItem}」在能量震荡中彻底碎裂，头顶的石块开始轰隆崩塌！`
            : `【强攻受阻！】守卫沉重的长戟正面震飞了你的格挡（HP -${dmg}${lostGold > 0 ? `，混乱中遗失 ${lostGold} 金币` : ''}），你被逼退至墙角，**未能夺取「${rewardItem}」**，必须立刻突围！`;

      const leftHp = Math.max(0, character.hp - dmg);
      if (leftHp <= 0) {
        return {
          narrative: `${failText}\n\n**${character.name} 生命值归零，重伤倒地！** 请立刻进行 **死亡豁免检定（DC 10）**！`,
          location,
          pendingCheck: {
            id: `death-save-${Date.now()}`,
            label: '死亡豁免检定 (体质)',
            ability: 'CON',
            skill: null,
            dc: 10,
            reason: '生命值归零！掷出 10 或以上稳住伤势，失败则行动败北',
            mode: 'normal',
          },
          stateUpdates: {
            hpDelta: -dmg,
            ...(lostGold > 0 ? { goldDelta: -lostGold } : {}),
          },
          suggestedActions: [],
        };
      }

      return {
        narrative: `${failText}\n\n危急关头，你必须立刻掷骰**紧急突围**，否则将被守卫与落石彻底困死！`,
        location,
        pendingCheck: {
          id: `escape-${Date.now()}`,
          label: '紧急突围 / 特技闪避检定 (敏捷)',
          ability: 'DEX',
          skill: 'acrobatics',
          dc: 13,
          reason: '从守卫合围与机关反噬中强行杀出重围，避免再次重创',
          mode: 'normal',
        },
        stateUpdates: {
          hpDelta: -dmg,
          ...(lostGold > 0 ? { goldDelta: -lostGold } : {}),
        },
        suggestedActions: [],
      };
    }

    const activeCheck =
      st.route === 'puzzle'
        ? cfg.puzzleCheck
        : st.route === 'stealth'
          ? cfg.stealthCheck
          : cfg.combatWingCheck;

    return {
      narrative: `${character.name} 仔细评估眼前的局势，决定立刻动手突破这道难关！`,
      location,
      pendingCheck: {
        id: `branch-check-${Date.now()}`,
        label: activeCheck.label,
        ability: activeCheck.ability,
        skill: activeCheck.skill,
        dc: activeCheck.dc,
        reason: activeCheck.reason,
        mode: st.cluesFound > 0 ? 'advantage' : 'normal',
      },
      suggestedActions: [],
    };
  }

  // =========================================================================
  // STAGE 1: AT THE FORK (CHOOSE PUZZLE WING / STEALTH WING / COMBAT WING)
  // =========================================================================
  if (st.stage === 1) {
    if (/(左|书库|解谜|账房|藏书|符文|机关|调查)/.test(lower)) {
      return {
        narrative: `${cfg.puzzleIntro}\n\n${st.cluesFound > 0 ? '（得益于你之前收集的线索，此次检定将获得**优势**！）' : ''}`,
        location: cfg.puzzleLocation,
        pendingCheck: {
          id: `puzzle-${Date.now()}`,
          label: cfg.puzzleCheck.label,
          ability: cfg.puzzleCheck.ability,
          skill: cfg.puzzleCheck.skill,
          dc: cfg.puzzleCheck.dc,
          reason: cfg.puzzleCheck.reason,
          mode: st.cluesFound > 0 ? 'advantage' : 'normal',
        },
        stateUpdates: { location: cfg.puzzleLocation },
        suggestedActions: [],
      };
    }

    if (/(潜行|暗廊|锚链|悄悄|偷|武器库|船长室)/.test(lower)) {
      return {
        narrative: `${cfg.stealthIntro}`,
        location: cfg.stealthLocation,
        pendingCheck: {
          id: `stealth-${Date.now()}`,
          label: cfg.stealthCheck.label,
          ability: cfg.stealthCheck.ability,
          skill: cfg.stealthCheck.skill,
          dc: cfg.stealthCheck.dc,
          reason: cfg.stealthCheck.reason,
          mode: 'normal',
        },
        stateUpdates: { location: cfg.stealthLocation },
        suggestedActions: [],
      };
    }

    if (/(强攻|正面|硬闯|战斗|打|火油|踢翻)/.test(lower)) {
      return {
        narrative: `${cfg.combatWingIntro}`,
        location: cfg.combatWingLocation,
        pendingCheck: {
          id: `combatwing-${Date.now()}`,
          label: cfg.combatWingCheck.label,
          ability: cfg.combatWingCheck.ability,
          skill: cfg.combatWingCheck.skill,
          dc: cfg.combatWingCheck.dc,
          reason: cfg.combatWingCheck.reason,
          mode: 'normal',
        },
        stateUpdates: { location: cfg.combatWingLocation },
        suggestedActions: [],
      };
    }

    return {
      narrative: `${cfg.forkIntro}`,
      location: cfg.forkLocation,
      pendingCheck: null,
      suggestedActions: [
        '走左侧路线：探索解谜区域，寻找削弱首领的秘密',
        '走右侧暗道：潜行绕过守卫，窃取附魔武器',
        '正面强攻右侧守卫，强行杀出一条血路',
      ],
    };
  }

  // =========================================================================
  // STAGE 0: OPENING EXPLORATION, NPC DIALOGUE & CLUE GATHERING
  // =========================================================================
  if (roll) {
    const success = roll.outcome === 'crit_success' || roll.outcome === 'success';
    if (success) {
      return {
        narrative: `${roll.outcome === 'crit_success' ? '【大成功！】' : '检定成功！'}${cfg.npcName} 对你充满信任，郑重地将「${cfg.npcRewardItem}」交到你手中，并为你指明了通往核心区域的捷径！\n\n准备就绪后，你可以立刻动身前往**${cfg.forkLocation}**。`,
        location: cfg.npcLocation,
        pendingCheck: null,
        stateUpdates: {
          xpDelta: 35,
          goldDelta: 10,
          addItems: [cfg.npcRewardItem],
        },
        suggestedActions: [
          `前往${cfg.forkLocation}，正式深入冒险`,
          '顺便再仔细调查周围散落的痕迹与线索',
        ],
      };
    }
    const ambushDmg = roll.outcome === 'crit_failure' ? 4 : 3;
    return {
      narrative: `【交涉失败！】${cfg.npcName} 惊慌失措地推开你，拒绝交出「${cfg.npcRewardItem}」并转身逃入暗处！你们的争执声惊动了附近游荡的暗哨，一支冷箭从阴影中射出擦伤了你的手臂（HP -${ambushDmg}）！`,
      location: cfg.npcLocation,
      pendingCheck: null,
      stateUpdates: { hpDelta: -ambushDmg, xpDelta: 10 },
      suggestedActions: [
        `强忍伤痛，前往${cfg.forkLocation}深入冒险`,
        '先仔细调查周围散落的痕迹与线索',
        '找处隐蔽角落短暂休整一下',
      ],
    };
  }

  // Talk to NPC
  if (/(人|对话|打听|学徒|酒保|修士|交谈|询问|npc)/.test(lower) && !st.npcTalked) {
    return {
      narrative: `${cfg.npcDialogue}\n\n你可以尝试帮助或说服他，以换取关键道具「${cfg.npcRewardItem}」；也可以直接告别前往主区域。`,
      location: cfg.npcLocation,
      pendingCheck: {
        id: `npc-check-${Date.now()}`,
        label: cfg.npcCheck.label,
        ability: cfg.npcCheck.ability,
        skill: cfg.npcCheck.skill,
        dc: cfg.npcCheck.dc,
        reason: cfg.npcCheck.reason,
        mode: 'normal',
      },
      stateUpdates: { location: cfg.npcLocation },
      suggestedActions: [
        '投掷检定帮助/说服对方获取关键道具',
        `暂不耽搁，直接前往${cfg.forkLocation}`,
      ],
    };
  }

  // Inspect clues (free exploration reward, no forced jump!)
  if (/(线索|调查|痕迹|检查|观察|脚印|密信|环境|仔细)/.test(lower) && !character.inventory.includes(cfg.clueItem)) {
    return {
      narrative: `${cfg.clueText}\n\n你将「${cfg.clueItem}」收入行囊——这份情报在后续解谜与决战中将为你提供**掷骰优势**！`,
      location: cfg.clueLocation,
      pendingCheck: null,
      stateUpdates: {
        xpDelta: 25,
        addItems: [cfg.clueItem],
        location: cfg.clueLocation,
      },
      suggestedActions: [
        !st.npcTalked ? `寻找附近的知情者（${cfg.npcName.split('·')[0]}）打听情报` : `动身前往${cfg.forkLocation}`,
        `立刻前往${cfg.forkLocation}，选择突破路线`,
      ],
    };
  }

  // Advance to the Fork (Stage 1)
  return {
    narrative: `${cfg.forkIntro}`,
    location: cfg.forkLocation,
    pendingCheck: null,
    stateUpdates: { location: cfg.forkLocation },
    suggestedActions: [
      '走左侧路线：探索解谜区域，寻找削弱首领的秘密',
      '走右侧暗道：潜行绕过守卫，窃取附魔武器',
      '正面强攻右侧守卫，强行杀出一条血路',
    ],
  };
}
