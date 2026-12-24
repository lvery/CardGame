# Cocos Creator 3.x 接入骨架

此目录提供可放入 Cocos Creator 3.8.x 工程的 TypeScript 组件，不是完整的编辑器工程；场景、Prefab 和项目设置仍需在 Creator 中创建。

## 文件

- `assets/scripts/GameController.ts`：创建单机热座牌局，驱动出牌、过牌和界面刷新。
- `assets/scripts/CardButtonView.ts`：卡牌 Prefab 的点击与选中显示。
- 规则仍由仓库根目录的 `src/game/` 提供；展示数据由 `src/ui/presenter.ts` 提供。

## 在 Cocos Creator 中接入

1. 使用 Cocos Creator 3.8.x 新建 2D TypeScript 项目。
2. 将仓库根目录的 `src/` 目录复制到 Creator 工程的 `assets/src/`，保留 `assets/src/game` 和 `assets/src/ui` 结构。
3. 将本目录下的 `assets/` 内容复制到 Creator 工程的 `assets/`（即把 `scripts/` 放入 `assets/scripts/`）。
4. 创建卡牌 Prefab：根节点添加 Button 和 CardButtonView；在 Inspector 中把 Button 与 Label 子节点分别拖入 `button`、`titleLabel` 属性。
5. 创建主场景 Canvas，放置手牌容器、当前玩家/方向/牌堆/桌面/玩家列表/提示 Label，以及出牌和过牌 Button。
6. 将 GameController 挂到场景节点，在 Inspector 中绑定所有引用和卡牌 Prefab。
7. 运行场景。首版为同设备轮流操作的热座模式；当前玩家的手牌显示在操作区。

## 注意

- 组件通过 `../src/` 导入规则层；因此请将规则源码放在 Creator 工程的 `assets/src/`，不要放在 `assets/` 目录之外。
- 当前没有生成场景序列化文件、Prefab 资源或平台构建配置；这些资源建议由对应版本的 Creator 编辑器创建和保存。
- 这是交互骨架，视觉布局、卡牌动画、选择高亮和完整结算界面仍需继续完善。
