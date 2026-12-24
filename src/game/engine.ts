import { compareSingle, createDeck, dealCards, isFunctionCard, isJoker, isValidGroup } from "./cards.js";
import type { Card, GameState, Player, RoundResult, TablePlay } from "./types.js";

export interface GameOptions {
  playerNames: string[];
  firstPlayerIndex?: number;
  random?: () => number;
}

const DISCIPLES = ["3", "5", "8"];
const DEMONS = ["4", "6", "7", "9", "J", "Q", "K"];

function isDemon(card: Card): boolean {
  return DEMONS.includes(card.rank);
}

function isDemonPairAgainstDisciple(cards: Card[], table: TablePlay | null): boolean {
  return cards.length === 2 &&
    cards.every(isDemon) &&
    cards[0].rank === cards[1].rank &&
    !!table &&
    table.kind === "normal" &&
    table.cards.length === 1 &&
    DISCIPLES.includes(table.cards[0].rank);
}

export function createGame(options: GameOptions): GameState {
  if (options.playerNames.length < 2 || options.playerNames.length > 6) {
    throw new Error("玩家人数必须为 2–6 人");
  }
  const first = options.firstPlayerIndex ?? Math.floor((options.random ?? Math.random)() * options.playerNames.length);
  const { hands, drawPile } = dealCards(createDeck(), options.playerNames.length, first, options.random);
  const players: Player[] = options.playerNames.map((name, index) => ({
    id: `player-${index + 1}`, name, hand: hands[index], collectedCount: 0, finished: false
  }));
  return {
    players, drawPile, discardPile: [], tablePlay: null, currentPlayerIndex: first,
    direction: 1, skippedPlayerId: null, roundStarterId: players[first].id,
    roundNumber: 1, status: "playing", winnerId: null
  };
}

function activePlayers(state: GameState): number[] {
  return state.players.map((p, i) => !p.finished ? i : -1).filter(i => i >= 0);
}

function nextActiveIndex(state: GameState, from: number, direction = state.direction): number {
  if (activePlayers(state).length === 0) return from;
  let index = from;
  for (let attempts = 0; attempts < state.players.length; attempts++) {
    index = (index + direction + state.players.length) % state.players.length;
    if (!state.players[index].finished) return index;
  }
  return from;
}

function collectTable(state: GameState, playerIndex: number): void {
  const player = state.players[playerIndex];
  if (state.tablePlay) {
    player.collectedCount += state.tablePlay.cards.length;
    state.discardPile.push(...state.tablePlay.cards);
  }
  state.tablePlay = null;
  state.skippedPlayerId = null;
  state.roundStarterId = player.id;
  state.currentPlayerIndex = playerIndex;
  state.roundNumber += 1;
}

function finishIfNeeded(state: GameState, playerWhoPlayed?: Player): void {
  // Emptying the hand is the immediate win condition; the winning player does not draw.
  if (playerWhoPlayed && playerWhoPlayed.hand.length === 0) {
    playerWhoPlayed.finished = true;
    state.status = "finished";
    state.winnerId = playerWhoPlayed.id;
    state.skippedPlayerId = null;
    return;
  }
  const active = activePlayers(state);
  if (active.length <= 1) {
    const last = active[0];
    if (last !== undefined && state.tablePlay) {
      state.players[last].collectedCount += state.tablePlay.cards.length;
      state.discardPile.push(...state.tablePlay.cards);
      state.tablePlay = null;
    }
    state.skippedPlayerId = null;
    state.status = "finished";
    const max = Math.max(...state.players.map(p => p.collectedCount));
    state.winnerId = state.players.find(p => p.collectedCount === max)?.id ?? null;
  }
}

function canBeat(cards: Card[], table: TablePlay | null): boolean {
  if (cards.length === 1 && isFunctionCard(cards[0])) return true;
  if (!table || table.kind !== "normal") return true;
  if (isDemonPairAgainstDisciple(cards, table)) return true;
  if (cards.length !== table.cards.length || cards.some(isFunctionCard)) return false;
  if (cards.length === 1 && isJoker(cards[0])) return true;
  if (cards.some(isJoker)) return false;
  return compareSingle(cards[0], table.cards[0]) > 0;
}

