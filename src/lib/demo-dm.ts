import type {
  AbilityKey,
  CampaignMessage,
  CharacterSheet,
  DiceRollRecord,
  DMResponsePayload,
  PendingCheck,
  SkillKey,
} from '@/types/dnd';

type IntentKind = 'stealth' | 'social' | 'arcana' | 'combat' | 'explore';

interface ActBranch {
  narrative: string;
  checkLabel: string;
  ability: AbilityKey;
  skill: SkillKey;
  dc: number;
  reason: string;
  suggestedActions: string[];
}

interface ScenarioAct {
  actTitle: string;
  location: string;
  branches: Record<IntentKind, ActBranch>;
  outcomes: {
    crit_success: {
      narrative: string;
      hpDelta?: number;
      xpDelta: number;
      goldDelta?: number;
      addItems?: string[];
    };
    success: {
      narrative: string;
      hpDelta?: number;
      xpDelta: number;
      goldDelta?: number;
      addItems?: string[];
    };
    failure: {
      narrative: string;
      hpDelta: number;
      xpDelta: number;
    };
    crit_failure: {
      narrative: string;
      hpDelta: number;
      xpDelta: number;
    };
  };
  nextPrompts: string[];
}

interface ScenarioScript {
  id: string;
  matchKeyword: string;
  acts: ScenarioAct[];
  endings: {
    triumph: {
      title: string;
      location: string;
      narrative: string;
      xpDelta: number;
      goldDelta: number;
      addItems: string[];
    };
    bittersweet: {
      title: string;
      location: string;
      narrative: string;
      xpDelta: number;
      goldDelta: number;
      addItems: string[];
    };
    narrowEscape: {
      title: string;
      location: string;
      narrative: string;
      hpDelta: number;
      xpDelta: number;
    };
  };
}

function detectIntent(text: string): IntentKind {
  const s = text.toLowerCase();
  if (/(潜行|悄悄|隐藏|偷|窥探|暗中|尾随|绕后|撬锁)/.test(s)) return 'stealth';
  if (/(交涉|说服|质问|谈判|安抚|对话|打听|套话|威吓|表明|沟通)/.test(s)) return 'social';
  if (/(符文|法阵|奥秘|调查|古籍|铭文|破解|检查|线索|解咒|星象|研究)/.test(s)) return 'arcana';
  if (/(攻击|战斗|武器|正面|强攻|冲锋|格挡|迎击|破门|挥剑|施法轰)/.test(s)) return 'combat';
  return 'explore';
}

