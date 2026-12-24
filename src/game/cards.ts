import type { Card, CardRank, Suit } from "./types.js";

const SUITS: Suit[] = ["spades", "hearts", "clubs", "diamonds"];
const RANKS: CardRank[] = ["3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A", "2"];
const FALLBACK_VALUE: Record<string, number> = {
  "3": 3, "4": 4, "5": 5, "6": 6, "7": 7, "8": 8, "9": 9,
  "10": 10, J: 11, Q: 12, K: 13, A: 14, "2": 15
};

export function createDeck(): Card[] {
  const cards: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) cards.push({ id: `${suit}-${rank}`, suit, rank });
  }
  cards.push({ id: "joker-small", suit: "joker", rank: "SJ" });
  cards.push({ id: "joker-big", suit: "joker", rank: "BJ" });
  return cards;
}

export function shuffle<T>(items: T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function isFunctionCard(card: Card): boolean {
  return card.rank === "A" || card.rank === "2";
}

export function isJoker(card: Card): boolean {
  return card.rank === "SJ" || card.rank === "BJ";
}

export function cardGroupValue(rank: CardRank): number {
  return FALLBACK_VALUE[rank] ?? 0;
}

/** Compare a single role card against another. Positive means a beats b. */
export function compareSingle(a: Card, b: Card): number {
  if (a.rank === b.rank) return 0;
  if (a.rank === "BJ") return 1;
  if (b.rank === "BJ") return -1;
  if (a.rank === "SJ") return 1;
  if (b.rank === "SJ") return -1;

  const disciples = ["3", "5", "8"];
  const smallDemons = ["4", "6", "7", "9", "J"];
  const demons = [...smallDemons, "Q", "K"];

  if (a.rank === "10" && disciples.includes(b.rank)) return 1;
  if (b.rank === "10" && disciples.includes(a.rank)) return -1;
  if (disciples.includes(a.rank) && demons.includes(b.rank)) return 1;
  if (disciples.includes(b.rank) && demons.includes(a.rank)) return -1;
  if (demons.includes(a.rank) && b.rank === "10") return 1;
  if (demons.includes(b.rank) && a.rank === "10") return -1;

  const disciplePower: Record<string, number> = { "3": 1, "8": 2, "5": 3 };
  if (disciples.includes(a.rank) && disciples.includes(b.rank)) {
    return Math.sign(disciplePower[a.rank] - disciplePower[b.rank]);
  }

  const demonPower: Record<string, number> = { "4": 1, "6": 1, "7": 1, "9": 1, J: 1, Q: 2, K: 3 };
  if (demons.includes(a.rank) && demons.includes(b.rank)) {
    return Math.sign(demonPower[a.rank] - demonPower[b.rank]);
  }
  return Math.sign(cardGroupValue(a.rank) - cardGroupValue(b.rank));
}

export function isValidGroup(cards: Card[]): boolean {
  if (cards.length < 1 || cards.length > 3) return false;
  if (cards.some(isFunctionCard)) return cards.length === 1 && cards.every(isFunctionCard);
  if (cards.some(isJoker)) return cards.length === 1 && cards.every(isJoker);
  return cards.every(card => card.rank === cards[0].rank);
}

export function dealCards(
  deck: Card[],
  playerCount: number,
  firstPlayerIndex: number,
  random: () => number = Math.random
): { hands: Card[][]; drawPile: Card[] } {
  if (!Number.isInteger(playerCount) || playerCount < 2 || playerCount > 6) {
    throw new Error("玩家人数必须为 2–6 人");
  }
  if (firstPlayerIndex < 0 || firstPlayerIndex >= playerCount) throw new Error("先手玩家索引无效");

  const shuffled = shuffle(deck, random);
  const hands = Array.from({ length: playerCount }, () => [] as Card[]);
  for (let n = 0; n < 4; n++) {
    for (let offset = 0; offset < playerCount; offset++) {
      const index = (firstPlayerIndex + offset) % playerCount;
      const card = shuffled.pop();
      if (card) hands[index].push(card);
    }
  }
  const extra = shuffled.pop();
  if (extra) hands[firstPlayerIndex].push(extra);
  return { hands, drawPile: shuffled };
}