function isLegalSelection(cards: Card[], table: TablePlay | null): boolean {
  return isValidGroup(cards) || isDemonPairAgainstDisciple(cards, table);
}

export function getLegalPlays(state: GameState, playerId: string): Card[][] {
  const player = state.players.find(p => p.id === playerId);
  if (!player || player.finished || state.status !== "playing" || state.players[state.currentPlayerIndex].id !== playerId) return [];
  const legal: Card[][] = [];
  for (const card of player.hand) {
    if (isFunctionCard(card) || (isValidGroup([card]) && canBeat([card], state.tablePlay))) legal.push([card]);
  }
  for (let i = 0; i < player.hand.length; i++) {
    for (let j = i + 1; j < player.hand.length; j++) {
      const pair = [player.hand[i], player.hand[j]];
      if (isLegalSelection(pair, state.tablePlay) && canBeat(pair, state.tablePlay)) legal.push(pair);
      for (let k = j + 1; k < player.hand.length; k++) {
        const triple = [...pair, player.hand[k]];
        if (isValidGroup(triple) && canBeat(triple, state.tablePlay)) legal.push(triple);
      }
    }
  }
  return legal;
}

export function playCards(state: GameState, playerId: string, cardIds: string[]): GameState {
  if (state.status !== "playing") throw new Error("本局已经结束");
  const playerIndex = state.currentPlayerIndex;
  const player = state.players[playerIndex];
  if (player.id !== playerId) throw new Error("还没轮到该玩家");
  if (cardIds.length === 0 || new Set(cardIds).size !== cardIds.length) throw new Error("出牌包含无效卡牌");
  const cards = cardIds.map(id => player.hand.find(card => card.id === id));
  if (cards.some(card => !card)) throw new Error("出牌包含无效卡牌");
  const selected = cards as Card[];
  if (!isLegalSelection(selected, state.tablePlay) || !canBeat(selected, state.tablePlay)) {
    throw new Error("这组牌不能压制当前桌面牌");
  }

  player.hand = player.hand.filter(card => !cardIds.includes(card.id));
  const isSkip = selected.length === 1 && selected[0].rank === "A";
  const isReverse = selected.length === 1 && selected[0].rank === "2";

  if (isSkip || isReverse) {
    state.discardPile.push(...selected);
    if (isReverse) state.direction = state.direction === 1 ? -1 : 1;
  } else {
    state.tablePlay = { cards: selected, kind: "normal", playerId };
  }

  // Draw one card after each play if the player still has cards and the draw pile is not empty.
  if (player.hand.length > 0 && state.drawPile.length > 0) {
    const drawn = state.drawPile.pop();
    if (drawn) player.hand.push(drawn);
  }
  finishIfNeeded(state, player);
  if ((state.status as GameState["status"]) === "finished") return state;

  if (isSkip) {
    const skippedIndex = nextActiveIndex(state, playerIndex);
    state.skippedPlayerId = state.players[skippedIndex].id;
    state.currentPlayerIndex = nextActiveIndex(state, skippedIndex);
  } else {
    state.skippedPlayerId = null;
    state.currentPlayerIndex = nextActiveIndex(state, playerIndex);
  }
  return state;
}

export function passTurn(state: GameState, playerId: string): GameState {
  if (state.status !== "playing") throw new Error("本局已经结束");
  const playerIndex = state.currentPlayerIndex;
  if (state.players[playerIndex].id !== playerId) throw new Error("还没轮到该玩家");
  if (!state.tablePlay) throw new Error("当前没有桌面牌，不能过牌");
  collectTable(state, playerIndex);
  return state;
}

export function getRoundResult(state: GameState): RoundResult {
  if (state.status !== "finished") throw new Error("本局尚未结束");
  const max = Math.max(...state.players.map(p => p.collectedCount));
  const collector = state.players.find(p => p.collectedCount === max)!;
  return {
    roundNumber: state.roundNumber,
    collectorId: collector.id,
    collectedCount: collector.collectedCount,
    totals: Object.fromEntries(state.players.map(p => [p.id, p.collectedCount]))
  };
}
