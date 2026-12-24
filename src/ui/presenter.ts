import { getLegalPlays } from "../game/engine.js";
import type { Card, GameState, Player } from "../game/types.js";

export interface CardView {
  id: string;
  rank: string;
  role: string;
  suit: string;
  color: "red" | "black" | "gold";
}

export interface PlayerView {
  id: string;
  name: string;
  handCount: number;
  collectedCount: number;
  isCurrent: boolean;
  isLocal: boolean;
  isFinished: boolean;
}

export interface GameViewModel {
  status: GameState["status"];
  currentPlayerName: string;
  localPlayerId: string;
  localHand: CardView[];
  legalPlayIds: string[][];
  players: PlayerView[];
  tableCards: CardView[];
  drawPileCount: number;
  discardPileCount: number;
  directionLabel: string;
  roundNumber: number;
  canPass: boolean;
  winnerName: string | null;
}

const ROLE_NAMES: Record<Card["rank"], string> = {
  "3": "沙僧", "4": "小妖", "5": "孙悟空", "6": "小妖", "7": "小妖",
  "8": "猪八戒", "9": "小妖", "10": "唐僧", J: "小妖", Q: "中妖",
  K: "大妖", A: "跳过", "2": "反转", SJ: "观音", BJ: "如来"
};

const SUIT_NAMES: Record<Card["suit"], string> = {
  spades: "黑桃", hearts: "红桃", clubs: "梅花", diamonds: "方块", joker: "王牌"
};

export function toCardView(card: Card): CardView {
  return {
    id: card.id,
    rank: card.rank === "SJ" ? "小王" : card.rank === "BJ" ? "大王" : card.rank,
    role: ROLE_NAMES[card.rank],
    suit: SUIT_NAMES[card.suit],
    color: card.suit === "hearts" || card.suit === "diamonds"
      ? "red"
      : card.suit === "joker" ? "gold" : "black"
  };
}

function toPlayerView(
  player: Player,
  index: number,
  state: GameState,
  localPlayerId: string
): PlayerView {
  return {
    id: player.id,
    name: player.name,
    handCount: player.hand.length,
    collectedCount: player.collectedCount,
    isCurrent: index === state.currentPlayerIndex && state.status === "playing",
    isLocal: player.id === localPlayerId,
    isFinished: player.finished
  };
}

/** Convert the rules-engine state into a UI-safe, display-oriented model. */
export function createGameViewModel(state: GameState, localPlayerId: string): GameViewModel {
  const localPlayer = state.players.find(player => player.id === localPlayerId);
  if (!localPlayer) throw new Error("找不到本地玩家");

  const currentPlayer = state.players[state.currentPlayerIndex];
  const legalPlayIds = state.status === "playing"
    ? getLegalPlays(state, localPlayerId).map(group => group.map(card => card.id))
    : [];

  return {
    status: state.status,
    currentPlayerName: currentPlayer.name,
    localPlayerId,
    localHand: localPlayer.hand.map(toCardView),
    legalPlayIds,
    players: state.players.map((player, index) => toPlayerView(player, index, state, localPlayerId)),
    tableCards: state.tablePlay?.cards.map(toCardView) ?? [],
    drawPileCount: state.drawPile.length,
    discardPileCount: state.discardPile.length,
    directionLabel: state.direction === 1 ? "顺时针" : "逆时针",
    roundNumber: state.roundNumber,
    canPass: state.status === "playing" &&
      currentPlayer.id === localPlayerId &&
      state.tablePlay !== null,
    winnerName: state.winnerId
      ? state.players.find(player => player.id === state.winnerId)?.name ?? null
      : null
  };
}
