import { _decorator, Button, Component, Label, Node, Prefab, instantiate } from "cc";
import { createGame, passTurn, playCards } from "../../../src/game/engine.js";
import type { GameState } from "../../../src/game/types.js";
import { createGameViewModel } from "../../../src/ui/presenter.js";
import { CardButtonView } from "./CardButtonView";

const { ccclass, property } = _decorator;

/** Minimal hot-seat controller for Cocos Creator 3.x. */
@ccclass("GameController")
export class GameController extends Component {
  @property({ type: Node })
  handRoot: Node | null = null;

  @property({ type: Prefab })
  cardButtonPrefab: Prefab | null = null;

  @property({ type: Label })
  currentPlayerLabel: Label | null = null;

  @property({ type: Label })
  directionLabel: Label | null = null;

  @property({ type: Label })
  pileLabel: Label | null = null;

  @property({ type: Label })
  tableLabel: Label | null = null;

  @property({ type: Label })
  playersLabel: Label | null = null;

  @property({ type: Label })
  messageLabel: Label | null = null;

  @property({ type: Button })
  playButton: Button | null = null;

  @property({ type: Button })
  passButton: Button | null = null;

  @property
  playerCount = 2;

  private state: GameState | null = null;
  private selectedIds = new Set<string>();

  onLoad(): void {
    this.playButton?.node.on(Button.EventType.CLICK, this.onPlay, this);
    this.passButton?.node.on(Button.EventType.CLICK, this.onPass, this);
    this.startNewGame();
  }

  onDestroy(): void {
    this.playButton?.node.off(Button.EventType.CLICK, this.onPlay, this);
    this.passButton?.node.off(Button.EventType.CLICK, this.onPass, this);
  }

  startNewGame(): void {
    const count = Math.max(2, Math.min(6, Math.floor(this.playerCount)));
    const names = Array.from({ length: count }, (_, index) => `玩家 ${index + 1}`);
    this.state = createGame({ playerNames: names });
    this.selectedIds.clear();
    this.render();
    this.setMessage("新的一局开始了。轮到当前玩家操作。");
  }

  private onCardSelected(cardId: string): void {
    if (this.selectedIds.has(cardId)) this.selectedIds.delete(cardId);
    else this.selectedIds.add(cardId);
    this.renderHand();
  }

  private onPlay(): void {
    if (!this.state) return;
    const player = this.state.players[this.state.currentPlayerIndex];
    try {
      playCards(this.state, player.id, [...this.selectedIds]);
      this.selectedIds.clear();
      this.render();
      if (this.state.status === "finished") {
        const winner = this.state.players.find(p => p.id === this.state?.winnerId);
        this.setMessage(`本局结束，获胜者：${winner?.name ?? "待结算"}`);
      } else {
        this.setMessage(`已出牌。现在轮到 ${this.state.players[this.state.currentPlayerIndex].name}。`);
      }
    } catch (error) {
      this.setMessage(error instanceof Error ? error.message : "出牌失败，请检查选择。");
    }
  }

  private onPass(): void {
    if (!this.state) return;
    const player = this.state.players[this.state.currentPlayerIndex];
    try {
      passTurn(this.state, player.id);
      this.selectedIds.clear();
      this.render();
      this.setMessage(`${player.name} 收走桌面牌，开始新一轮。`);
    } catch (error) {
      this.setMessage(error instanceof Error ? error.message : "当前不能过牌。");
    }
  }

  private render(): void {
    if (!this.state) return;
    const currentPlayer = this.state.players[this.state.currentPlayerIndex];
    const view = createGameViewModel(this.state, currentPlayer.id);

    if (this.currentPlayerLabel) this.currentPlayerLabel.string = `当前玩家：${view.currentPlayerName}`;
    if (this.directionLabel) this.directionLabel.string = `方向：${view.directionLabel} · 第 ${view.roundNumber} 轮`;
    if (this.pileLabel) this.pileLabel.string = `摸牌堆：${view.drawPileCount} · 弃牌堆：${view.discardPileCount}`;
    if (this.tableLabel) {
      this.tableLabel.string = view.tableCards.length
        ? `桌面：${view.tableCards.map(card => `${card.rank}(${card.role})`).join("、")}`
        : "桌面：空";
    }
    if (this.playersLabel) {
      this.playersLabel.string = view.players
        .map(player => `${player.name}：手牌 ${player.handCount} 张 · 收牌 ${player.collectedCount} 张${player.isCurrent ? " ← 当前" : ""}`)
        .join("\n");
    }
    if (this.passButton) this.passButton.interactable = view.canPass;
    if (this.playButton) this.playButton.interactable = view.status === "playing";
    this.renderHand();
  }

  private renderHand(): void {
    if (!this.state || !this.handRoot || !this.cardButtonPrefab) return;
    const currentPlayer = this.state.players[this.state.currentPlayerIndex];
    const view = createGameViewModel(this.state, currentPlayer.id);
    for (const child of [...this.handRoot.children]) child.destroy();

    for (const card of view.localHand) {
      const node = instantiate(this.cardButtonPrefab);
      node.setParent(this.handRoot);
      const cardView = node.getComponent(CardButtonView);
      if (cardView) {
        cardView.configure(card, this.selectedIds.has(card.id), id => this.onCardSelected(id));
      }
    }

    if (this.playButton) {
      const selection = [...this.selectedIds].sort();
      const isLegal = view.legalPlayIds.some(group =>
        group.length === selection.length && [...group].sort().every((id, index) => id === selection[index])
      );
      this.playButton.interactable = this.state.status === "playing" && isLegal;
    }
  }

  private setMessage(message: string): void {
    if (this.messageLabel) this.messageLabel.string = message;
  }
}
