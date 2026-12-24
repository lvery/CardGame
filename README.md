# CardGame — 捉妖怪扑克

单机优先的西游主题扑克游戏。第一阶段先实现与界面解耦的 TypeScript 规则引擎，后续接入 Cocos Creator，并适配微信小程序、Android、iOS。

## 当前阶段

- [x] 初始化独立项目仓库
- [x] 核心规则引擎初版
- [x] 自动化测试与 GitHub Actions CI 配置
- [ ] 完整验证全部规则边界
- [x] 规则引擎到界面的展示模型
- [x] Cocos Creator 热座模式控制器与卡牌组件骨架
- [ ] Cocos Creator 编辑器场景、Prefab 与视觉完善
- [x] Android APK GitHub Actions 工作流（需自托管构建机和完整 Creator 工程）
- [ ] 平台适配与在线对战

## 开发环境

- Node.js 20+
- TypeScript
- Vitest

## 本地运行

```bash
npm install
npm test
npm run typecheck
```

## 规则摘要

- 2–6 人，使用标准 54 张牌。
- 每人发 4 张，先手玩家发 5 张，其余牌作为摸牌堆。
- 角色牌：10 唐僧、3 沙僧、5 悟空、8 八戒、4/6/7/9/J 小妖、Q 中妖、K 大妖、小王观音、大王如来。
- A 为跳过，2 为反转；功能牌单独打出并进入弃牌堆。
- 普通牌可出单张、对子、三张；大小王只能单张打出。
- 妖怪可单张或对子出牌；对子必须相同牌面，不能用 4+6 这样的不同牌面组合。
- 每次出牌后摸一张；打出最后一张手牌即获胜，不再摸牌。
- 过牌时收走桌面牌并成为下一轮先手。
- 结算采用积分/趣味任务，不包含饮酒惩罚。

界面接入方案见 `docs/cocos-ui-plan.md`。完整规则以 `docs/rules.md` 为准。


Cocos Creator 3.x 接入骨架见 `cocos/README.md`。当前已提供 `GameController` 与 `CardButtonView`，仍需在 Creator 编辑器中创建场景和卡牌 Prefab 并绑定组件属性。

Android APK 自动打包配置说明见 `docs/android-apk-workflow.md`。
