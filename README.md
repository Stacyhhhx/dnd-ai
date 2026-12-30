# 龙匣纪元 · Dragon Chronicle (D&D 5e AI Tabletop RPG)

[中文文档](#中文文档) | [English Documentation](#english-documentation)

> **在线体验 / Live Demo**: https://dragon-chronicle.cloud.run

---

<a id="中文文档"></a>
## 中文文档

**龙匣纪元（dnd-ai）** 是一款遵循 **D&D 5e 核心规则** 的单人自主跑团（TRPG）网页应用。AI 在其中扮演地下城主（Dungeon Master, DM），玩家从零创建自己的 D&D 角色卡，在关键事件节点通过掷骰检定决定成败，与 AI DM 共同推动奇幻故事走向，并支持 Google 登录与跨设备实时云端存档。

### ✨ 核心功能

1. **D&D 5e 角色卡创建向导**
   - **种族与属性加值**：内置 6 大经典种族（人类、精灵、矮人、半身人、龙裔、提夫林），自动结算种族属性加值与移动速度。
   - **职业与初始装备**：内置 6 大职业（战士、法师、游荡者、牧师、游侠、吟游诗人），按生命骰（`d6`/`d8`/`d10`）与属性修正自动计算初始 HP、护甲等级 AC 及初始行囊。
   - **出身背景与技能熟练**：支持 6 种背景与 18 项 D&D 5e 标准技能，自动叠加熟练加值（`+2`）。
   - **六维属性生成**：支持 **标准数列（15/14/13/12/10/8）**、**4d6 去最低随机掷骰** 以及手动微调，实时预览修正值。
   - **多开局模组**：内置 3 个奇幻开局模组（微光森林的失落星坛、灰锚港的午夜委托、霜脊修道院的沉默钟声），并支持自定义世界观开局。

2. **AI 地下城主（DM）引擎**
   - **多模型自由切换**：支持任何 **OpenAI 兼容接口**，内置一键预设（**DeepSeek**、**OpenAI**、**通义千问 DashScope**、**OpenRouter** 及自定义 Base URL / Model）。
   - **零配置内置演示模式**：无需填写 API Key 即可直接试玩完整的建卡、剧情推进、检定与状态更新闭环。
   - **结构化剧情驱动**：AI DM 会根据玩家行动动态输出沉浸式叙事、当前地点、行动建议、事件检定请求以及角色状态变更（HP、XP、金币、物品增减）。

3. **事件节点骰子检定与自由骰盘**
   - **交互式事件检定**：当 DM 触发检定节点（如 `察觉检定 DC 13`）时，界面自动弹出检定横幅，显示难度 DC 与角色修正值。
   - **优势 / 普通 / 劣势**：支持 D&D 5e 优劣势双骰机制，自动判定 **大成功（Nat 20）**、**检定成功**、**检定失败** 与 **大失败（Nat 1）**，并将结果交回 DM 演绎对应分支。
   - **快捷角色卡与自由骰盘**：跑团界面侧边栏实时展示角色卡，点击任意属性或技能可直接掷骰，并附带 `d4` / `d6` / `d8` / `d10` / `d12` / `d20` / `d100` 自由骰盘。

4. **Google 登录与跨设备实时云端同步**
   - 无需强制登录墙即可浏览与建卡；保存冒险或模型配置时通过 Google 登录，即可将所有角色卡、跑团记录与个人模型设置实时同步至云端，手机与电脑随时无缝衔接。
   - 数据库采用最小权限所有者隔离安全规则（`firestore.rules`），确保每位玩家的存档与配置仅本人可读写。

### 🛠️ 技术栈

- **前端框架**：Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS v4
- **图标与交互**：`lucide-react`
- **认证与云端存储**：Firebase Authentication (Google Sign-In) · Cloud Firestore (Enterprise)
- **后端接口**：Next.js Route Handler (`/api/dm`) + Node.js HTTP Server (`server.js`)
- **云端托管**：Google Cloud Run

### 🚀 本地安装与运行

#### 环境要求
- **Node.js** `>= 22.0.0`
- **Bun**（推荐）或 **npm** / **pnpm**

#### 1. 克隆仓库并安装依赖
```bash
git clone https://github.com/Stacyhhhx/dnd-ai.git
cd dnd-ai

# 使用 Bun 安装（推荐）
bun install

# 或使用 npm / 自动化脚本
npm install
# 或运行仓库内置环境脚本
bash scripts/setup-env.sh
```

#### 2. 启动本地开发服务器
```bash
bun run dev
# 或
npm run dev
```
启动后在浏览器访问 `http://localhost:8080`。

> **提示**：如需在本地测试 Google 登录，请确保通过 `http://localhost:8080`（而非 `127.0.0.1`）访问，并确保你的 Firebase 项目已配置对应 `firebase-applet-config.json` 与授权域名。

#### 3. 生产构建与运行
```bash
bun run typecheck
bun run build
NODE_ENV=production npm start
```
服务默认监听 `PORT` 环境变量（默认 `8080`）。

#### 4. 配置自定义 AI DM 模型
1. 打开网页后点击右上角 **「DM: 内置演示模式」** 设置按钮；
2. 切换至 **「OpenAI 兼容模型」**；
3. 选择预设（DeepSeek / OpenAI / 通义千问 / OpenRouter）或填写自定义 `Base URL`、`Model` 与你的 `API Key`；
4. 点击 **「保存设置」** 即可生效并自动同步到你的账号。

### 📁 项目结构

```text
dnd-ai/
├── src/
│   ├── app/
│   │   ├── api/dm/route.ts        # AI DM 对话接口（兼容 OpenAI 格式 + 内置演示引擎）
│   │   ├── globals.css            # 暗色酒馆羊皮纸主题样式
│   │   ├── layout.tsx             # 根布局与页面元信息
│   │   └── page.tsx               # 应用入口
│   ├── components/
│   │   ├── TabletopApp.tsx        # 主应用容器（登录、存档大厅、视图切换）
│   │   ├── CharacterCreator.tsx   # D&D 5e 角色卡创建向导
│   │   ├── GameTable.tsx          # 跑团主界面（角色卡侧栏、叙事流、检定横幅、骰盘）
│   │   └── SettingsModal.tsx      # AI DM 模型配置弹窗
│   ├── lib/
│   │   ├── dnd-rules.ts           # D&D 5e 种族/职业/技能/骰子规则引擎
│   │   ├── demo-dm.ts             # 内置演示 DM 剧情引擎
│   │   ├── firebase.ts            # Firebase Auth & Firestore 初始化与错误处理
│   │   └── firestore-store.ts     # 存档与用户设置云端 CRUD 与实时监听
│   └── types/dnd.ts               # 核心 TypeScript 类型定义
├── firestore.rules                # Firestore 最小权限安全规则
├── firebase-blueprint.json        # 数据库集合与字段蓝图
├── server.js                      # 生产环境 Node.js 启动入口
└── scripts/setup-env.sh           # 幂等环境初始化脚本
```

---

<a id="english-documentation"></a>
## English Documentation

**Dragon Chronicle (`dnd-ai`)** is a solo AI-hosted **D&D 5e Tabletop RPG** web application. An AI acts as your Dungeon Master (DM): players build their own D&D 5e character sheet at the start, roll interactive dice checks at key story nodes, co-create branching narratives with the DM, and sync campaigns across devices with Google Sign-In.

### ✨ Features

1. **D&D 5e Character Sheet Creator**
   - **Races & Bonuses**: 6 classic races (Human, Elf, Dwarf, Halfling, Dragonborn, Tiefling) with automatic racial ability bonuses and movement speed.
   - **Classes & Starting Gear**: 6 classes (Fighter, Wizard, Rogue, Cleric, Ranger, Bard) with Hit Die (`d6`/`d8`/`d10`), auto-calculated starting HP, AC, and starting equipment.
   - **Backgrounds & 18 Skills**: 6 backgrounds with bonus skill proficiencies and automatic proficiency bonus (`+2`).
   - **Ability Score Generation**: Supports **Standard Array (15/14/13/12/10/8)**, **4d6 Drop Lowest** roller, and manual adjustments with live modifier preview.
   - **Starting Scenarios**: 3 pre-built fantasy adventure hooks plus a custom world/opening prompt option.

2. **AI Dungeon Master (DM) Engine**
   - **OpenAI-Compatible Providers**: Switch freely between **DeepSeek**, **OpenAI**, **Qwen (DashScope)**, **OpenRouter**, or any custom OpenAI-compatible `Base URL` & `Model` in the in-app settings modal.
   - **Zero-Config Demo DM Mode**: Play through the complete character creation, narrative branching, dice check, and state update loop immediately without an API key.
   - **Structured Story Progression**: The DM outputs narrative scenes, location updates, contextual suggested actions, dice check requests, and character state updates (HP, XP, Gold, Inventory).

3. **Interactive Dice Checks & Free Dice Tray**
   - **Event Node Check Banner**: Displays the requested check, DC, and your exact character modifier whenever the DM triggers a skill or ability check.
   - **Advantage / Normal / Disadvantage**: Authentic D&D 5e double-roll support with **Critical Success (Nat 20)**, **Success**, **Failure**, and **Critical Failure (Nat 1)** resolution.
   - **Live Character Sheet & Dice Tray**: Click any ability or skill in the sidebar to roll immediately, or use the free dice tray (`d4`, `d6`, `d8`, `d10`, `d12`, `d20`, `d100`).

4. **Google Sign-In & Cross-Device Cloud Sync**
   - No upfront login wall—explore and build your character first, then sign in with Google when saving to sync campaigns, character sheets, and model preferences in real time across desktop and mobile.
   - Protected by strict owner-only Firestore security rules (`firestore.rules`) with schema validation and default-deny fallback.

### 🛠️ Tech Stack

- **Frontend**: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, `lucide-react`
- **Auth & Cloud Storage**: Firebase Authentication (Google Sign-In), Cloud Firestore (Enterprise)
- **Backend**: Next.js Route Handler (`/api/dm`), Node.js HTTP server (`server.js`)
- **Hosting**: Google Cloud Run

### 🚀 Installation & Local Development

#### Prerequisites
- **Node.js** `>= 22.0.0`
- **Bun** (recommended) or **npm** / **pnpm**

#### 1. Clone & Install Dependencies
```bash
git clone https://github.com/Stacyhhhx/dnd-ai.git
cd dnd-ai

# Recommended: Bun
bun install

# Or npm / setup script
npm install
# or
bash scripts/setup-env.sh
```

#### 2. Run Locally
```bash
bun run dev
# or
npm run dev
```
Open `http://localhost:8080` in your browser.

> **Note**: Use `http://localhost:8080` (not `127.0.0.1`) when testing Google Sign-In locally, and ensure your Firebase config is present in `firebase-applet-config.json`.

#### 3. Production Build & Start
```bash
bun run typecheck
bun run build
NODE_ENV=production npm start
```
The server listens on `PORT` (default `8080`).

#### 4. Configure Your Own AI DM Model
1. Click the **DM Settings** button in the top navigation bar.
2. Select **OpenAI-Compatible Model**.
3. Pick a preset (DeepSeek / OpenAI / Qwen / OpenRouter) or enter a custom `Base URL`, `Model`, and `API Key`.
4. Save to sync across your devices.

### 📄 License

MIT