const SCRIPTS: ScenarioScript[] = [
  {
    id: 'whispering-ruins',
    matchKeyword: '微光森林',
    acts: [
      {
        actTitle: '第一幕 · 遗迹前庭',
        location: '微光森林 · 星纹前庭',
        branches: {
          stealth: {
            narrative:
              '【第一幕 · 星纹前庭】你借着藤蔓阴影悄然滑下石阶。前庭中央立着两具巡逻的青铜遗迹哨兵，地面刻满微光星轨，商队遗落的货箱就堆在祭坛左侧。',
            checkLabel: '隐匿检定 (敏捷)',
            ability: 'DEX',
            skill: 'stealth',
            dc: 12,
            reason: '避开青铜哨兵的视野，悄无声息地接近商队货箱',
            suggestedActions: ['投掷隐匿检定绕过哨兵', '改用调查检查星轨机关'],
          },
          social: {
            narrative:
              '【第一幕 · 星纹前庭】你试着高声呼喊失踪商队的名字。回声在石穹中荡开，一名被困在石柱后的年轻商队学徒探出头，惊恐地朝你比划噤声手势——两具青铜哨兵正朝这边转头！',
            checkLabel: '游说 / 安抚检定 (魅力)',
            ability: 'CHA',
            skill: 'persuasion',
            dc: 12,
            reason: '迅速稳住惊慌的学徒，让他配合你撤入掩体并交代情报',
            suggestedActions: ['投掷游说检定稳住学徒', '立刻拔出武器迎战哨兵'],
          },
          arcana: {
            narrative:
              '【第一幕 · 星纹前庭】你蹲下身细察地面流动的淡金星纹，发现它们构成了一座上古精灵的识别法阵。商队显然误触了外围节点，才唤醒了沉睡的青铜守卫。',
            checkLabel: '奥秘检定 (智力)',
            ability: 'INT',
            skill: 'arcana',
            dc: 12,
            reason: '逆向改写外围星纹，暂时休眠前庭的守卫法阵',
            suggestedActions: ['投掷奥秘检定休眠法阵', '沿着安全边缘继续深入'],
          },
          combat: {
            narrative:
              '【第一幕 · 星纹前庭】你果断亮出兵刃冲入前庭！青铜哨兵眼眶骤然亮起红光，沉重的戟刃带着破风声朝你横扫而来，空气中弥漫着古老金属的震颤。',
            checkLabel: '力量冲击检定 (运动)',
            ability: 'STR',
            skill: 'athletics',
            dc: 13,
            reason: '抢占先手击溃青铜哨兵的平衡，抢夺通道控制权',
            suggestedActions: ['投掷力量检定迎面破敌', '翻滚寻找石柱掩体'],
          },
          explore: {
            narrative:
              '【第一幕 · 星纹前庭】你沿苔藓石阶步入半塌的穹顶大厅。潮湿的空气中混杂着臭氧与旧羊皮纸的气味，地面的青铜星轨一路延伸至深处那扇刻满月相浮雕的大门。',
            checkLabel: '察觉检定 (感知)',
            ability: 'WIS',
            skill: 'perception',
            dc: 12,
            reason: '辨别大厅中隐藏的压板陷阱与商队留下的记号',
            suggestedActions: ['投掷察觉检定搜寻线索', '上前检查月相浮雕大门'],
          },
        },
        outcomes: {
          crit_success: {
            narrative:
              '【大成功！】你的行动行云流水！不仅完美避开了所有隐患，还在石阶暗格中发现了商队队长留下的「星盘残片」与一袋金币，通往内殿的密门也随之悄然开启。',
            xpDelta: 50,
            goldDelta: 20,
            addItems: ['星盘残片'],
          },
          success: {
            narrative:
              '检定成功！你稳妥地穿过星纹前庭，从残破的商队账本中确认：他们是被一名堕落的星象师引诱进遗迹深处，用来献祭重启古代星坛的。',
            xpDelta: 30,
          },
          failure: {
            narrative:
              '检定未通过。一枚松动的地砖突然下陷，墙壁射出的奥术飞弹擦伤了你的手臂（HP -2），好在你及时滚入石柱后方，勉强抵达内殿入口。',
            hpDelta: -2,
            xpDelta: 15,
          },
          crit_failure: {
            narrative:
              '【大失败！】你撞响了警戒铜铃，刺耳的共鸣震得你气血翻涌，一道青铜戟锋擦过肩甲（HP -4）！你狼狈地冲进内殿石门，身后传来沉重的追击脚步声。',
            hpDelta: -4,
            xpDelta: 10,
          },
        },
        nextPrompts: [
          '潜入内殿廊柱后，观察堕落星象师的仪式',
          '检查内殿壁画与星辰机关，寻找破解仪式的方法',
          '正面闯入内殿，喝止星象师的献祭仪式',
        ],
      },
      {
        actTitle: '第二幕 · 沉星长廊',
        location: '微光森林 · 沉星长廊',
        branches: {
          stealth: {
            narrative:
              '【第二幕 · 沉星长廊】长廊两侧悬浮着幽蓝的水晶灯，三名被法术迷惑的商队护卫正机械地守在祭坛通道前。你可以借着水晶光影的盲区绕到他们身后。',
            checkLabel: '隐匿潜行检定 (敏捷)',
            ability: 'DEX',
            skill: 'stealth',
            dc: 13,
            reason: '在不伤害无辜护卫的前提下绕过封锁线',
            suggestedActions: ['投掷隐匿检定潜过封锁线'],
          },
          social: {
            narrative:
              '【第二幕 · 沉星长廊】你发现守在通道前的商队护卫眼神涣散，却仍紧握着商队徽章。你决定呼唤他们的名字，试图打破星象师种下的惑控低语。',
            checkLabel: '洞悉 / 游说检定 (魅力)',
            ability: 'CHA',
            skill: 'persuasion',
            dc: 13,
            reason: '唤醒被惑控的商队护卫，争取宝贵盟友',
            suggestedActions: ['投掷游说检定唤醒护卫'],
          },
          arcana: {
            narrative:
              '【第二幕 · 沉星长廊】长廊尽头的石门被三枚旋转的星象棱镜锁死，棱镜投射出的光束正源源不断地向最深处的星坛输送魔力。',
            checkLabel: '奥秘破解检定 (智力)',
            ability: 'INT',
            skill: 'arcana',
            dc: 13,
            reason: '偏转星象棱镜角度，切断魔力供应并开启石门',
            suggestedActions: ['投掷奥秘检定偏转棱镜'],
          },
          combat: {
            narrative:
              '【第二幕 · 沉星长廊】一头由星尘与黑曜石拼合的守门猎犬从暗影中跃出，喉间发出低沉的雷鸣，挡住了你通往星坛核心的去路！',
            checkLabel: '战斗突击检定 (力量)',
            ability: 'STR',
            skill: 'athletics',
            dc: 14,
            reason: '以迅猛攻势击碎星尘猎犬的核心晶石',
            suggestedActions: ['投掷力量检定击碎猎犬'],
          },
          explore: {
            narrative:
              '【第二幕 · 沉星长廊】你沿着回廊推进，听到深处传来愈发急促的精灵语吟唱。地面震动，尘土簌簌落下——留给商队的时间不多了。',
            checkLabel: '调查检定 (智力)',
            ability: 'INT',
            skill: 'investigation',
            dc: 13,
            reason: '找出直通星坛高台的密道，抢占有利地形',
            suggestedActions: ['投掷调查检定寻找密道'],
          },
        },
        outcomes: {
          crit_success: {
            narrative:
              '【大成功！】你不仅完美化解了长廊危机，还解救了一名清醒过来的商队老兵！他感激地递给你一瓶珍藏的「精灵疗愈药剂」，并指出了星象师护盾的致命破绽。',
            xpDelta: 60,
            goldDelta: 15,
            addItems: ['精灵疗愈药剂'],
          },
          success: {
            narrative:
              '检定成功！石门轰然洞开，璀璨却危险的星光扑面而来——你终于抵达了地底最深处的失落星坛！',
            xpDelta: 40,
          },
          failure: {
            narrative:
              '检定失利。失控的星尘余波击中了你的护甲（HP -3），虽然过程惊险，但你还是咬牙冲进了星坛核心大厅。',
            hpDelta: -3,
            xpDelta: 20,
          },
          crit_failure: {
            narrative:
              '【大失败！】棱镜能量剧烈反噬，冲击波将你掀翻在地（HP -5）！你强撑着站起身，跌跌撞撞地踏入最终的星坛大厅。',
            hpDelta: -5,
            xpDelta: 15,
          },
        },
        nextPrompts: [
          '【终局】直面堕落星象师，全力击碎星坛魔力核心',
          '【终局】以星象知识与言辞动摇星象师，瓦解仪式并救出商队',
          '【终局】趁乱潜行至祭坛后方，偷袭夺取星核并护送商队撤离',
        ],
      },
      {
        actTitle: '第三幕 · 失落星坛（终局）',
        location: '微光森林 · 失落星坛核心',
        branches: {
          stealth: {
            narrative:
              '【终局 · 失落星坛】巨大的星辰法阵正在半空旋转，堕落星象师高举权杖，被捆缚的商队成员就在法阵边缘。你屏住呼吸，准备借着光柱盲区贴近祭坛核心！',
            checkLabel: '终局巧手 / 隐匿检定 (敏捷)',
            ability: 'DEX',
            skill: 'sleight_of_hand',
            dc: 14,
            reason: '在仪式完成前的最后一息拔出星核并割断商队绳索',
            suggestedActions: ['投掷终局敏捷检定决定命运'],
          },
          social: {
            narrative:
              '【终局 · 失落星坛】你直视着堕落星象师疯狂而疲惫的双眼——他曾是星坛的守护者，只是被失落知识蒙蔽了心智。你高声质问他的誓言，试图在最后关头唤回他的理智。',
            checkLabel: '终局游说检定 (魅力)',
            ability: 'CHA',
            skill: 'persuasion',
            dc: 14,
            reason: '击溃星象师的心防，令他主动中止献祭仪式',
            suggestedActions: ['投掷终局魅力检定决定命运'],
          },
          arcana: {
            narrative:
              '【终局 · 失落星坛】狂暴的星辰魔力在穹顶汇聚！你迅速读懂了祭坛的能量流向，只需在三个关键星位同时注入反相引导，就能彻底逆转整个邪恶仪式。',
            checkLabel: '终局奥秘检定 (智力)',
            ability: 'INT',
            skill: 'arcana',
            dc: 14,
            reason: '逆转星坛法阵，将失控魔力化为净化之光',
            suggestedActions: ['投掷终局智力检定决定命运'],
          },
          combat: {
            narrative:
              '【终局 · 失落星坛】堕落星象师挥杖召出炽烈的星火屏障，狂笑着宣告星坛即将苏醒！你紧握武器，踏碎地面星纹，向他发起决胜一击！',
            checkLabel: '终局决战检定 (力量)',
            ability: 'STR',
            skill: 'athletics',
            dc: 14,
            reason: '一举击碎星火屏障，击倒堕落星象师',
            suggestedActions: ['投掷终局力量检定决定命运'],
          },
          explore: {
            narrative:
              '【终局 · 失落星坛】星坛穹顶开始崩落，碎石与星火齐飞。你必须抓住转瞬即逝的破绽，同时救下商队并阻止法阵失控！',
            checkLabel: '终局察觉 / 决断检定 (感知)',
            ability: 'WIS',
            skill: 'perception',
            dc: 14,
            reason: '看穿法阵的唯一弱点并做出决定性行动',
            suggestedActions: ['投掷终局感知检定决定命运'],
          },
        },
        outcomes: {
          crit_success: { narrative: '', xpDelta: 120, goldDelta: 50 },
          success: { narrative: '', xpDelta: 90, goldDelta: 30 },
          failure: { narrative: '', hpDelta: -3, xpDelta: 50 },
          crit_failure: { narrative: '', hpDelta: -5, xpDelta: 35 },
        },
        nextPrompts: [],
      },
    ],
    endings: {
      triumph: {
        title: '结局一 · 星灵加护，光耀凯旋',
        location: '微光森林 · 黎明林道',
        narrative:
          '【完美结局 · 星灵加护】耀眼的星辉并未毁灭一切，反而在你的引导下化作温柔的银瀑倾泻而下。堕落星象师颓然跪地，商队全员安然获救！古老星坛的守护灵向你致敬，赐予你一枚散发恒久微光的「星坛守望徽章」。当黎明照亮微光森林，你的名字将随商队的歌谣传遍整片边境。',
        xpDelta: 150,
        goldDelta: 60,
        addItems: ['星坛守望徽章'],
      },
      bittersweet: {
        title: '结局二 · 险境破阵，满载而归',
        location: '微光森林 · 遗迹外缘',
        narrative:
          '【普通结局 · 险境破阵】伴随着一声震耳欲聋的爆鸣，失落星坛的核心法阵彻底熄灭。堕落星象师趁乱遁入传送门，但你成功护送所有商队成员逃出了即将坍塌的遗迹。商队队长感激涕零，奉上丰厚报酬与古老星图，而星象师的去向也为未来埋下了新的伏笔。',
        xpDelta: 100,
        goldDelta: 40,
        addItems: ['古老星图'],
      },
      narrowEscape: {
        title: '结局三 · 封印崩裂，惊险生还',
        location: '微光森林 · 营火营地',
        narrative:
          '【险胜结局 · 惊险生还】在最后关头法阵发生剧烈震荡，你拼尽全力拉起最后一名商队成员冲出坍塌的石阶（HP -3）。虽然遗迹已被碎石掩埋、没能缴获核心秘宝，但你保住了所有人的性命。夜风吹过营火，你凝视着林间残留的星尘——这场冒险只是传奇的序章。',
        hpDelta: -3,
        xpDelta: 70,
      },
    },
  },
  {
    id: 'harbor-tavern',
    matchKeyword: '灰锚港',
    acts: [
      {
        actTitle: '第一幕 · 断桅密信',
        location: '灰锚港 · 雾巷酒馆外',
        branches: {
          stealth: {
            narrative:
              '【第一幕 · 雾巷追踪】你拆开鸦羽火漆信，里面只有一句：“三号码头，黑帆货船，子夜交货。”窗外雨幕中，一名穿红斗篷的身影正鬼祟地盯着酒馆大门。',
            checkLabel: '隐匿尾随检定 (敏捷)',
            ability: 'DEX',
            skill: 'stealth',
            dc: 12,
            reason: '借着港口浓雾反跟踪红斗篷，查明他们的接头点',
            suggestedActions: ['投掷隐匿检定尾随红斗篷'],
          },
          social: {
            narrative:
              '【第一幕 · 酒馆套话】你把一枚银币滑到酒保面前，不动声色地打听刚才的半精灵信使与“红斗篷”。酒保擦拭酒杯的手微微一顿，眼神瞟向角落的独眼水手。',
            checkLabel: '游说 / 打探检定 (魅力)',
            ability: 'CHA',
            skill: 'persuasion',
            dc: 12,
            reason: '撬开酒保的嘴，套出红斗篷商会的秘密据点',
            suggestedActions: ['投掷游说检定套取情报'],
          },
          arcana: {
            narrative:
              '【第一幕 · 密信鉴定】你借着壁炉火光细看火漆与信纸，发现纸张边缘涂有隐形炼金墨水，遇热后浮现出一串码头仓库的暗语坐标。',
            checkLabel: '调查检定 (智力)',
            ability: 'INT',
            skill: 'investigation',
            dc: 12,
            reason: '破译信纸上的炼金暗语与港口货船编号',
            suggestedActions: ['投掷调查检定破译密信'],
          },
          combat: {
            narrative:
              '【第一幕 · 雨夜截击】你推门冲进雨幕，迎面撞上两名戴着红兜帽的武装打手！对方见信封在你手中，立刻抽出淬毒弯刀逼近。',
            checkLabel: '力量压制检定 (运动)',
            ability: 'STR',
            skill: 'athletics',
            dc: 13,
            reason: '迅速制服一名打手，夺取他的码头通行令牌',
            suggestedActions: ['投掷力量检定迎战打手'],
          },
          explore: {
            narrative:
              '【第一幕 · 雾港线索】雨声哗哗作响，你沿酒馆后巷追踪半精灵留下的泥泞脚印，一直通往迷雾缭绕的灰锚港三号码头。',
            checkLabel: '察觉检定 (感知)',
            ability: 'WIS',
            skill: 'perception',
            dc: 12,
            reason: '在浓雾中分辨暗哨位置与隐藏的船只灯号',
            suggestedActions: ['投掷察觉检定侦察码头'],
          },
        },
        outcomes: {
          crit_success: {
            narrative:
              '【大成功！】你完美掌握了先机，还顺手拿到了红斗篷内部使用的「黑鸦通行徽记」和一袋封口费金币，三号码头的布防一览无余！',
            xpDelta: 50,
            goldDelta: 25,
            addItems: ['黑鸦通行徽记'],
          },
          success: {
            narrative:
              '检定成功！你查清了真相：红斗篷走私团伙正打算在子夜将一箱违禁海渊圣物偷偷运出灰锚港，并嫁祸给港务守卫。',
            xpDelta: 30,
          },
          failure: {
            narrative:
              '检定失败。暗巷里飞来一枚警告飞镖划破了你的斗篷（HP -2），好在港口巡逻队的钟声惊退了伏击者，你趁机摸向三号码头。',
            hpDelta: -2,
            xpDelta: 15,
          },
          crit_failure: {
            narrative:
              '【大失败！】你一脚踩空滑倒在湿滑的石阶上，被暗哨抓了个正着，挨了一记闷棍（HP -4）才挣脱逃向码头！',
            hpDelta: -4,
            xpDelta: 10,
          },
        },
        nextPrompts: [
          '趁夜色潜上黑帆货船，窃取走私账本与圣物',
          '假扮接头人登上甲板，与船长当面周旋',
          '直接突袭码头货栈，打乱红斗篷的装船计划',
        ],
      },
      {
        actTitle: '第二幕 · 黑帆货船',
        location: '灰锚港 · 三号码头黑帆船',
        branches: {
          stealth: {
            narrative:
              '【第二幕 · 黑帆甲板】海浪拍打船舷，你顺着锚链悄然翻上甲板。船长室的油灯还亮着，门锁是一把精巧的矮人铜锁。',
            checkLabel: '巧手开锁检定 (敏捷)',
            ability: 'DEX',
            skill: 'sleight_of_hand',
            dc: 13,
            reason: '无声撬开船长室门锁，取得走私账本与海渊圣物',
            suggestedActions: ['投掷敏捷检定撬开船长室'],
          },
          social: {
            narrative:
              '【第二幕 · 甲板周旋】你大摇大摆地走上跳板，面对手持火铳的独眼大副，谎称自己是红斗篷首领派来核验货箱的使者。',
            checkLabel: '欺瞒检定 (魅力)',
            ability: 'CHA',
            skill: 'deception',
            dc: 13,
            reason: '骗过警惕的独眼大副，名正言顺进入底舱查看货物',
            suggestedActions: ['投掷欺瞒检定糊弄大副'],
          },
          arcana: {
            narrative:
              '【第二幕 · 底舱秘匣】你潜入昏暗的底舱，发现那只铁木箱周围缠绕着潮汐符文锁，箱内传出类似鲸鸣的低沉震动。',
            checkLabel: '奥秘解印检定 (智力)',
            ability: 'INT',
            skill: 'arcana',
            dc: 13,
            reason: '安全解除潮汐符文锁，避免触发报警水雾',
            suggestedActions: ['投掷奥秘检定解开秘匣'],
          },
          combat: {
            narrative:
              '【第二幕 · 码头混战】你一脚踹翻火油桶点燃木箱制造混乱！甲板上的走私水手们哇哇大叫着举起弯刀冲下跳板。',
            checkLabel: '力量突围检定 (运动)',
            ability: 'STR',
            skill: 'athletics',
            dc: 14,
            reason: '杀穿水手防线，直接夺取货箱并逼问幕后黑手',
            suggestedActions: ['投掷力量检定杀穿防线'],
          },
          explore: {
            narrative:
              '【第二幕 · 船舱搜证】你借着货箱掩护穿过底舱，敏锐地注意到船长桌案下藏着一只刻有港督府纹章的密信匣。',
            checkLabel: '调查检定 (智力)',
            ability: 'INT',
            skill: 'investigation',
            dc: 13,
            reason: '找出幕后真正主使的身份证据',
            suggestedActions: ['投掷调查检定搜寻铁证'],
          },
        },
        outcomes: {
          crit_success: {
            narrative:
              '【大成功！】你不仅拿到了红斗篷与腐败港务官勾结的铁证「染血航运账本」，还顺手缴获了一枚「海妖护身符」！子夜钟声即将敲响，最终对决就在港务钟楼。',
            xpDelta: 60,
            goldDelta: 20,
            addItems: ['染血航运账本', '海妖护身符'],
          },
          success: {
            narrative:
              '检定成功！你带着关键证据顺利脱身，远处港务钟楼的红灯亮起——红斗篷真正的首领正在那里等候最后的交接！',
            xpDelta: 40,
            addItems: ['染血航运账本'],
          },
          failure: {
            narrative:
              '检定未通过。一发流弹擦过你的肩膀（HP -3），你被迫跳入海中游向钟楼码头，虽浑身湿透，但仍咬牙赶往最终交接点。',
            hpDelta: -3,
            xpDelta: 20,
          },
          crit_failure: {
            narrative:
              '【大失败！】秘匣警报骤响，水手们一拥而上，你硬抗一刀（HP -5）才纵身跃下船舷，狼狈地爬上钟楼石阶。',
            hpDelta: -5,
            xpDelta: 15,
          },
        },
        nextPrompts: [
          '【终局】登上钟楼当众揭穿红斗篷首领，联合港务守卫将其缉拿',
          '【终局】趁子夜钟响偷袭红斗篷首领，夺回海渊圣物',
          '【终局】与红斗篷首领暗中谈判，迫使其放弃阴谋并交出重金',
        ],
      },
      {
        actTitle: '第三幕 · 子夜钟楼（终局）',
        location: '灰锚港 · 港务钟楼顶层',
        branches: {
          stealth: {
            narrative:
              '【终局 · 子夜钟楼】暴雨倾盆，子夜第一声钟响震彻港口。红斗篷首领正站在钟楼边缘交接圣物，你贴着潮湿的石墙悄然逼近他的背后！',
            checkLabel: '终局突袭检定 (敏捷)',
            ability: 'DEX',
            skill: 'stealth',
            dc: 14,
            reason: '趁钟声掩护一击夺下圣物并制伏首领',
            suggestedActions: ['投掷终局敏捷检定决定命运'],
          },
          social: {
            narrative:
              '【终局 · 子夜钟楼】你高举账本踏入灯火之中，港务守卫闻讯赶来团团围住钟楼！红斗篷首领冷笑着试图颠倒黑白，全场目光聚焦在你身上。',
            checkLabel: '终局游说 / 揭露检定 (魅力)',
            ability: 'CHA',
            skill: 'persuasion',
            dc: 14,
            reason: '以铁证与雄辩彻底击碎首领的狡辩，赢得全场支持',
            suggestedActions: ['投掷终局魅力检定决定命运'],
          },
          arcana: {
            narrative:
              '【终局 · 子夜钟楼】红斗篷首领见势不妙，竟试图强行激活海渊圣物召唤海雾吞没港口！你必须立刻截断圣物的潮汐共鸣。',
            checkLabel: '终局奥秘检定 (智力)',
            ability: 'INT',
            skill: 'arcana',
            dc: 14,
            reason: '平息失控的海渊圣物，挽救整座灰锚港',
            suggestedActions: ['投掷终局智力检定决定命运'],
          },
          combat: {
            narrative:
              '【终局 · 子夜钟楼】红斗篷首领甩开斗篷，双持寒铁细剑在闪电中向你疾刺而来！雨点打在剑刃上溅起冰冷的火花。',
            checkLabel: '终局决斗检定 (力量)',
            ability: 'STR',
            skill: 'athletics',
            dc: 14,
            reason: '在雨夜钟楼之巅击败红斗篷首领',
            suggestedActions: ['投掷终局力量检定决定命运'],
          },
          explore: {
            narrative:
              '【终局 · 子夜钟楼】闪电劈亮港口，狂风吹得钟摆剧烈晃动。你敏锐地观察着首领的退路与守卫的包围圈，准备打出致胜一招。',
            checkLabel: '终局洞悉 / 察觉检定 (感知)',
            ability: 'WIS',
            skill: 'insight',
            dc: 14,
            reason: '识破首领的佯攻与逃跑机关，将其一网打尽',
            suggestedActions: ['投掷终局感知检定决定命运'],
          },
        },
        outcomes: {
          crit_success: { narrative: '', xpDelta: 120, goldDelta: 60 },
          success: { narrative: '', xpDelta: 90, goldDelta: 35 },
          failure: { narrative: '', hpDelta: -3, xpDelta: 50 },
          crit_failure: { narrative: '', hpDelta: -5, xpDelta: 35 },
        },
        nextPrompts: [],
      },
    ],
    endings: {
      triumph: {
        title: '结局一 · 真相大白，港督嘉奖',
        location: '灰锚港 · 黎明港务广场',
        narrative:
          '【完美结局 · 灰锚港英雄】随着最后一声子夜钟鸣落下，红斗篷首领束手就擒，海渊圣物完好无损地回到港口圣殿。次日清晨，港督亲自授予你「灰锚荣誉徽章」与丰厚赏金，断桅酒馆里从此流传着你一夜间肃清黑帆阴谋的传奇。',
        xpDelta: 150,
        goldDelta: 80,
        addItems: ['灰锚荣誉徽章'],
      },
      bittersweet: {
        title: '结局二 · 阴谋瓦解，雾夜余波',
        location: '灰锚港 · 断桅酒馆',
        narrative:
          '【普通结局 · 阴谋瓦解】你成功截下了海渊圣物并迫使走私团伙仓皇撤离，虽然红斗篷首领借着浓雾跳海逃遁，但灰锚港的危机已然解除。半精灵信使在天亮前再次出现，为你留下了一袋金币与一枚神秘的鸦羽戒指。',
        xpDelta: 100,
        goldDelta: 45,
        addItems: ['鸦羽银戒'],
      },
      narrowEscape: {
        title: '结局三 · 雨夜脱身，悬念未了',
        location: '灰锚港 · 礁石海岸',
        narrative:
          '【险胜结局 · 雨夜脱身】钟楼混战中你受了轻伤（HP -3），虽然没能当场擒住首领，但你毁掉了走私船的航行法阵，令红斗篷的计划彻底破产。海风吹散雨云，你知道，下次重逢时你将占尽上风。',
        hpDelta: -3,
        xpDelta: 70,
      },
    },
  },
  {
    id: 'frost-monastery',
    matchKeyword: '霜脊修道院',
    acts: [
      {
        actTitle: '第一幕 · 寒霜回廊',
        location: '霜脊修道院 · 寒霜回廊',
        branches: {
          stealth: {
            narrative:
              '【第一幕 · 寒霜回廊】你推开虚掩的橡木门，沿雪地脚印步入寂静的回廊。冰柱垂落如刃，前方礼拜堂内似乎有苍白的雾影在缓缓游荡。',
            checkLabel: '隐匿检定 (敏捷)',
            ability: 'DEX',
            skill: 'stealth',
            dc: 12,
            reason: '踩着积雪悄然穿过回廊，不惊动游荡的霜灵',
            suggestedActions: ['投掷隐匿检定绕过霜灵'],
          },
          social: {
            narrative:
              '【第一幕 · 寒霜回廊】你对着回廊深处高诵平和祝词，一名躲在忏悔室里的年轻见习修士颤抖着推开门，满脸冻伤，低声说院长三天前独自去了地下藏书室。',
            checkLabel: '安抚 / 洞悉检定 (感知)',
            ability: 'WIS',
            skill: 'insight',
            dc: 12,
            reason: '安抚惊魂未定的修士，了解修道院异变的起因',
            suggestedActions: ['投掷感知检定安抚修士'],
          },
          arcana: {
            narrative:
              '【第一幕 · 寒霜回廊】你触碰结霜的石墙，察觉到这并非自然严寒，而是一股源自地底封印松动的死灵寒潮，钟楼的鸣响正是在强行压制它。',
            checkLabel: '宗教 / 奥秘检定 (智力)',
            ability: 'INT',
            skill: 'religion',
            dc: 12,
            reason: '辨识冰霜诅咒的根源与修道院的古老圣印',
            suggestedActions: ['投掷宗教检定解析诅咒'],
          },
          combat: {
            narrative:
              '【第一幕 · 寒霜回廊】两具被寒冰包裹的武装骷髅从壁龛中苏醒，挥舞着冻裂的长矛向你刺来！',
            checkLabel: '力量迎击检定 (运动)',
            ability: 'STR',
            skill: 'athletics',
            dc: 13,
            reason: '击碎冰霜骷髅的骨甲，打通前往藏书室的楼梯',
            suggestedActions: ['投掷力量检定击碎骷髅'],
          },
          explore: {
            narrative:
              '【第一幕 · 寒霜回廊】你顺着雪地脚印来到通往地下藏书室的螺旋石阶，扶手上残留着焦黑的圣火痕迹与一枚银质圣徽。',
            checkLabel: '察觉检定 (感知)',
            ability: 'WIS',
            skill: 'perception',
            dc: 12,
            reason: '确认下方藏书室的动静与安全落脚点',
            suggestedActions: ['投掷察觉检定探查石阶'],
          },
        },
        outcomes: {
          crit_success: {
            narrative:
              '【大成功！】你在壁龛中寻获了修道院失落的「圣火提灯」，温暖的金色光晕驱散了刺骨寒意，地下藏书室的大门为你敞开！',
            xpDelta: 50,
            goldDelta: 15,
            addItems: ['圣火提灯'],
          },
          success: {
            narrative:
              '检定成功！你安全抵达地下藏书室入口，听见里面传来低沉的诵经声与寒冰开裂的脆响。',
            xpDelta: 30,
          },
          failure: {
            narrative:
              '检定未通过。刺骨的寒潮刮过回廊，冻伤了你的手指（HP -2），你裹紧披风咬牙走下螺旋石阶。',
            hpDelta: -2,
            xpDelta: 15,
          },
          crit_failure: {
            narrative:
              '【大失败！】一根冰棱从穹顶骤然坠落砸中你的护肩（HP -4）！剧痛令你倒吸一口冷气，强撑着跌进地下藏书室。',
            hpDelta: -4,
            xpDelta: 10,
          },
        },
        nextPrompts: [
          '翻阅地下藏书室的古老手稿，寻找重铸钟楼封印的仪式',
          '与守在典籍前的幽魂院长对话，了解修道院的真相',
          '击碎侵蚀书架的寒冰结晶，夺回封印圣物',
        ],
      },
      {
        actTitle: '第二幕 · 地下藏书室',
        location: '霜脊修道院 · 地下藏书室',
        branches: {
          stealth: {
            narrative:
              '【第二幕 · 地下藏书室】幽蓝的冰晶覆盖了半排书架，一名悬浮的寒霜怨灵正在祭台上方徘徊，院长留下的《镇钟圣典》就在它身下的石案上。',
            checkLabel: '隐匿潜取检定 (敏捷)',
            ability: 'DEX',
            skill: 'stealth',
            dc: 13,
            reason: '避开寒霜怨灵的感知，取走《镇钟圣典》',
            suggestedActions: ['投掷敏捷检定取走圣典'],
          },
          social: {
            narrative:
              '【第二幕 · 地下藏书室】那道幽影竟是已故老院长的残魂！他仍在痛苦地维持着即将破碎的结界。你轻声表明来意，愿助他完成最后的守护。',
            checkLabel: '游说 / 共鸣检定 (魅力)',
            ability: 'CHA',
            skill: 'persuasion',
            dc: 13,
            reason: '赢得老院长残魂的信任，获赠钟楼核心秘钥',
            suggestedActions: ['投掷魅力检定沟通院长残魂'],
          },
          arcana: {
            narrative:
              '【第二幕 · 地下藏书室】你迅速翻开残破的《镇钟圣典》，上面记载着三百年前封印凛冬恶魔的圣咏乐谱，但有几处关键符文已被冰霜腐蚀。',
            checkLabel: '奥秘 / 历史检定 (智力)',
            ability: 'INT',
            skill: 'history',
            dc: 13,
            reason: '补全残缺的圣咏符文，掌握彻底净化古钟的方法',
            suggestedActions: ['投掷智力检定补全圣典'],
          },
          combat: {
            narrative:
              '【第二幕 · 地下藏书室】冰晶轰然炸裂，一头由霜雪凝聚的冰魔仆从咆哮着扑向石案，企图彻底毁掉《镇钟圣典》！',
            checkLabel: '力量斩击检定 (运动)',
            ability: 'STR',
            skill: 'athletics',
            dc: 14,
            reason: '正面击溃冰魔仆从，保住《镇钟圣典》',
            suggestedActions: ['投掷力量检定保护圣典'],
          },
          explore: {
            narrative:
              '【第二幕 · 地下藏书室】寒风从通风井倒灌而入，钟楼顶层传来一声比先前更沉重、更悲怆的钟鸣——封印即将彻底崩溃！',
            checkLabel: '求生 / 察觉检定 (感知)',
            ability: 'WIS',
            skill: 'survival',
            dc: 13,
            reason: '在暴雪封堵前找到直通钟楼顶层的秘梯',
            suggestedActions: ['投掷感知检定寻找秘梯'],
          },
        },
        outcomes: {
          crit_success: {
            narrative:
              '【大成功！】老院长的残魂欣慰地颔首，将完整的「《镇钟圣典》」与「圣银钟锤」托付给你！金光为你驱散了所有疲惫，你疾步登上钟楼之巅。',
            xpDelta: 60,
            goldDelta: 20,
            addItems: ['镇钟圣典', '圣银钟锤'],
          },
          success: {
            narrative:
              '检定成功！你拿到了《镇钟圣典》，明白了无风自鸣的真相——只要在钟楼之巅重敲圣钟并注入净化之力，就能永绝后患！',
            xpDelta: 40,
            addItems: ['镇钟圣典'],
          },
          failure: {
            narrative:
              '检定失利。寒冰冲击划伤了你的脸颊（HP -3），但你死死护住圣典残页，顶着狂风攀上钟楼阶梯。',
            hpDelta: -3,
            xpDelta: 20,
          },
          crit_failure: {
            narrative:
              '【大失败！】暴走的寒气将你震退撞上书架（HP -5），你强忍剧痛抓起圣典，向钟楼顶层做最后冲刺！',
            hpDelta: -5,
            xpDelta: 15,
          },
        },
        nextPrompts: [
          '【终局】攀上钟楼顶层，诵念圣典并敲响净化古钟',
          '【终局】正面迎战破冰而出的凛冬魔影，强行重铸封印',
          '【终局】以迅捷身法绕开魔影，将圣火注入钟心核心',
        ],
      },
      {
        actTitle: '第三幕 · 钟楼之巅（终局）',
        location: '霜脊修道院 · 钟楼之巅',
        branches: {
          stealth: {
            narrative:
              '【终局 · 钟楼之巅】暴雪狂舞，巨大的青铜古钟已被黑冰缠绕，一道凛冬魔影盘踞在钟架之上。你准备借着飞雪跃上横梁，直取钟心！',
            checkLabel: '终局特技检定 (敏捷)',
            ability: 'DEX',
            skill: 'acrobatics',
            dc: 14,
            reason: '在结冰的钟楼横梁上腾跃，将圣火精准嵌入钟心',
            suggestedActions: ['投掷终局敏捷检定决定命运'],
          },
          social: {
            narrative:
              '【终局 · 钟楼之巅】你展开《镇钟圣典》，迎着呼啸的暴雪高声吟唱古老的净化圣咏，声音竟压过了魔影的嘶吼！',
            checkLabel: '终局表演 / 圣咏检定 (魅力)',
            ability: 'CHA',
            skill: 'performance',
            dc: 14,
            reason: '以坚定宏亮的圣咏唤醒古钟沉睡的神圣共鸣',
            suggestedActions: ['投掷终局魅力检定决定命运'],
          },
          arcana: {
            narrative:
              '【终局 · 钟楼之巅】黑冰裂纹正疯狂蔓延，你迅速按《镇钟圣典》的星纹排列激活钟身上的四枚圣印，企图一次性重构永恒封印！',
            checkLabel: '终局宗教 / 奥秘检定 (智力)',
            ability: 'INT',
            skill: 'religion',
            dc: 14,
            reason: '重构古钟的四重圣印，彻底镇压凛冬魔影',
            suggestedActions: ['投掷终局智力检定决定命运'],
          },
          combat: {
            narrative:
              '【终局 · 钟楼之巅】凛冬魔影化作冰霜巨镰向你劈落！你迎风而立，凝聚全身力气向缠绕古钟的黑冰核心挥出决胜一击！',
            checkLabel: '终局力量检定 (运动)',
            ability: 'STR',
            skill: 'athletics',
            dc: 14,
            reason: '一举击碎黑冰核心并敲响震天古钟',
            suggestedActions: ['投掷终局力量检定决定命运'],
          },
          explore: {
            narrative:
              '【终局 · 钟楼之巅】风雪几乎令人睁不开眼，你凭着钢铁般的意志稳住心神，寻找魔影与古钟连接的最薄弱节点！',
            checkLabel: '终局感知检定 (求生)',
            ability: 'WIS',
            skill: 'survival',
            dc: 14,
            reason: '顶住极寒风暴，精准切断凛冬魔影的能量锚点',
            suggestedActions: ['投掷终局感知检定决定命运'],
          },
        },
        outcomes: {
          crit_success: { narrative: '', xpDelta: 120, goldDelta: 50 },
          success: { narrative: '', xpDelta: 90, goldDelta: 30 },
          failure: { narrative: '', hpDelta: -3, xpDelta: 50 },
          crit_failure: { narrative: '', hpDelta: -5, xpDelta: 35 },
        },
        nextPrompts: [],
      },
    ],
    endings: {
      triumph: {
        title: '结局一 · 钟声重归安宁，圣光净土',
        location: '霜脊修道院 · 晴空山门',
        narrative:
          '【完美结局 · 圣光净土】一声清越悠扬的钟鸣响彻霜脊群山！金色声浪瞬间震碎所有黑冰，凛冬魔影在晨光中烟消云散。暴雪停歇，获救的修士们热泪盈眶地向你致谢，并赠予你代代相传的「霜脊圣钟徽记」。',
        xpDelta: 150,
        goldDelta: 60,
        addItems: ['霜脊圣钟徽记'],
      },
      bittersweet: {
        title: '结局二 · 重铸古钟，带走秘典',
        location: '霜脊山道 · 暮雪石桥',
        narrative:
          '【普通结局 · 重铸古钟】古钟发出一声沉浑的震响，凛冬魔影被重新压回地底深渊。修道院恢复了宁静，但古钟也裂开了一道细纹。你带着《镇钟圣典》踏上归途，山风中回荡着平和的余音。',
        xpDelta: 100,
        goldDelta: 35,
        addItems: ['霜脊古籍抄本'],
      },
      narrowEscape: {
        title: '结局三 · 暴雪撤离，余音回荡',
        location: '霜脊山脚 · 避风木屋',
        narrative:
          '【险胜结局 · 暴雪撤离】在剧烈的寒潮冲击下你受了冻伤（HP -3），虽然未能彻底净化古钟，但你成功护送幸存的见习修士撤离了修道院并拖延了诅咒扩散。壁炉暖火旁，你知道必须集结更强的力量再次登顶。',
        hpDelta: -3,
        xpDelta: 70,
      },
    },
  },
];

