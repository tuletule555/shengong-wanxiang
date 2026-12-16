# 《深宫万象》Vue 3 + TypeScript + UnoCSS + Pinia 工程版

> 基于《深宫万象》PRD V3.0 与 GDD V1.3 双端高保真交互原型完成工程化拆分与生产构建，包含全部 **139 项无损解包 WebP 美术资产**、纯 TypeScript 零 DOM 数值引擎、PC/移动双端响应式高保真 UI 以及可直接静态部署的 `/dist` 产物。

## 核心特性与全量内容

- **技术架构**：`Vue 3 (<script setup lang="ts">) + TypeScript + UnoCSS + Pinia + Lucide Icons + Vitest`
- **纯 TS 零 DOM 引擎 (`src/engine/`)**：全部数值公式、双轨晋升、暴君政局、孕期与皇嗣成长、宫外暗庄与赌坊经济、20 结局校验、二周目真实王朝推演、AI 护栏引擎均独立于 DOM 运行，已通过纯 Node 环境单元测试。
- **全量美术与静态数据**：
  - 139 项解包 `.webp` 资产（`public/assets/bg/` 11 张场景 + `sprites/` 64 套全身立绘 + `heads/` 64 张特写头像）
  - 49 套主角立绘、6 出身、8 性格、12 天赋词条、12 帝王性格（含暴君暴戾机制）、8 太后性格
  - 9 级位分体系、8 重社交假面、15 套华服、4 只御宠、60 件写实道具（开局 4 件日常物）
  - 14 大舆图节点（10 宫内 + 4 宫外四坊）与 56 个二级坐标子点
  - 15 位后宫知己与帝后太后、9 条专属攻略线、16 位前朝百官（5 派系 + 皇嗣联姻）、8 位他宫宫人（含李德全专属双机制）、4 位可收编特色宫人、太医院 4 位医官、5 位他宫皇嗣
  - 11 项固定年节大典 + 18 项随机奇遇 + 5 大宫外商铺 + 聚宝暗赌坊 + 醉月画舫 + 紫禁宫变三阶段决战 + 20 支终局 + 二周目真实王朝传承
  - Web Audio 五声音阶古风三曲目合成器与玉磬音效 + 14 家主流 LLM API 多协议接入（含 `[-15, +15]` 数值护栏与本地规则降级）

## 原型运行时 Bug 修复记录

在严格保持原 HTML 原型机制与数值一致的基础上，工程化版本修复了以下原原型运行时缺陷：

1. **位分索引 `rankIdx` 错位修复**：统一 0-based（`0=答应 .. 6=皇贵妃, 7=皇后, 8=太后/女帝`），常规双轨晋升封顶 `rankIdx = 6`（皇贵妃），中宫立后大议胜出精确设为 `rankIdx = 7`（皇后），`PROMO_RULES` 与 `RANKS` 严格对齐。
2. **补全原型未定义函数**：实现 `addChronicle()`，并将二周目推演中的 `randomEmpName` / `randomEra` / `randomPcName` / `HERO_LOOKS_FEMALE` 统一替换为严格类型实现，彻底消除 `ReferenceError`。
3. **「宫志 (`chronicle`)」页面修复**：将 `'chronicle'` 加入主游戏框架白名单（顶部 HUD 与侧栏/底栏不再消失），并修正商铺月息估算字段（`minY / maxY`）。
4. **20 结局 ID 对齐**：将 9 条攻略线的 `endId` 与二周目早逝判定 `fallenEndings` 全部对齐至 `ENDINGS` 正式 ID，确保 20 结局图鉴正确解锁。
5. **存档 `schemaVersion: 3` 增量迁移**：支持旧档无损合并与旧别名字段归一化（`vigilance → suspicion`、`power → family`、`traits → traitIds`）。

## 目录结构

```text
shengong-wanxiang/
├── public/assets/          # 139 项无损解包 WebP 美术资产（bg / sprites / heads）
├── dist/                   # 生产构建产物（已配置 base: './'，可直接静态托管或 GitHub Pages 部署）
├── src/
│   ├── types/              # 全量 TypeScript 状态契约
│   ├── data/               # 全量静态配置表
│   ├── engine/             # 零 DOM 纯 TypeScript 游戏引擎与公式
│   ├── services/           # Web Audio 音频合成与 localStorage 存档服务
│   ├── stores/             # Pinia 全局状态与交互调度
│   ├── styles/             # 三套主题（宣纸青玉 / 朱砂盛世 / 烟墨暗夜）与动效
│   ├── views/              # 双端自适应 9 大核心视图
│   └── components/         # HUD、剧场、圣旨、序章、引导与全套交互弹窗
└── tests/                  # 纯 Node 环境 Vitest 引擎单元测试
```

## 开发与构建

```bash
# 安装依赖
npm install

# 本地开发
npm run dev

# 运行纯 TS 引擎单元测试
npm test

# 类型检查与生产构建（输出至 /dist）
npm run build
```
