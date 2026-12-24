import { describe, expect, it } from "vitest";
import { compareSingle, createDeck, dealCards, isValidGroup } from "../src/game/cards.js";
import { createGame, getLegalPlays, getRoundResult, passTurn, playCards } from "../src/game/engine.js";
import { createGameViewModel, toCardView } from "../src/ui/presenter.js";

describe("cards", () => {
  it("creates a standard 54-card deck with unique ids", () => {
    const deck = createDeck();
    expect(deck).toHaveLength(54);
    expect(new Set(deck.map(card => card.id)).size).toBe(54);
  });

  it("deals four cards to everyone and one extra to the starter", () => {
    const dealt = dealCards(createDeck(), 4, 2, () => 0.25);
    expect(dealt.hands.map(hand => hand.length)).toEqual([4, 4, 5, 4]);
    expect(dealt.drawPile).toHaveLength(37);
  });

  it("recognizes only same-rank normal groups up to three cards", () => {
    const deck = createDeck();
    expect(isValidGroup([deck[0], deck[13]])).toBe(true);
    expect(isValidGroup([deck[0], deck[1]])).toBe(false);
    expect(isValidGroup([deck[0], deck[1], deck[2], deck[3]])).toBe(false);
  });

  it("allows jokers only as single cards, never as pairs or triples", () => {
    const small = { id: "joker-small", rank: "SJ" as const, suit: "joker" as const };
    const big = { id: "joker-big", rank: "BJ" as const, suit: "joker" as const };
    const ordinary = createDeck().find(card => card.rank === "5")!;
    expect(isValidGroup([small])).toBe(true);
    expect(isValidGroup([big])).toBe(true);
    expect(isValidGroup([small, big])).toBe(false);
    expect(isValidGroup([small, ordinary])).toBe(false);
    expect(isValidGroup([small, big, ordinary])).toBe(false);
  });

  it("applies the disciple and demon hierarchy", () => {
    const card = (rank: any) => ({ id: rank, rank, suit: "spades" as const });
    expect(compareSingle(card("5"), card("8"))).toBeGreaterThan(0);
    expect(compareSingle(card("8"), card("3"))).toBeGreaterThan(0);
    expect(compareSingle(card("K"), card("Q"))).toBeGreaterThan(0);
    expect(compareSingle(card("10"), card("5"))).toBeGreaterThan(0);
    expect(compareSingle(card("J"), card("10"))).toBeGreaterThan(0);
  });

  it("treats 4, 6, 7, 9 and J as equal-rank small demons", () => {
    const card = (rank: any) => ({ id: rank, rank, suit: "spades" as const });
    for (const rank of ["4", "6", "7", "9", "J"]) {
      expect(compareSingle(card(rank), card("Q"))).toBeLessThan(0);
      expect(compareSingle(card(rank), card("K"))).toBeLessThan(0);
      expect(compareSingle(card(rank), card("10"))).toBeGreaterThan(0);
    }
    expect(compareSingle(card("4"), card("6"))).toBe(0);
    expect(compareSingle(card("9"), card("J"))).toBe(0);
    expect(compareSingle(card("5"), card("4"))).toBeGreaterThan(0);
  });
});