function selectScript(scenario: string): ScenarioScript {
  const matched = SCRIPTS.find((s) => scenario.includes(s.matchKeyword));
  return matched ?? SCRIPTS[0];
}

/**
 * Multi-act, multi-ending scripted D&D 5e DM engine for offline/zero-token play.
 * Tracks progression across 3 structured acts + 3 distinct endings per scenario.
 */
export function generateDemoDMResponse(params: {
  character: CharacterSheet;
  scenario?: string;
  location: string;
  actionText: string;
  roll?: DiceRollRecord | null;
  history: CampaignMessage[];
}): DMResponsePayload {
  const { character, scenario = '', location, actionText, roll, history } = params;
  const script = selectScript(scenario);

  // Count completed dice-resolved player turns to determine current Act (0, 1, 2, or >= 3 finished)
  const resolvedChecks = history.filter(
    (m) => m.role === 'player' && m.roll && typeof m.roll.dc === 'number'
  ).length;

  // If this turn already includes the roll, history already contains this player message (because TabletopApp appends before calling /api/dm)
  const priorResolvedChecks = roll ? Math.max(0, resolvedChecks - 1) : resolvedChecks;
  const actIndex = Math.min(script.acts.length - 1, priorResolvedChecks);
  const currentAct = script.acts[actIndex];

  // Already finished the 3-act scripted story
  if (priorResolvedChecks >= script.acts.length) {
    return {
      narrative: `【离线剧本已完结】${character.name} 在「${scenario || script.acts[0].actTitle}」中的三幕冒险已圆满落幕！\n\n若你想继续开启完全自由、无限分支的后续剧情，请点击页面顶部的「切换真实 AI 模型」配置 DeepSeek / OpenAI / 通义千问等接口；或者返回冒险大厅创建新角色体验其他开局模组。`,
      location,
      pendingCheck: null,
      suggestedActions: [
        '在自由骰盘试试手气',
        '（推荐）点击上方按钮接入真实 AI 模型，继续无限自由冒险',
      ],
    };
  }

  // Resolving a dice check for the current act
  if (roll) {
    const isFinalAct = actIndex === script.acts.length - 1;

    if (isFinalAct) {
      if (roll.outcome === 'crit_success' || (roll.outcome === 'success' && roll.total >= (roll.dc ?? 14) + 3)) {
        const end = script.endings.triumph;
        return {
          narrative: `${end.narrative}\n\n—— 本场离线剧本冒险已完结（${end.title}）。点击上方「切换真实 AI 模型」即可用当前角色继续无限自由的史诗续篇！`,
          location: end.location,
          pendingCheck: null,
          stateUpdates: {
            xpDelta: end.xpDelta,
            goldDelta: end.goldDelta,
            addItems: end.addItems,
            location: end.location,
          },
          suggestedActions: ['点击右上角接入真实 AI 模型，续写传奇后续'],
        };
      }

      if (roll.outcome === 'success') {
        const end = script.endings.bittersweet;
        return {
          narrative: `${end.narrative}\n\n—— 本场离线剧本冒险已完结（${end.title}）。点击上方「切换真实 AI 模型」即可用当前角色继续无限自由的史诗续篇！`,
          location: end.location,
          pendingCheck: null,
          stateUpdates: {
            xpDelta: end.xpDelta,
            goldDelta: end.goldDelta,
            addItems: end.addItems,
            location: end.location,
          },
          suggestedActions: ['点击右上角接入真实 AI 模型，续写传奇后续'],
        };
      }

      const end = script.endings.narrowEscape;
      return {
        narrative: `${end.narrative}\n\n—— 本场离线剧本冒险已完结（${end.title}）。点击上方「切换真实 AI 模型」即可用当前角色继续无限自由的史诗续篇！`,
        location: end.location,
        pendingCheck: null,
        stateUpdates: {
          hpDelta: end.hpDelta,
          xpDelta: end.xpDelta,
          location: end.location,
        },
        suggestedActions: ['点击右上角接入真实 AI 模型，续写传奇后续'],
      };
    }

    // Non-final act outcome -> advance to next act
    const key =
      roll.outcome === 'crit_success' ||
      roll.outcome === 'success' ||
      roll.outcome === 'failure' ||
      roll.outcome === 'crit_failure'
        ? roll.outcome
        : 'success';
    const outcomeData = currentAct.outcomes[key];
    const nextAct = script.acts[actIndex + 1];

    return {
      narrative: `${outcomeData.narrative}\n\n前方已进入 **${nextAct.actTitle}**（${nextAct.location}），请决定你的下一步行动：`,
      location: nextAct.location,
      pendingCheck: null,
      stateUpdates: {
        ...('hpDelta' in outcomeData && outcomeData.hpDelta ? { hpDelta: outcomeData.hpDelta } : {}),
        xpDelta: outcomeData.xpDelta,
        ...('goldDelta' in outcomeData && outcomeData.goldDelta ? { goldDelta: outcomeData.goldDelta } : {}),
        ...('addItems' in outcomeData && outcomeData.addItems ? { addItems: outcomeData.addItems } : {}),
        location: nextAct.location,
      },
      suggestedActions: currentAct.nextPrompts,
    };
  }

  // Player chose an action in current act -> pick intent branch & emit structured PendingCheck
  const intent = detectIntent(actionText);
  const branch = currentAct.branches[intent];

  const check: PendingCheck = {
    id: `check-${actIndex}-${Date.now()}`,
    label: branch.checkLabel,
    ability: branch.ability,
    skill: branch.skill,
    dc: branch.dc,
    reason: branch.reason,
    mode: 'normal',
  };

  return {
    narrative: branch.narrative,
    location: currentAct.location,
    pendingCheck: check,
    suggestedActions: branch.suggestedActions,
  };
}
