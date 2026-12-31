import { describe, expect, it } from 'vitest';
import {
  advanceDay, advanceEventStage, buySupplies, buyUpgrade, canSign, eventAction,
  finalEnding, markReady, menuStats, negotiate, newGame, prepareOrder, resolveEvent,
  selectOrder, setQuote, settleEvent, signOrder, startEvent, waitUntil,
} from './game';
import type { GameState } from './types';

function firstOrder(state: GameState) {
  return state.orders.find((order) => order.date === 5)!;
}

function playUntilEvent(state: GameState) {
  let next = selectOrder(state, firstOrder(state).id);
  next = negotiate(next, firstOrder(next).id);
  next = signOrder(next, firstOrder(next).id);
  next = buySupplies(next, firstOrder(next).id);
  next = prepareOrder(next, firstOrder(next).id);
  next = markReady(next, firstOrder(next).id);
  next = waitUntil(next, 5);
  next = startEvent(next, firstOrder(next).id);
  return next;
}

describe('流水席 MVP rules', () => {
  it('starts on March 1 with the documented resources and first longevity order', () => {
    const state = newGame();
    expect(state.cash).toBe(15000);
    expect(state.upgrades).toMatchObject({ stoves: 1, steamers: 4, tables: 10, bowls: 120 });
    expect(firstOrder(state)).toMatchObject({ tables: 10, eventType: '寿宴', date: 5 });
  });

  it('validates the first menu and collects a 30% deposit', () => {
    let state = selectOrder(newGame(), firstOrder(newGame()).id);
    const order = firstOrder(state);
    expect(menuStats(order).missing).toEqual([]);
    expect(menuStats(order).allergenHits).toEqual([]);
    expect(canSign(order)).toBe(true);
    state = negotiate(state, order.id);
    const cash = state.cash;
    state = signOrder(state, order.id);
    expect(firstOrder(state).deposit).toBe(Math.round(order.quote * 10 * 0.3));
    expect(state.cash).toBe(cash + firstOrder(state).deposit);
  });

  it('runs all seven service stages and settles the first banquet', () => {
    let state = playUntilEvent(newGame());
    expect(state.eventRun).not.toBeNull();
    state = eventAction(state, 'focus');
    let guard = 0;
    while (!state.eventRun!.finished && guard < 12) {
      if (state.eventRun!.pendingEvent) state = resolveEventForTest(state);
      state = advanceEventStage(state);
      guard += 1;
    }
    if (state.eventRun!.pendingEvent) state = resolveEventForTest(state);
    expect(state.eventRun!.finished).toBe(true);
    expect(state.eventRun!.served).toBe(7);
    state = settleEvent(state);
    expect(firstOrder(state).status).toBe('completed');
    expect(firstOrder(state).score).toBeGreaterThanOrEqual(60);
    expect(state.completed).toBe(1);
    expect(state.totalTables).toBeGreaterThanOrEqual(10);
    expect(finalEnding(state)).toBeTruthy();
  });

  it('keeps staff and equipment upgrades meaningful', () => {
    let state = newGame();
    state = buyUpgrade(state, 'steamers');
    expect(state.upgrades.steamers).toBe(8);
    expect(state.cash).toBe(13800);
    state = buyUpgrade(state, 'steamers');
    expect(state.cash).toBe(13800);
  });

  it('gives every generated order a valid suggested menu with its required dish', () => {
    const state = newGame();
    for (const order of state.orders) {
      const stats = menuStats(order);
      expect(stats.missing, `${order.id}: ${stats.missing.join(',')}`).toEqual([]);
      expect(stats.allergenHits, `${order.id}: ${stats.allergenHits.join(',')}`).toEqual([]);
      expect(order.menu.map((id) => id.length)).toBeTruthy();
      expect(canSign(order), `${order.id} cost rate ${stats.costRate}`).toBe(true);
    }
  });

  it('settles monthly wages on day 30', () => {
    let state = waitUntil(newGame(), 30);
    const cash = state.cash;
    state = advanceDay(state);
    expect(state.gameOver).toBe(true);
    expect(state.wagePaid).toBe(true);
    expect(state.cash).toBe(cash - 7600);
  });
});

function resolveEventForTest(state: GameState) {
  const event = state.eventRun!.pendingEvent!;
  const affordable = event.choices.find((choice) => {
    if (['getPermit', 'apologize'].includes(choice.effect)) return state.cash >= 2000;
    if (choice.effect === 'bigTent') return state.cash >= 500;
    return true;
  });
  return resolveEvent(state, affordable ?? event.choices[event.choices.length - 1]);
}
