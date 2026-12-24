# Cocos Creator 界面接入计划

## 当前架构

规则层与展示层保持独立：

- `src/game/`：牌组、规则判断、回合推进与胜负状态。
- `src/ui/presenter.ts`：将 `GameState` 转换成 `GameViewModel`，供界面读取。
- Cocos Creator 场景层：负责节点布局、动画、点击反馈，不自行实现规则。

## 场景布局建议

主场景建议分成五个区域：

1. 顶部状态栏：局数、当前方向、剩余摸牌数。
2. 对手区域：显示每位对手的名称、手牌数量、已收牌数和当前回合标识。
3. 桌面区域：展示当前压在桌面上的牌。
4. 玩家操作区：展示本地玩家手牌，支持点选多张牌。
5. 操作栏：出牌、过牌、重新开始。

## 交互流程

1. 创建 `GameState`：调用 `createGame({ playerNames })`。
2. 刷新界面：调用 `createGameViewModel(state, localPlayerId)`。
3. 玩家选择手牌：根据 `legalPlayIds` 判断选择是否为当前允许的组合。
4. 点击出牌：调用 `playCards(state, localPlayerId, selectedCardIds)`。
5. 点击过牌：调用 `passTurn(state, localPlayerId)`。
6. 每次动作后重新生成 ViewModel 并刷新节点。
7. 当 `status === "finished"` 时显示胜利结果。

## 首个可玩版本范围

- 先做本地单机热座模式：所有玩家轮流在同一设备操作。
- 支持 2–4 名玩家，先以 2–6 人规则引擎为基础。
- 首版使用简单牌面和文字角色，不等待美术资源。
- 电脑玩家 AI、联网对战、账号系统放到后续阶段。

## Cocos Creator 项目初始化

目前仓库包含可独立构建的 TypeScript 规则引擎与展示模型，尚未包含 Cocos Creator 编辑器生成的场景资源和项目配置。正式生成场景脚本前，需要确定使用的 Cocos Creator 版本，并在编辑器中新建对应版本项目，再将规则层与展示层接入。
