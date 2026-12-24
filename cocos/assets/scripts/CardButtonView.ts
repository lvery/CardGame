import { _decorator, Button, Color, Component, Label } from "cc";
import type { CardView } from "../../../src/ui/presenter.js";

const { ccclass, property } = _decorator;

@ccclass("CardButtonView")
export class CardButtonView extends Component {
  @property(Button)
  button: Button | null = null;

  @property(Label)
  titleLabel: Label | null = null;

  private cardId = "";
  private onSelected: ((cardId: string) => void) | null = null;

  onLoad(): void {
    this.button?.node.on(Button.EventType.CLICK, this.handleClick, this);
  }

  onDestroy(): void {
    this.button?.node.off(Button.EventType.CLICK, this.handleClick, this);
  }

  configure(card: CardView, selected: boolean, onSelected: (cardId: string) => void): void {
    this.cardId = card.id;
    this.onSelected = onSelected;
    if (this.titleLabel) {
      this.titleLabel.string = `${card.rank}\n${card.role}`;
      this.titleLabel.color = card.color === "red"
        ? new Color(220, 55, 55, 255)
        : card.color === "gold"
          ? new Color(180, 130, 35, 255)
          : new Color(35, 35, 35, 255);
    }
    this.setSelected(selected);
  }

  setSelected(selected: boolean): void {
    const scale = selected ? 1.08 : 1;
    this.node.setScale(scale, scale, 1);
  }

  private handleClick(): void {
    this.onSelected?.(this.cardId);
  }
}
