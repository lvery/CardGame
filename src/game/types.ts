export type Suit = "spades" | "hearts" | "clubs" | "diamonds" | "joker";
export type CardRank = "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10" | "J" | "Q" | "K" | "A" | "2" | "SJ" | "BJ";
export type Direction = 1 | -1;
export type PlayKind = "normal" | "skip" | "reverse";

export interface Card {
  id: string;
  rank: CardRank;
  suit: Suit;
}

export interface Player {
  id: string;
  name: string;
  hand: Card[];
  collectedCount: number;
  finished: boolean;
}

export interface TablePlay {
  cards: Card[];
  kind: PlayKind;
  playerId: string;
}

export interface GameState {
  players: Player[];
  drawPile: Card[];
  discardPile: Card[];
  tablePlay: TablePlay | null;
  currentPlayerIndex: number;
  direction: Direction;
  skippedPlayerId: string | null;
  roundStarterId: string;
  roundNumber: number;
  status: "playing" | "finished";
  winnerId: string | null;
}

export interface RoundResult {
  roundNumber: number;
  collectorId: string;
  collectedCount: number;
  totals: Record<string, number>;
}
