import { DISHES, EVENT_TYPES, RANDOM_EVENTS, STAGE_NAMES } from './data';
import type { Dish, EventChoice, GameState, MenuStats, Order, OrderStatus, EventType } from './types';

export const SAVE_KEY = 'liushui-xi-save-v1';
export const WEEKDAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
export const SLOTS = ['上午', '下午', '晚上'];
export const VEG_IDS = new Set(['muer', 'shicai', 'shengcai', 'nuomifan', 'hongdou']);

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export const money = (value: number) => `¥${Math.round(value).toLocaleString('zh-CN')}`;
export const dishById = (id: string) => DISHES.find((dish) => dish.id === id)!;
export const weekdayOf = (day: number) => (day - 1) % 7;
export const isWeekend = (day: number) => weekdayOf(day) >= 5;
export const isMarketDay = (day: number) => weekdayOf(day) === 3;

function random(seed: number) {
  let t = seed + 0x6d2b79f5;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function nextSeed(seed: number) {
  return (Math.imul(seed, 1664525) + 1013904223) >>> 0;
}

export function suggestMenu(eventType: EventType, requirements: string[], mustHave?: string) {
  const menu = ['luwei', 'muer', 'baiqieji', 'luyu', 'meicai', 'shicai', 'litang', 'hongdou'];
  menu.push(eventType === '寿宴' ? 'shoutao' : 'nuomifan');
  if (requirements.includes('海鲜忌口')) menu[3] = 'zhushou';
  if (requirements.includes('不吃猪肉')) menu[4] = 'baizhuoxia';
  if (requirements.includes('海鲜忌口') && requirements.includes('不吃猪肉')) menu[4] = 'baiqieji';
  const required = DISHES.find((dish) => dish.name === mustHave);
  if (required && !menu.includes(required.id)) menu.push(required.id);
  return [...new Set(menu)];
}

function makeOrder(
  seed: number,
  config: {
    day: number;
    eventType: EventType;
    tables: number;
    host: string;
    village: string;
    distance: number;
    venue: Order['venue'];
    weather: Order['weather'];
    requirements: string[];
    mustHave: string;
    faceNeed?: 1 | 2 | 3;
  },
): Order {
  const type = EVENT_TYPES[config.eventType];
  const r = random(seed);
  const spread = type.maxBudget - type.minBudget;
  const budgetMin = Math.round((type.minBudget + spread * r * 0.25) / 8) * 8;
  const budgetMax = Math.round((budgetMin + spread * (0.45 + random(seed + 1) * 0.3)) / 8) * 8;
  return {
    id: `order-${config.day}-${config.eventType}`,
    host: config.host,
    village: config.village,
    distance: config.distance,
    date: config.day,
    eventType: config.eventType,
    tables: config.tables,
    budgetMin,
    budgetMax: Math.max(budgetMin + 80, budgetMax),
    quote: Math.round((budgetMin + Math.max(budgetMin + 80, budgetMax)) / 2 / 8) * 8,
    venue: config.venue,
    weather: config.weather,
    faceNeed: config.faceNeed ?? 2,
    requirements: config.requirements,
    mustHave: config.mustHave,
    status: 'lead',
    menu: suggestMenu(config.eventType, config.requirements, config.mustHave),
    deposit: 0,
    buffer: 0.07,
    tempStaff: Math.max(0, Math.ceil(config.tables / 2) + 1 - 4),
    prepDone: false,
    purchaseCost: 0,
    staffCost: 0,
    rentalCost: 0,
    extraTables: 0,
  };
}

export function createOrders() {
  const configs: Parameters<typeof makeOrder>[1][] = [
    { day: 5, eventType: '寿宴', tables: 10, host: '周伯寿', village: '杏花村', distance: 2, venue: '院子', weather: '晴', requirements: ['忌辣', '牙口不好'], mustHave: '寿桃包', faceNeed: 2 },
    { day: 4, eventType: '乔迁/开业', tables: 8, host: '赵有财', village: '柳树湾', distance: 6, venue: '路边', weather: '小雨', requirements: ['开席准时'], mustHave: '炒时蔬' },
    { day: 6, eventType: '婚宴', tables: 18, host: '陈国强', village: '石桥镇', distance: 11, venue: '祠堂', weather: '晴', requirements: ['吉时开席'], mustHave: '清蒸鲈鱼', faceNeed: 3 },
    { day: 7, eventType: '满月/百日', tables: 10, host: '林小满', village: '杏花村', distance: 2, venue: '院子', weather: '晴', requirements: ['少油少辣'], mustHave: '红豆糖水', faceNeed: 1 },
    { day: 10, eventType: '升学宴', tables: 12, host: '王老师', village: '荷塘村', distance: 8, venue: '晒场', weather: '高温', requirements: ['分量要足'], mustHave: '糯米饭' },
    { day: 12, eventType: '寿宴', tables: 12, host: '黄婆婆', village: '柳树湾', distance: 6, venue: '祠堂', weather: '大风', requirements: ['海鲜忌口'], mustHave: '寿桃包' },
    { day: 14, eventType: '白事豆腐饭', tables: 10, host: '刘理事', village: '石桥镇', distance: 11, venue: '祠堂', weather: '小雨', requirements: ['素净准时'], mustHave: '炒时蔬', faceNeed: 1 },
    { day: 17, eventType: '婚宴', tables: 22, host: '张建设', village: '荷塘村', distance: 8, venue: '晒场', weather: '暴雨', requirements: ['不吃猪肉'], mustHave: '白灼虾', faceNeed: 3 },
    { day: 20, eventType: '乔迁/开业', tables: 12, host: '吴老板', village: '杏花村', distance: 2, venue: '路边', weather: '晴', requirements: ['开席准时'], mustHave: '红烧猪手', faceNeed: 2 },
    { day: 24, eventType: '升学宴', tables: 18, host: '周司仪', village: '石桥镇', distance: 11, venue: '院子', weather: '晴', requirements: ['饮料要多'], mustHave: '糯米饭' },
    { day: 27, eventType: '婚宴', tables: 24, host: '李记厨班', village: '荷塘村', distance: 8, venue: '祠堂', weather: '小雨', requirements: ['吉时开席'], mustHave: '蒜蓉粉丝蒸扇贝', faceNeed: 3 },
    { day: 29, eventType: '寿宴', tables: 16, host: '老支书', village: '杏花村', distance: 2, venue: '院子', weather: '晴', requirements: ['牙口不好'], mustHave: '寿桃包', faceNeed: 3 },
  ];
  return configs.map((config, index) => makeOrder(1307 + index * 97, config));
}

export function createCountyOrder(day: number, seed: number): Order {
  const order = makeOrder(seed, {
    day,
    eventType: '乔迁/开业',
    tables: 15,
    host: '县机关事务局',
    village: '县城',
    distance: 18,
    venue: '县城酒店',
    weather: '晴',
    requirements: ['需备案'],
    mustHave: '清蒸鲈鱼',
    faceNeed: 2,
  });
  return { ...order, id: `county-${day}` };
}

export function newGame(): GameState {
  return {
    version: 1,
    seed: 20260301,
    day: 1,
    slot: 0,
    cash: 15000,
    reputation: 0,
    marketFactor: 1,
    orders: createOrders(),
    activeOrderId: null,
    menuPresets: [],
    upgrades: { stoves: 1, steamers: 4, tables: 10, bowls: 120, canopy: false, fridge: false, vehicle: '三轮车', permit: false, apprentice: false },
    eventRun: null,
    completed: 0,
    totalTables: 0,
    goodReviews: 0,
    totalIncidents: 0,
    wagePaid: false,
    gameOver: false,
    log: ['三月一日，陈记厨班出第一趟门。先把周伯寿的寿宴办稳当。'],
  };
}

export const activeOrder = (state: GameState) => state.orders.find((order) => order.id === state.activeOrderId) ?? null;
export const getOrder = (state: GameState, id: string) => state.orders.find((order) => order.id === id)!;
export const recommendStaff = (tables: number) => Math.max(4, Math.ceil(tables / 2) + 1);
export const travelFee = (distance: number) => (distance >= 10 ? Math.min(500, 200 + (distance - 10) * 30) : 0);
export const staffDayRate = (day: number) => (isWeekend(day) ? 168 : 140);
export const coreStaff = (state: GameState) => 4 + (state.upgrades.apprentice ? 1 : 0);
export const eventStaff = (state: GameState, order: Order) => coreStaff(state) + order.tempStaff;

export function rentalQuote(state: GameState, order: Order) {
  const tables = order.tables + order.extraTables;
  const tableCount = Math.max(0, tables - state.upgrades.tables);
  const bowlCount = Math.max(0, tables * 12 - state.upgrades.bowls);
  const needsRainTent = order.weather !== '晴' && order.venue !== '祠堂' && !state.upgrades.canopy;
  const tableCost = tableCount * 15;
  const bowlCost = bowlCount;
  const tentCost = needsRainTent ? 300 : 0;
  return { tableCount, bowlCount, needsRainTent, tableCost, bowlCost, tentCost, total: tableCost + bowlCost + tentCost };
}

export function menuStats(order: Order): MenuStats {
  const dishes = order.menu.map(dishById).filter(Boolean);
  const has = (category: Dish['categories'][number]) => dishes.filter((dish) => dish.categories.includes(category)).length;
  const missing: string[] = [];
  if (dishes.length < 8) missing.push(`还差 ${8 - dishes.length} 道菜`);
  if (dishes.length > 12) missing.push('最多 12 道菜');
  if (has('冷盘') < 2) missing.push('冷盘至少 2 道');
  if (has('大菜') < 3) missing.push('大菜至少 3 道');
  if (has('汤') < 1) missing.push('加一道汤');
  if (has('主食') < 1) missing.push('加一道主食');
  if (!dishes.some((dish) => VEG_IDS.has(dish.id))) missing.push('加一道素菜');
  const allergenHits = dishes.filter((dish) => dish.allergens.some((tag) => order.requirements.includes(tag))).map((dish) => dish.name);
  if (order.mustHave && !dishes.some((dish) => dish.name === order.mustHave)) missing.push(`必点：${order.mustHave}`);
  const cost = dishes.reduce((sum, dish) => sum + dish.cost, 0);
  const costRate = order.quote > 0 ? cost / order.quote : 0;
  const mains = dishes.filter((dish) => dish.categories.includes('大菜'));
  const face = mains.length ? mains.reduce((sum, dish) => sum + dish.face, 0) / mains.length : 0;
  let score = 100 - missing.length * 11 - allergenHits.length * 40;
  if (costRate > 0.55) score -= 25;
  else if (costRate > 0.52) score -= 8;
  else if (costRate < 0.35) score -= 5;
  if (face < order.faceNeed + 2) score -= 8;
  return { count: dishes.length, cost, costRate, face, missing, allergenHits, score: clamp(Math.round(score), 0, 100) };
}

export function canSign(order: Order) {
  const stats = menuStats(order);
  return stats.missing.length === 0 && stats.allergenHits.length === 0 && stats.costRate <= 0.6;
}

export function reputationLevel(reputation: number) {
  if (reputation >= 700) return { level: 5, name: '县里名宴', next: 700 };
  if (reputation >= 350) return { level: 4, name: '乡镇头牌', next: 700 };
  if (reputation >= 150) return { level: 3, name: '十里八乡有名', next: 350 };
  if (reputation >= 50) return { level: 2, name: '邻村晓得', next: 150 };
  return { level: 1, name: '村里新厨班', next: 50 };
}

function updateOrder(state: GameState, id: string, update: Partial<Order>): GameState {
  return { ...state, orders: state.orders.map((order) => (order.id === id ? { ...order, ...update } : order)) };
}

function appendLog(state: GameState, text: string): GameState {
  return { ...state, log: [text, ...state.log].slice(0, 50) };
}

export function selectOrder(state: GameState, id: string): GameState {
  return { ...state, activeOrderId: id };
}

export function setQuote(state: GameState, id: string, quote: number): GameState {
  const order = getOrder(state, id);
  if (!['lead', 'negotiated'].includes(order.status)) return state;
  return updateOrder(state, id, { quote });
}

export function setBuffer(state: GameState, id: string, buffer: number): GameState {
  return updateOrder(state, id, { buffer });
}

export function setTempStaff(state: GameState, id: string, tempStaff: number): GameState {
  return updateOrder(state, id, { tempStaff: clamp(tempStaff, 0, 12) });
}

export function toggleDish(state: GameState, id: string, dishId: string): GameState {
  const order = getOrder(state, id);
  if (!['negotiated', 'lead'].includes(order.status)) return state;
  const menu = order.menu.includes(dishId) ? order.menu.filter((item) => item !== dishId) : [...order.menu, dishId];
  return updateOrder(state, id, { menu });
}

export function saveMenuPreset(state: GameState, name: string, dishIds: string[]): GameState {
  const cleanName = name.trim().slice(0, 18);
  const validIds = [...new Set(dishIds)].filter((id) => DISHES.some((dish) => dish.id === id));
  if (!cleanName || validIds.length === 0) return state;
  const existing = state.menuPresets.find((preset) => preset.name === cleanName);
  const preset = { id: existing?.id ?? `preset-${Date.now().toString(36)}`, name: cleanName, dishIds: validIds };
  const menuPresets = existing
    ? state.menuPresets.map((item) => item.id === existing.id ? preset : item)
    : [...state.menuPresets, preset].slice(-8);
  return appendLog({ ...state, menuPresets }, `存下菜单套餐“${cleanName}”，以后可直接套用。`);
}

export function applyMenuPreset(state: GameState, orderId: string, presetId: string): GameState {
  const order = getOrder(state, orderId);
  const preset = state.menuPresets.find((item) => item.id === presetId);
  if (!preset || !['lead', 'negotiated'].includes(order.status)) return state;
  return updateOrder(state, orderId, { menu: [...preset.dishIds] });
}

export function removeMenuPreset(state: GameState, presetId: string): GameState {
  return { ...state, menuPresets: state.menuPresets.filter((preset) => preset.id !== presetId) };
}

export function negotiate(state: GameState, id: string): GameState {
  const order = getOrder(state, id);
  if (order.status !== 'lead') return state;
  if (order.quote > order.budgetMax && state.reputation < 150) return state;
  let next = updateOrder(state, id, { status: 'negotiated' });
  next = { ...next, activeOrderId: id };
  return appendLog(next, `${order.host}认可了 ${money(order.quote)}/桌的报价，就等菜单定下来。`);
}

export function signOrder(state: GameState, id: string): GameState {
  const order = getOrder(state, id);
  if (order.status !== 'negotiated' || !canSign(order)) return state;
  const deposit = Math.round(order.quote * order.tables * 0.3);
  let next = updateOrder(state, id, { status: 'signed', deposit });
  next = { ...next, cash: next.cash + deposit };
  return appendLog(next, `${order.eventType}签单，收 30% 订金 ${money(deposit)}。`);
}

export function estimatedPurchase(state: GameState, order: Order) {
  const stats = menuStats(order);
  const weatherFactor = order.weather === '暴雨' || (order.weather === '高温' && !state.upgrades.fridge) ? 1.08 : 1;
  return Math.round(stats.cost * order.tables * (1 + order.buffer) * state.marketFactor * weatherFactor);
}

export function buySupplies(state: GameState, id: string): GameState {
  const order = getOrder(state, id);
  if (order.status !== 'signed') return state;
  const cost = estimatedPurchase(state, order);
  if (state.cash < cost) return state;
  let next = updateOrder(state, id, { status: 'purchased', purchaseCost: cost });
  next = { ...next, cash: next.cash - cost };
  return appendLog(next, `按 ${order.tables} 桌和 ${Math.round(order.buffer * 100)}% 损耗备料，支出 ${money(cost)}。`);
}

export function prepareOrder(state: GameState, id: string): GameState {
  const order = getOrder(state, id);
  if (order.status !== 'purchased' || order.prepDone) return state;
  return appendLog(updateOrder(state, id, { prepDone: true }), '卤锅起了，干货发了，半成品已按席面备齐。');
}

export function markReady(state: GameState, id: string): GameState {
  const order = getOrder(state, id);
  if (order.status !== 'purchased' || !order.prepDone) return state;
  return appendLog(updateOrder(state, id, { status: 'ready' }), `${order.host}这场的菜单、帮工和设备都已落实。`);
}

function payWages(state: GameState): GameState {
  if (state.wagePaid) return state;
  return { ...state, cash: state.cash - 7600, wagePaid: true, log: [`月底结固定班底工资 ${money(7600)}。`, ...state.log] };
}

function processNewDay(state: GameState): GameState {
  const newDay = state.day + 1;
  let next: GameState = {
    ...state,
    day: newDay,
    slot: 0,
    marketFactor: clamp(0.86 + random(nextSeed(state.seed)) * 0.28 - (isMarketDay(newDay) ? 0.1 : 0), 0.75, 1.25),
    seed: nextSeed(state.seed),
  };
  const missed: string[] = [];
  const breached: string[] = [];
  const lostIds: string[] = [];
  next.orders = next.orders.map((order) => {
    if (order.date < newDay && !['completed', 'lost'].includes(order.status)) {
      missed.push(order.host);
      lostIds.push(order.id);
      if (['signed', 'purchased', 'ready'].includes(order.status)) {
        breached.push(order.host);
        if (order.deposit > 0) next.cash -= order.deposit;
      }
      return { ...order, status: 'lost' as OrderStatus };
    }
    return order;
  });
  if (breached.length) next.reputation = Math.max(0, next.reputation - breached.length * 5);
  if (next.eventRun && lostIds.includes(next.eventRun.orderId)) next.eventRun = null;
  if (missed.length) {
    const breachNote = breached.length ? `，其中 ${breached.length} 单已签约，按约退还订金。` : '，未签约的信儿自然过期。';
    next.log = [`错过 ${missed.join('、')} 的订单${breachNote}`, ...next.log];
  }
  return next;
}

export function advanceDay(state: GameState): GameState {
  if (state.gameOver) return state;
  if (state.day >= 30) return { ...payWages(state), gameOver: true };
  return processNewDay(state);
}

export function waitUntil(state: GameState, date: number): GameState {
  let next = state;
  let guard = 0;
  while (next.day < date && !next.gameOver && guard < 30) {
    next = advanceDay(next);
    guard += 1;
  }
  return next;
}

export function startEvent(state: GameState, id: string): GameState {
  const order = getOrder(state, id);
  if (!['ready', 'purchased'].includes(order.status) || state.day !== order.date) return state;
  const runningOrder = state.eventRun ? getOrder(state, state.eventRun.orderId) : null;
  if (state.eventRun && runningOrder && !['completed', 'lost'].includes(runningOrder.status)) return state;
  const staffCost = order.tempStaff * staffDayRate(state.day);
  const rental = rentalQuote(state, order);
  if (state.cash < staffCost + rental.total) return state;
  const recommended = recommendStaff(order.tables);
  const vehicleBonus = state.upgrades.vehicle === '厢式货车' ? 2 : state.upgrades.vehicle === '面包车' ? 1 : 0;
  const fridgeBonus = state.upgrades.fridge && order.weather === '高温' ? 2 : 0;
  const apprenticeBonus = state.upgrades.apprentice ? 2 : 0;
  const weatherPenalty = ['暴雨', '大风'].includes(order.weather) && !state.upgrades.canopy ? 8 : order.weather === '小雨' ? 3 : 0;
  const quality = clamp(74 + (order.prepDone ? 10 : 0) + Math.min(6, order.tempStaff) - weatherPenalty + state.upgrades.stoves + vehicleBonus + fridgeBonus + apprenticeBonus, 48, 98);
  const run = {
    orderId: id,
    stage: 0,
    quality,
    cold: 0,
    decisionPoints: 3 + (order.prepDone ? 1 : 0) + (state.upgrades.apprentice ? 1 : 0),
    actionUsed: false,
    boost: 0,
    served: 0,
    incidentCount: 0,
    pendingEvent: null,
    usedEvents: [],
    log: [`${STAGE_TIMESafe(0)} 搭棚、摆桌、生火。今天按 ${order.tables} 桌备席。`],
    finished: false,
  };
  let next = updateOrder(state, id, { staffCost, rentalCost: rental.total });
  next = { ...next, cash: next.cash - staffCost - rental.total, eventRun: run };
  const rentalNote = rental.total ? `，租用设备 ${money(rental.total)}` : '';
  return appendLog(next, `${order.host}的${order.eventType}开席，${eventStaff(state, order)} 人上阵（建议 ${recommended} 人）${rentalNote}。`);
}

function STAGE_TIMESafe(index: number) {
  return ['06:00', '08:00', '11:30', '12:00', '12:30', '13:20', '13:40'][index];
}

export function eventAction(state: GameState, action: 'focus' | 'runner' | 'fruit'): GameState {
  const run = state.eventRun;
  if (!run || run.finished || run.pendingEvent || run.actionUsed) return state;
  if (action === 'fruit') {
    if (state.cash < 80) return state;
    return { ...state, cash: state.cash - 80, eventRun: { ...run, cold: clamp(run.cold - 10, 0, 100), quality: clamp(run.quality + 1, 20, 100), actionUsed: true, log: [`送果盘安抚前厅，冷场值下降。`, ...run.log] } };
  }
  if (run.decisionPoints <= 0) return state;
  if (action === 'focus') {
    return { ...state, eventRun: { ...run, decisionPoints: run.decisionPoints - 1, boost: run.boost + 7, actionUsed: true, log: ['掌勺亲自盯灶，下一轮出菜提速。', ...run.log] } };
  }
  return { ...state, eventRun: { ...run, decisionPoints: run.decisionPoints - 1, boost: run.boost + 3, cold: clamp(run.cold - 5, 0, 100), actionUsed: true, log: ['抽调一名帮工专职传菜，前厅空档缩短。', ...run.log] } };
}

function pickEvent(state: GameState, stage: number) {
  const order = activeOrder(state)!;
  if (state.completed === 0 && stage === 2) return RANDOM_EVENTS.find((event) => event.id === 'extra-table')!;
  if (![2, 4, 5].includes(stage)) return null;
  const r = random(state.seed + stage * 31 + state.completed * 17);
  if (r > 0.68 || (state.eventRun?.incidentCount ?? 0) >= 3) return null;
  let pool = RANDOM_EVENTS.filter((event) => !state.eventRun?.usedEvents.includes(event.id));
  if (order.weather === '晴') pool = pool.filter((event) => event.id !== 'rain');
  if (state.upgrades.permit) pool = pool.filter((event) => event.id !== 'inspection');
  if (!pool.length) return null;
  return pool[Math.floor(r * pool.length) % pool.length];
}

export function advanceEventStage(state: GameState): GameState {
  const run = state.eventRun;
  if (!run || run.finished || run.pendingEvent) return state;
  const order = getOrder(state, run.orderId);
  const tables = order.tables + order.extraTables;
  const staff = eventStaff(state, order);
  const recommended = recommendStaff(tables);
  const load = [0.55, 0.85, 0.55, 0.7, 1, 0.55, 0.35][run.stage];
  const pressure = (tables * load) / (staff * 1.4 + state.upgrades.stoves * 2.5 + state.upgrades.steamers * 0.45) * 10;
  const slow = order.menu.map(dishById).filter((dish) => dish.speed === '慢').length;
  const seed = nextSeed(state.seed);
  const noise = Math.round(random(seed) * 7) - 3;
  const gap = clamp(Math.round(pressure * 0.2 + slow * 1.5 + (order.prepDone ? 0 : 9) + noise - run.boost), 1, 38);
  const stageQuality = clamp(96 - gap * 1.15 + (order.prepDone ? 4 : -8) + (staff >= recommended ? 3 : -4) + menuStats(order).score * 0.05, 35, 100);
  const quality = clamp(Math.round(run.quality * 0.55 + stageQuality * 0.45), 20, 100);
  const cold = clamp(run.cold + Math.max(0, gap - 9) * 2.1, 0, 100);
  const nextStage = run.stage + 1;
  const nextRun = {
    ...run,
    stage: nextStage,
    quality,
    cold,
    boost: 0,
    served: run.served + 1,
    actionUsed: false,
    log: [`${STAGE_NAMES[run.stage]}：空档约 ${gap} 分钟，本轮品质 ${Math.round(stageQuality)}。${gap >= 20 ? '前厅开始催菜。' : gap <= 8 ? '出菜很稳。' : ''}`, ...run.log],
  };
  let next: GameState = { ...state, seed, eventRun: nextRun };
  if (nextStage >= STAGE_NAMES.length) {
    next.eventRun = { ...nextRun, finished: true, log: ['七轮菜全部上完，开始收桌、洗消和剩菜清点。', ...nextRun.log] };
    return next;
  }
  const event = pickEvent(next, nextStage);
  if (event) {
    next.eventRun = { ...next.eventRun!, pendingEvent: event, incidentCount: next.eventRun!.incidentCount + 1, usedEvents: [...next.eventRun!.usedEvents, event.id], log: [`突发：${event.title}`, ...next.eventRun!.log] };
  }
  return next;
}

export function resolveEvent(state: GameState, choice: EventChoice): GameState {
  const run = state.eventRun;
  if (!run?.pendingEvent) return state;
  const order = getOrder(state, run.orderId);
  let next: GameState = { ...state, cash: state.cash, eventRun: { ...run, pendingEvent: null } };
  let quality = run.quality;
  let cold = run.cold;
  let dp = run.decisionPoints;
  let boost = run.boost;
  let message = choice.detail;
  switch (choice.effect) {
    case 'bigTent': next.cash -= 500; cold -= 8; quality += 2; break;
    case 'moveHall': next.cash -= 200; cold += 3; break;
    case 'absorbCost':
      if (run.pendingEvent.id === 'rain') { cold += 16; quality -= 8; }
      else if (run.pendingEvent.id === 'pork-price') next.cash -= 8 * (order.tables + order.extraTables);
      else if (run.pendingEvent.id === 'staff-leave') { dp -= 1; cold += 5; }
      else { cold += 6; quality -= 2; }
      break;
    case 'changeMenu': next.cash += 80; quality -= 5; break;
    case 'extraHands': next.cash -= 360; quality += 3; boost += 3; break;
    case 'familyHelp': quality -= 3; boost += 1; break;
    case 'addTables': next = updateOrder(next, order.id, { extraTables: order.extraTables + 2 }); quality -= 2; break;
    case 'declineDeal': quality -= 2; break;
    case 'rushDish': dp -= 1; boost += 7; break;
    case 'calmGuests': next.cash -= 80; cold -= 10; break;
    case 'apologize': next.cash -= 600; next.reputation += 2; quality += 2; break;
    case 'deny': next.reputation = Math.max(0, next.reputation - 8); quality -= 7; break;
    case 'acceptDeal': next.cash -= 300; next.reputation += 3; break;
    case 'getPermit':
      if (next.cash >= 2000) { next.cash -= 2000; next.upgrades = { ...next.upgrades, permit: true }; }
      else { next.cash -= 500; message = '现金不够补办，先交罚款。'; }
      break;
    case 'payFine': next.cash -= 500; break;
    case 'greenEvent': next.cash -= 300; next.reputation += 5; break;
    case 'paperwork': quality += 2; break;
    case 'pose': dp -= 1; quality += 5; next.reputation += 2; break;
    case 'focus': break;
    case 'research': dp -= 1; quality += 7; break;
    case 'askMaster': next.cash -= 200; quality += 6; break;
  }
  next.eventRun = {
    ...next.eventRun!,
    quality: clamp(quality, 20, 100),
    cold: clamp(cold, 0, 100),
    decisionPoints: Math.max(0, dp),
    boost,
    log: [`${run.pendingEvent.title}：${choice.label}。${message}`, ...run.log],
  };
  return next;
}

export function settleEvent(state: GameState): GameState {
  const run = state.eventRun;
  if (!run?.finished) return state;
  const order = getOrder(state, run.orderId);
  if (order.status === 'completed' || order.status === 'lost') return state;
  const stats = menuStats(order);
  const quoteMid = (order.budgetMin + order.budgetMax) / 2;
  const quoteFace = clamp(88 - ((order.quote - quoteMid) / quoteMid) * 25, 55, 98);
  const service = clamp(100 - run.cold, 0, 100);
  const score = clamp(Math.round(run.quality * 0.55 + stats.score * 0.25 + service * 0.15 + quoteFace * 0.05), 0, 100);
  const contract = order.quote * (order.tables + order.extraTables);
  const travel = travelFee(order.distance);
  const bonus = score >= 85 ? Math.round(contract * 0.03) : score >= 70 ? 100 : 0;
  const penaltyRate = score < 55 ? 0.18 : score < 65 || run.cold >= 65 ? 0.1 : 0;
  const penalty = Math.round(contract * penaltyRate);
  const balance = contract + travel + bonus - penalty - order.deposit;
  const repDelta = score >= 85 ? 12 : score >= 70 ? 7 : score >= 60 ? 3 : -8;
  const review = score >= 85 ? '菜硬、席面体面，东家逢人就夸。' : score >= 70 ? '整体稳当，客人吃得满意。' : score >= 60 ? '有几处手忙脚乱，但总算圆了席。' : '出菜和席面都有欠缺，东家不太满意。';
  let next = updateOrder(state, order.id, { status: 'completed', score, review, payout: balance, repDelta });
  next = {
    ...next,
    cash: next.cash + balance,
    reputation: Math.max(0, next.reputation + repDelta),
    completed: next.completed + 1,
    totalTables: next.totalTables + order.tables + order.extraTables,
    goodReviews: next.goodReviews + (score >= 70 ? 1 : 0),
    totalIncidents: next.totalIncidents + run.incidentCount,
  };
  return appendLog(next, `${order.host}的${order.eventType}结算：${score} 分，尾款及收支 ${money(balance)}，口碑 ${repDelta >= 0 ? '+' : ''}${repDelta}。`);
}

export function buyUpgrade(state: GameState, item: 'stoves' | 'steamers' | 'tables' | 'bowls' | 'canopy' | 'fridge' | 'vehicle' | 'permit' | 'apprentice'): GameState {
  const u = state.upgrades;
  const options = {
    stoves: { cost: 4000, available: u.stoves === 1, apply: () => ({ stoves: 2 }) },
    steamers: { cost: 1200, available: u.steamers === 4, apply: () => ({ steamers: 8 }) },
    tables: { cost: 3000, available: u.tables < 30, apply: () => ({ tables: u.tables + 10 }) },
    bowls: { cost: 1440, available: u.bowls < 300, apply: () => ({ bowls: 300 }) },
    canopy: { cost: 3500, available: !u.canopy, apply: () => ({ canopy: true }) },
    fridge: { cost: 3000, available: !u.fridge, apply: () => ({ fridge: true }) },
    vehicle: { cost: u.vehicle === '三轮车' ? 18000 : 35000, available: u.vehicle !== '厢式货车', apply: () => ({ vehicle: u.vehicle === '三轮车' ? '面包车' as const : '厢式货车' as const }) },
    permit: { cost: 2000, available: !u.permit, apply: () => ({ permit: true }) },
    apprentice: { cost: 3000, available: !u.apprentice, apply: () => ({ apprentice: true }) },
  };
  const option = options[item];
  if (!option.available || state.cash < option.cost) return state;
  const next: GameState = { ...state, cash: state.cash - option.cost, upgrades: { ...u, ...option.apply() }, log: [`班底添置完成：${item}。`, ...state.log] };
  if (item === 'permit' && state.day <= 26) {
    const day = Math.min(28, state.day + 3);
    const countyOrder = createCountyOrder(day, state.seed + day);
    next.orders = [...next.orders, countyOrder];
    next.log = [`备案通过，${day} 日县城来了一张 15 桌单位订单。`, ...next.log];
  }
  return next;
}

export function normalizeGame(saved: GameState): GameState {
  const base = newGame();
  const orders = Array.isArray(saved.orders) && saved.orders.length
    ? saved.orders.map((order) => ({
        ...order,
        requirements: order.requirements ?? [],
        menu: order.menu ?? [],
        deposit: order.deposit ?? 0,
        buffer: order.buffer ?? 0.07,
        tempStaff: order.tempStaff ?? 0,
        prepDone: order.prepDone ?? false,
        purchaseCost: order.purchaseCost ?? 0,
        staffCost: order.staffCost ?? 0,
        rentalCost: order.rentalCost ?? 0,
        extraTables: order.extraTables ?? 0,
      }))
    : base.orders;
  const eventRun = saved.eventRun ? {
    ...saved.eventRun,
    boost: saved.eventRun.boost ?? 0,
    usedEvents: saved.eventRun.usedEvents ?? [],
    pendingEvent: saved.eventRun.pendingEvent ?? null,
    log: saved.eventRun.log ?? [],
  } : null;
  return {
    ...base,
    ...saved,
    upgrades: { ...base.upgrades, ...saved.upgrades },
    orders,
    eventRun,
    menuPresets: Array.isArray(saved.menuPresets) ? saved.menuPresets : [],
    log: saved.log ?? base.log,
  };
}

export function finalEnding(state: GameState) {
  if (state.reputation >= 350 && state.goodReviews >= 5) return '十里八乡名厨班';
  if (state.completed >= 8 && state.cash >= 30000) return '流水席大王';
  if (state.upgrades.apprentice && state.goodReviews >= 4) return '老味传承人';
  if (state.completed <= 1 || state.cash < 0) return '收灶散班';
  return '渐有口碑';
}
