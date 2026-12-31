import { describe, expect, it } from 'vitest';
import {
  advanceDay, advanceEventStage, buySupplies, buyUpgrade, canSign, coreStaff, eventAction,
  eventStaff, estimatedPurchase, finalEnding, markReady, menuStats, negotiate, newGame,
  normalizeGame, prepareOrder, removeMenuPreset, rentalQuote, resolveEvent,
  saveMenuPreset, selectOrder, settleEvent, signOrder, startEvent, waitUntil,
  applyMenuPreset,
} from './game';
import type { GameState, Order } from './types';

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

  it('charges rental for missing tables and bowls, then upgrades reduce it', () => {
    let state = newGame();
    const wedding = state.orders.find((order) => order.tables === 18)!;
    const rental = rentalQuote(state, wedding);
    expect(rental.tableCount).toBe(8);
    expect(rental.bowlCount).toBe(96);
    expect(rental.total).toBe(216);
    state = buyUpgrade(state, 'tables');
    state = buyUpgrade(state, 'bowls');
    expect(rentalQuote(state, wedding).total).toBe(0);
  });

  it('makes the apprentice and fridge change actual event numbers', () => {
    let state = playUntilEvent(newGame());
    const baseQuality = state.eventRun!.quality;
    const baseDp = state.eventRun!.decisionPoints;
    let upgraded = newGame();
    upgraded = buyUpgrade(upgraded, 'apprentice');
    upgraded = buyUpgrade(upgraded, 'fridge');
    expect(coreStaff(upgraded)).toBe(5);
    const order = firstOrder(upgraded);
    upgraded.orders = upgraded.orders.map((item) => item.id === order.id ? { ...item, status: 'ready', prepDone: true, date: 5 } : item);
    upgraded.day = 5;
    upgraded = startEvent(upgraded, order.id);
    expect(eventStaff(upgraded, firstOrder(upgraded))).toBe(5 + firstOrder(upgraded).tempStaff);
    expect(upgraded.eventRun!.quality).toBeGreaterThanOrEqual(baseQuality);
    expect(upgraded.eventRun!.decisionPoints).toBe(baseDp + 1);
  });

  it('does not start a second banquet over an unfinished one', () => {
    let state = playUntilEvent(newGame());
    const other = state.orders.find((order) => order.date === 4)!;
    state.orders = state.orders.map((order) => order.id === other.id ? { ...order, date: 5, status: 'ready', prepDone: true } : order);
    const cash = state.cash;
    const next = startEvent(state, other.id);
    expect(next).toBe(state);
    expect(next.cash).toBe(cash);
  });

  it('normalizes old saves with new cost fields', () => {
    const old = newGame();
    old.orders = old.orders.map((order) => {
      const legacy: Partial<Order> = { ...order };
      delete legacy.rentalCost;
      return legacy as Order;
    });
    const migrated = normalizeGame(old as GameState);
    expect(migrated.orders.every((order) => order.rentalCost === 0)).toBe(true);
  });

  it('adds a county order after food-service registration', () => {
    let state = newGame();
    const count = state.orders.length;
    state = buyUpgrade(state, 'permit');
    expect(state.upgrades.permit).toBe(true);
    expect(state.orders.length).toBe(count + 1);
    expect(state.orders.some((order) => order.village === '县城' && order.venue === '县城酒店')).toBe(true);
  });

  it('removes the hot-weather purchase premium with a fridge', () => {
    let state = newGame();
    const hotOrder = state.orders.find((order) => order.weather === '高温')!;
    const regular = estimatedPurchase(state, hotOrder);
    state = buyUpgrade(state, 'fridge');
    expect(estimatedPurchase(state, hotOrder)).toBeLessThan(regular);
  });

  it('does not punish unsigned leads that expire', () => {
    let state = newGame();
    state = { ...state, day: 5, reputation: 100 };
    state = advanceDay(state);
    expect(state.day).toBe(6);
    expect(state.reputation).toBe(100);
    expect(state.orders.find((order) => order.date === 4)!.status).toBe('lost');
    expect(state.log[0]).toContain('未签约');
  });

  it('refunds and records a signed order missed at day end', () => {
    let state = newGame();
    const order = firstOrder(state);
    state.orders = state.orders.map((item) => item.id === order.id ? { ...item, status: 'signed', deposit: 1000 } : item);
    state = { ...state, day: 5, cash: 10000, reputation: 100 };
    state = advanceDay(state);
    expect(firstOrder(state).status).toBe('lost');
    expect(state.cash).toBe(9000);
    expect(state.reputation).toBe(95);
  });

  it('clears an unfinished event when its order is missed', () => {
    let state = newGame();
    const order = firstOrder(state);
    state.orders = state.orders.map((item) => item.id === order.id ? { ...item, status: 'ready' } : item);
    state = {
      ...state,
      day: 5,
      eventRun: {
        orderId: order.id, stage: 2, quality: 80, cold: 0, decisionPoints: 3,
        actionUsed: false, boost: 0, served: 2, incidentCount: 0,
        pendingEvent: null, usedEvents: [], log: [], finished: false,
      },
    };
    state = advanceDay(state);
    expect(state.eventRun).toBeNull();
  });

  it('saves, applies, and deletes reusable menu presets', () => {
    let state = newGame();
    const order = firstOrder(state);
    state = saveMenuPreset(state, '寿宴稳当席', order.menu);
    expect(state.menuPresets).toHaveLength(1);
    const presetId = state.menuPresets[0].id;
    state.orders = state.orders.map((item) => item.id === order.id ? { ...item, menu: [] } : item);
    state = applyMenuPreset(state, order.id, presetId);
    expect(firstOrder(state).menu.length).toBeGreaterThanOrEqual(8);
    state = removeMenuPreset(state, presetId);
    expect(state.menuPresets).toHaveLength(0);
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