describe("game engine", () => {
  it("initializes a game for 2–6 players", () => {
    const game = createGame({ playerNames: ["甲", "乙", "丙"], firstPlayerIndex: 1, random: () => 0.2 });
    expect(game.players[1].hand).toHaveLength(5);
    expect(game.currentPlayerIndex).toBe(1);
    expect(game.drawPile).toHaveLength(41);
  });

  it("rejects an out-of-turn action", () => {
    const game = createGame({ playerNames: ["甲", "乙"], firstPlayerIndex: 0, random: () => 0.3 });
    expect(() => passTurn(game, "player-2")).toThrow("还没轮到该玩家");
  });

  it("exposes legal plays for the current player", () => {
    const game = createGame({ playerNames: ["甲", "乙"], firstPlayerIndex: 0, random: () => 0.1 });
    expect(getLegalPlays(game, "player-1").length).toBeGreaterThan(0);
  });

  it("collects the table when a player passes", () => {
    const game = createGame({ playerNames: ["甲", "乙"], firstPlayerIndex: 0, random: () => 0.1 });
    const card = game.players[0].hand.find(c => c.rank !== "A" && c.rank !== "2")!;
    playCards(game, "player-1", [card.id]);
    const next = game.players[game.currentPlayerIndex];
    passTurn(game, next.id);
    expect(next.collectedCount).toBe(1);
    expect(game.tablePlay).toBeNull();
    expect(game.roundStarterId).toBe(next.id);
  });

  it("does not allow passing when leading an empty table", () => {
    const game = createGame({ playerNames: ["甲", "乙"], firstPlayerIndex: 0 });
    expect(() => passTurn(game, "player-1")).toThrow("当前没有桌面牌，不能过牌");
  });

  it("A skips exactly the next active player and keeps the table play", () => {
    const game = createGame({ playerNames: ["甲", "乙", "丙"], firstPlayerIndex: 0 });
    const ace = createDeck().find(c => c.rank === "A")!;
    game.players[0].hand = [{ ...ace, id: "test-A" }, { ...createDeck().find(c => c.rank === "4")!, id: "extra" }];
    game.tablePlay = { cards: [{ ...createDeck()[0], id: "table-card" }], kind: "normal", playerId: "player-3" };
    playCards(game, "player-1", ["test-A"]);
    expect(game.skippedPlayerId).toBe("player-2");
    expect(game.currentPlayerIndex).toBe(2);
    expect(game.tablePlay?.cards[0].id).toBe("table-card");
    expect(game.discardPile.some(c => c.id === "test-A")).toBe(true);
    expect(game.players[0].hand).toHaveLength(2);
  });

  it("2 reverses direction before selecting the next player", () => {
    const game = createGame({ playerNames: ["甲", "乙", "丙"], firstPlayerIndex: 0 });
    const two = createDeck().find(c => c.rank === "2")!;
    game.players[0].hand = [{ ...two, id: "test-2" }, { ...createDeck().find(c => c.rank === "4")!, id: "extra" }];
    playCards(game, "player-1", ["test-2"]);
    expect(game.direction).toBe(-1);
    expect(game.currentPlayerIndex).toBe(2);
    expect(game.players[0].hand).toHaveLength(2);
  });

  it("allows matching demon pairs to beat a single disciple card, but rejects mixed ranks", () => {
    const game = createGame({ playerNames: ["甲", "乙", "丙"], firstPlayerIndex: 0 });
    const deck = createDeck();
    const demon4 = { ...deck.find(c => c.rank === "4")!, id: "demon-4" };
    const demon4b = { ...deck.filter(c => c.rank === "4")[1], id: "demon-4b" };
    const demonQ = { ...deck.find(c => c.rank === "Q")!, id: "demon-Q" };
    game.players[0].hand = [demon4, demon4b, demonQ];
    game.tablePlay = { cards: [{ ...deck.find(c => c.rank === "3")!, id: "disciple-3" }], kind: "normal", playerId: "player-2" };
    expect(getLegalPlays(game, "player-1")).toContainEqual([demon4, demon4b]);
    expect(getLegalPlays(game, "player-1")).not.toContainEqual([demon4, demonQ]);
    playCards(game, "player-1", ["demon-4", "demon-4b"]);
    expect(game.tablePlay?.cards.map(c => c.id)).toEqual(["demon-4", "demon-4b"]);
  });

  it("draws one card after a play, but the final card wins without drawing", () => {
    const game = createGame({ playerNames: ["甲", "乙", "丙"], firstPlayerIndex: 0 });
    const played = { ...createDeck().find(c => c.rank === "5")!, id: "played" };
    const held = { ...createDeck().find(c => c.rank === "4")!, id: "held" };
    const draw = { ...createDeck().find(c => c.rank === "6")!, id: "drawn" };
    game.players[0].hand = [played, held];
    game.drawPile = [draw];
    playCards(game, "player-1", ["played"]);
    expect(game.players[0].hand.map(c => c.id)).toContain("drawn");
    expect(game.drawPile).toHaveLength(0);

    const finalGame = createGame({ playerNames: ["甲", "乙", "丙"], firstPlayerIndex: 0 });
    finalGame.players[0].hand = [{ ...played, id: "last" }];
    finalGame.drawPile = [draw];
    playCards(finalGame, "player-1", ["last"]);
    expect(finalGame.status).toBe("finished");
    expect(finalGame.winnerId).toBe("player-1");
    expect(finalGame.players[0].hand).toHaveLength(0);
    expect(finalGame.drawPile).toHaveLength(1);
  });

  it("returns final collection totals after the round ends", () => {
    const game = createGame({ playerNames: ["甲", "乙"], firstPlayerIndex: 0, random: () => 0.1 });
    game.players[0].finished = true;
    game.players[1].finished = false;
    game.players[1].hand = [];
    game.players[0].collectedCount = 2;
    game.players[1].collectedCount = 1;
    game.status = "finished";
    game.winnerId = "player-1";
    expect(getRoundResult(game).collectorId).toBe("player-1");
  });
});


describe("game presentation model", () => {
  it("maps card ranks, roles and suits into display data", () => {
    expect(toCardView({ id: "hearts-5", rank: "5", suit: "hearts" })).toEqual({
      id: "hearts-5", rank: "5", role: "孙悟空", suit: "红桃", color: "red"
    });
    expect(toCardView({ id: "joker-big", rank: "BJ", suit: "joker" }).role).toBe("如来");
  });

  it("builds a view model with player turn, hand, legal actions and piles", () => {
    const game = createGame({ playerNames: ["玩家", "电脑甲", "电脑乙"], firstPlayerIndex: 0, random: () => 0.2 });
    const view = createGameViewModel(game, "player-1");
    expect(view.currentPlayerName).toBe("玩家");
    expect(view.players[0].isCurrent).toBe(true);
    expect(view.players[0].isLocal).toBe(true);
    expect(view.localHand).toHaveLength(5);
    expect(view.legalPlayIds.length).toBeGreaterThan(0);
    expect(view.canPass).toBe(false);
    expect(view.drawPileCount).toBe(41);
    expect(view.directionLabel).toBe("顺时针");
  });

  it("rejects a local player id that is not part of the game", () => {
    const game = createGame({ playerNames: ["玩家", "电脑"], firstPlayerIndex: 0 });
    expect(() => createGameViewModel(game, "missing")).toThrow("找不到本地玩家");
  });
});
