import { useEffect, useState } from 'react';
import {
  ArrowRight, CalendarDays, Check, CheckCircle2, ChefHat,
  CircleDollarSign, ClipboardList, CookingPot, Flame, HelpCircle,
  Home, Minus, Package, Plus, RotateCcw, Save, Star, Sun, Users, Utensils,
  Warehouse, X, Award, Bike, BadgeCheck, CloudSun, Sparkles, Download, Upload,
} from 'lucide-react';
import { DISHES, EVENT_TYPES, STAGE_NAMES, STAGE_TIMES } from './data';
import {
  SAVE_KEY, SLOTS, WEEKDAYS, activeOrder, advanceDay, advanceEventStage, buySupplies,
  buyUpgrade, canSign, clamp, coreStaff, dishById, estimatedPurchase, eventAction,
  eventStaff, finalEnding, getOrder, isMarketDay, markReady, menuStats,
  money, negotiate, newGame, normalizeGame, prepareOrder, recommendStaff,
  removeMenuPreset, rentalQuote, reputationLevel, resolveEvent, saveMenuPreset,
  selectOrder, setBuffer, setQuote, setTempStaff, settleEvent, signOrder,
  staffDayRate, startEvent, toggleDish, travelFee, waitUntil, applyMenuPreset,
} from './game';
import type { EventChoice, GameState, Order, OrderStatus } from './types';

type View = 'office' | 'orders' | 'order' | 'team';
type UpgradeItem = Parameters<typeof buyUpgrade>[1];

const STATUS: Record<OrderStatus, string> = {
  lead: '待谈单', negotiated: '待定菜单', signed: '待采购', purchased: '待备场', ready: '备场就绪', completed: '已结算', lost: '已错过',
};
const ORDER_STEPS = ['谈单', '菜单', '采购', '备场', '正日', '结算'];

function loadGame(): GameState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return newGame();
    const parsed = JSON.parse(raw) as GameState;
    if (parsed.version === 1 && Array.isArray(parsed.orders) && parsed.upgrades) return normalizeGame(parsed);
  } catch {
    // A broken save should never block the kitchen.
  }
  return newGame();
}

function stepIndex(order: Order) {
  if (order.status === 'lead') return 0;
  if (order.status === 'negotiated') return 1;
  if (order.status === 'signed') return 2;
  if (order.status === 'purchased') return 3;
  if (order.status === 'ready') return 4;
  return 5;
}

function orderTypeClass(type: Order['eventType']) {
  if (type === '婚宴') return 'wedding';
  if (type === '白事豆腐饭') return 'memorial';
  if (type === '寿宴') return 'birthday';
  return 'banquet';
}

function App() {
  const [state, setState] = useState<GameState>(loadGame);
  const [view, setView] = useState<View>('office');
  const [filter, setFilter] = useState<'all' | 'open' | 'done'>('all');
  const [help, setHelp] = useState(false);
  const [newGameOpen, setNewGameOpen] = useState(false);
  const [savedAt, setSavedAt] = useState('已自动存档');
  const [dayWarning, setDayWarning] = useState<string[] | null>(null);
  const order = activeOrder(state);
  const level = reputationLevel(state.reputation);

  useEffect(() => {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    setSavedAt('刚刚保存');
    const timer = window.setTimeout(() => setSavedAt('已自动存档'), 1200);
    return () => window.clearTimeout(timer);
  }, [state]);

  const update = (fn: (previous: GameState) => GameState, spendsSlot = false) => {
    setState((previous) => {
      const next = fn(previous);
      if (next === previous || !spendsSlot) return next;
      return { ...next, slot: Math.min(2, next.slot + 1) };
    });
  };

  const exportSave = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `liushui-xi-day${state.day}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const importSave = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as GameState;
        if (parsed.version !== 1 || !Array.isArray(parsed.orders) || !parsed.upgrades) throw new Error('invalid save');
        setState(normalizeGame(parsed));
        setView('office');
        setHelp(false);
        window.alert('存档已导入。');
      } catch {
        window.alert('这个存档无法读取。');
      }
    };
    reader.readAsText(file);
  };

  const openOrder = (id: string) => {
    update((previous) => selectOrder(previous, id));
    setView('order');
  };

  const tutorialOrder = state.orders.find((item) => item.date === 5 && item.eventType === '寿宴');
  const nextOrder = state.completed === 0 && tutorialOrder && !['completed', 'lost'].includes(tutorialOrder.status)
    ? tutorialOrder
    : state.orders.find((item) => !['completed', 'lost'].includes(item.status) && item.date >= state.day);
  const running = state.eventRun && order?.id === state.eventRun.orderId && !['completed', 'lost'].includes(order.status);

  const requestAdvance = () => {
    const warnings: string[] = [];
    const eventOrder = state.eventRun ? getOrder(state, state.eventRun.orderId) : null;
    if (state.eventRun && !state.eventRun.finished && eventOrder && !['completed', 'lost'].includes(eventOrder.status)) {
      warnings.push(`${eventOrder.host}的${eventOrder.eventType}还在现场，过夜会错过收尾。`);
    }
    state.orders.filter((item) => item.date === state.day && ['signed', 'purchased', 'ready'].includes(item.status)).forEach((item) => {
      warnings.push(`${item.host}的${item.eventType}今天就是正日，当前状态：${STATUS[item.status]}。`);
    });
    if (state.day >= 30) warnings.push('今天是月底，继续会结清固定工资并结束这一季。');
    if (warnings.length) {
      setDayWarning(warnings);
      return;
    }
    update(advanceDay);
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => setView('office')} aria-label="回到经营总览">
          <span className="brand-seal"><CookingPot size={25} /></span>
          <span><strong>流水席</strong><small>陈记厨班</small></span>
        </button>
        <div className="top-stats">
          <div className="top-stat date-stat"><CalendarDays size={18} /><span><b>3 月 {state.day} 日</b><small>{WEEKDAYS[(state.day - 1) % 7]} · {SLOTS[state.slot]}</small></span></div>
          <div className="top-stat"><CircleDollarSign size={18} /><span><b>{money(state.cash)}</b><small>可用资金</small></span></div>
          <div className="top-stat"><Star size={18} /><span><b>{state.reputation} · {level.name}</b><small>口碑 {level.level} 级</small></span></div>
          <span className="save-state"><Save size={14} />{savedAt}</span>
          <button className="icon-button" onClick={() => setHelp(true)} title="玩法说明" aria-label="玩法说明"><HelpCircle size={19} /></button>
          <button className="icon-button" onClick={() => setNewGameOpen(true)} title="重新开局" aria-label="重新开局"><RotateCcw size={19} /></button>
        </div>
      </header>

      <div className="layout">
        <aside className="sidebar">
          <nav aria-label="主要功能">
            <NavButton icon={<Home />} active={view === 'office'} onClick={() => setView('office')}>经营总览</NavButton>
            <NavButton icon={<ClipboardList />} active={view === 'orders'} onClick={() => setView('orders')}>四里八乡<span className="nav-count">{state.orders.filter((item) => item.status === 'lead').length}</span></NavButton>
            <NavButton icon={<Utensils />} active={view === 'order'} onClick={() => setView('order')} disabled={!order}>{running ? '正日现场' : '当前订单'}</NavButton>
            <NavButton icon={<Users />} active={view === 'team'} onClick={() => setView('team')}>班底设备</NavButton>
          </nav>
          {order && (
            <button className="side-order" onClick={() => setView('order')}>
              <span className={`order-dot ${orderTypeClass(order.eventType)}`} />
              <span><small>正在办理</small><b>{order.host} · {order.eventType}</b><span>{order.tables + order.extraTables} 桌 · {STATUS[order.status]}</span></span>
              <ArrowRight size={15} />
            </button>
          )}
          <div className="side-bottom">
            <div className="season"><Sun size={17} /><span><b>春宴季</b><small>三月还有 {30 - state.day} 天</small></span></div>
            <button className="next-day" onClick={requestAdvance} disabled={state.gameOver}>
              <CalendarDays size={17} />{state.day >= 30 ? '月底结算' : '过一天'}<ArrowRight size={15} />
            </button>
          </div>
        </aside>

        <main className="main-content">
          {state.gameOver ? <Ending state={state} onRestart={() => setNewGameOpen(true)} /> :
            view === 'office' ? <Office state={state} order={order} nextOrder={nextOrder} onOpenOrder={openOrder} onOrders={() => setView('orders')} onAdvance={requestAdvance} /> :
            view === 'orders' ? <Orders state={state} filter={filter} setFilter={setFilter} onOpen={openOrder} /> :
            view === 'team' ? <Team state={state} onBuy={(item) => update((previous) => buyUpgrade(previous, item))} /> :
            running && order ? <EventKitchen state={state} order={order} update={update} /> :
            order ? <OrderWorkspace state={state} order={order} update={update} setView={setView} /> : <EmptyOrders onOrders={() => setView('orders')} />}
        </main>
      </div>

      {help && <HelpDialog onClose={() => setHelp(false)} onExport={exportSave} onImport={importSave} />}
      {newGameOpen && <NewGameDialog onCancel={() => setNewGameOpen(false)} onConfirm={() => { setState(newGame()); setView('office'); setNewGameOpen(false); }} />}
      {dayWarning && <DayWarningDialog warnings={dayWarning} monthEnd={state.day >= 30} onCancel={() => setDayWarning(null)} onConfirm={() => { setDayWarning(null); update(advanceDay); }} />}
      {state.eventRun?.pendingEvent && order && <EventDialog event={state.eventRun.pendingEvent} onChoose={(choice) => update((previous) => resolveEvent(previous, choice))} />}
    </div>
  );
}

function NavButton({ icon, active, onClick, disabled, children }: { icon: React.ReactNode; active: boolean; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return <button className={`nav-button ${active ? 'active' : ''}`} onClick={onClick} disabled={disabled}>{icon}<span>{children}</span></button>;
}

function Tutorial({ state, order, onOpen }: { state: GameState; order: Order | null; onOpen: () => void }) {
  let title = '到四里八乡听听信儿';
  let detail = '先挑一单，看看东家的日子、桌数和餐标。';
  if (order?.status === 'lead') { title = '先和周伯寿谈寿宴'; detail = '上门看场地，报一个合适的餐标。'; }
  if (order?.status === 'negotiated') { title = '把菜单配硬'; detail = '凑齐 8—12 道菜，留意成本率和忌口。'; }
  if (order?.status === 'signed') { title = '按桌数备料'; detail = '订金已经到账，可以赶集采购了。'; }
  if (order?.status === 'purchased' && !order.prepDone) { title = '起卤锅，约帮工'; detail = '提前备料能明显改善正日出菜。'; }
  if (order?.status === 'purchased' && order.prepDone) { title = '确认备场'; detail = '棚、桌凳、碗碟和帮工都要落实。'; }
  if (order?.status === 'ready' && state.day < order.date) { title = '等正日开席'; detail = '可以先去看看后面的订单。'; }
  if (order?.status === 'ready' && state.day === order.date) { title = '今天开席'; detail = '盯住七轮上菜，空档别超过 20 分钟。'; }
  if (state.eventRun && !state.eventRun.finished) { title = '正日现场正在出菜'; detail = '用现场决策点处理慢菜和突发。'; }
  if (state.eventRun?.finished) { title = '菜已上齐，该收尾了'; detail = '结账，看看钱赚在哪、分丢在哪。'; }
  if (order?.status === 'completed') { title = '首场寿宴已结算'; detail = '看看账本，再接一单。'; }
  if (state.completed > 0) return null;
  return (
    <section className="tutorial-card">
      <span className="tutorial-icon"><Sparkles size={20} /></span>
      <div><small>新手头七天 · 当前指引</small><h3>{title}</h3><p>{detail}</p></div>
      <button className="primary-button small" onClick={onOpen}>{order ? '继续办理' : '去看订单'}<ArrowRight size={15} /></button>
    </section>
  );
}

function Office({ state, order, nextOrder, onOpenOrder, onOrders, onAdvance }: { state: GameState; order: Order | null; nextOrder?: Order; onOpenOrder: (id: string) => void; onOrders: () => void; onAdvance: () => void }) {
  return (
    <div className="page office-page">
      <Tutorial state={state} order={order} onOpen={() => order ? onOpenOrder(order.id) : onOrders()} />
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">三月 · 春宴季</span>
          <h1>一口大灶，<br />把四里八乡的喜事办圆。</h1>
          <p>接单、备菜、借帮工。每一桌都关系着陈记厨班的名声。</p>
          <div className="hero-actions">
            {nextOrder ? <button className="primary-button" onClick={() => onOpenOrder(nextOrder.id)}>办理 {nextOrder.host}的{nextOrder.eventType}<ArrowRight size={17} /></button> : <button className="primary-button" onClick={onOrders}>看看新订单<ArrowRight size={17} /></button>}
            <button className="ghost-button" onClick={onAdvance}>{state.day >= 30 ? '月底结算' : '推进到明天'}</button>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="steam steam-one" /><div className="steam steam-two" /><div className="steam steam-three" />
          <div className="pot-lid" /><div className="pot-body"><Flame size={42} /></div>
          <span className="hero-stamp">红白喜事<br />一桌不落</span>
        </div>
      </section>

      <section className="metric-grid">
        <Metric icon={<ClipboardList />} label="本月接单" value={`${state.completed} 单`} note={`累计 ${state.totalTables} 桌`} />
        <Metric icon={<Star />} label="东家好评" value={`${state.goodReviews} 场`} note={state.completed ? `${Math.round(state.goodReviews / state.completed * 100)}% 好评率` : '第一单待开张'} />
        <Metric icon={<Package />} label="本月行情" value={`${Math.round(state.marketFactor * 100)}%`} note={isMarketDay(state.day) ? '今日集市，部分食材 −10%' : '每日价格小幅浮动'} />
        <Metric icon={<Users />} label="固定班底" value={`${coreStaff(state)} 人`} note="月底工资 ¥7,600" />
      </section>

      <div className="office-grid">
        <section className="panel calendar-panel">
          <PanelTitle title="三月档期" subtitle="红圈是好日子，点日期可办理订单" action={<span className="legend"><i className="legend-dot auspicious" />吉日 <i className="legend-dot today" />今天</span>} />
          <div className="week-header">{WEEKDAYS.map((day) => <span key={day}>{day}</span>)}</div>
          <div className="calendar-grid">
            {Array.from({ length: 30 }, (_, index) => {
              const day = index + 1;
              const dayOrders = state.orders.filter((item) => item.date === day);
              const auspicious = [3, 5, 6, 7, 10, 12, 17, 20, 24, 27, 29].includes(day);
              return (
                <button key={day} className={`calendar-day ${day === state.day ? 'today' : ''} ${auspicious ? 'auspicious' : ''} ${day < state.day ? 'past' : ''}`} onClick={() => dayOrders[0] && onOpenOrder(dayOrders[0].id)} disabled={!dayOrders.length}>
                  <span>{day}</span>
                  {dayOrders.slice(0, 2).map((item) => <i key={item.id} className={`calendar-order ${orderTypeClass(item.eventType)}`} title={`${item.host} ${item.eventType}`}>{item.eventType.slice(0, 2)}</i>)}
                </button>
              );
            })}
          </div>
        </section>
        <section className="panel agenda-panel">
          <PanelTitle title="最近的信儿" subtitle="好日子总会撞在一起" />
          <div className="agenda-list">
            {state.orders.filter((item) => item.date >= state.day && item.status !== 'lost').slice(0, 4).map((item) => (
              <button className="agenda-item" key={item.id} onClick={() => onOpenOrder(item.id)}>
                <span className="agenda-date"><b>{item.date}</b><small>3 月</small></span>
                <span className="agenda-info"><b>{item.host} · {item.eventType}</b><small>{item.village} · {item.tables} 桌 · {item.budgetMin}–{item.budgetMax}/桌</small></span>
                <span className={`status-tag status-${item.status}`}>{STATUS[item.status]}</span>
              </button>
            ))}
          </div>
          <button className="text-button" onClick={onOrders}>查看全部订单<ArrowRight size={15} /></button>
        </section>
      </div>

      <section className="panel log-panel">
        <PanelTitle title="厨班近况" subtitle="每一笔账、每一场席都有回音" />
        <div className="log-list">{state.log.slice(0, 5).map((entry, index) => <p key={`${entry}-${index}`}><i />{entry}</p>)}</div>
      </section>
    </div>
  );
}

function Metric({ icon, label, value, note }: { icon: React.ReactNode; label: string; value: string; note: string }) {
  return <div className="metric"><span className="metric-icon">{icon}</span><div><small>{label}</small><b>{value}</b><span>{note}</span></div></div>;
}

function PanelTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return <div className="panel-title"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action}</div>;
}

function Orders({ state, filter, setFilter, onOpen }: { state: GameState; filter: 'all' | 'open' | 'done'; setFilter: (filter: 'all' | 'open' | 'done') => void; onOpen: (id: string) => void }) {
  const orders = state.orders.filter((order) => filter === 'all' || (filter === 'open' ? !['completed', 'lost'].includes(order.status) : ['completed', 'lost'].includes(order.status)));
  return (
    <div className="page">
      <div className="page-heading"><div><span className="eyebrow">听信儿 · 挑日子</span><h1>四里八乡的订单</h1><p>好日子总撞在一起。棚、帮工和车都只有一套。</p></div><span className="heading-seal">三月<br /><b>{state.orders.filter((o) => o.status === 'lead').length}</b><br />张新信儿</span></div>
      <div className="filter-tabs">{([['all', '全部'], ['open', '可办理'], ['done', '已结束']] as const).map(([key, label]) => <button key={key} className={filter === key ? 'active' : ''} onClick={() => setFilter(key)}>{label}</button>)}</div>
      <div className="order-list">
        {orders.map((order) => {
          const conflict = state.orders.some((other) => other.id !== order.id && other.date === order.date && ['signed', 'purchased', 'ready'].includes(other.status));
          return (
            <article className={`order-card ${order.status === 'lost' ? 'lost' : ''}`} key={order.id}>
              <div className={`order-date ${orderTypeClass(order.eventType)}`}><small>3 月</small><b>{order.date}</b><span>{WEEKDAYS[(order.date - 1) % 7]}</span></div>
              <div className="order-main">
                <div className="order-title"><span className={`type-tag ${orderTypeClass(order.eventType)}`}>{order.eventType}</span><h2>{order.host}</h2><span className={`status-tag status-${order.status}`}>{STATUS[order.status]}</span>{conflict && <span className="conflict-tag">当日已撞单</span>}</div>
                <p>{order.village} · {order.venue} · {order.distance} km　{order.weather}　开席 11:30</p>
                <div className="requirement-tags">{order.requirements.map((tag) => <span key={tag}>{tag}</span>)}<span>必点：{order.mustHave}</span></div>
              </div>
              <div className="order-numbers"><span><b>{order.tables + order.extraTables}</b> 桌</span><i><small>餐标区间</small><b>{money(order.budgetMin)}–{money(order.budgetMax)}</b></i></div>
              <button className="order-open" onClick={() => onOpen(order.id)} disabled={order.status === 'lost'}>{order.status === 'completed' ? '看结算' : order.status === 'lost' ? '已错过' : '去办理'}<ArrowRight size={16} /></button>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function EmptyOrders({ onOrders }: { onOrders: () => void }) {
  return <div className="empty-state"><ClipboardList size={44} /><h2>还没选中订单</h2><p>到四里八乡挑一张信儿，先把东家的日子定下来。</p><button className="primary-button" onClick={onOrders}>去看订单</button></div>;
}

function OrderWorkspace({ state, order, update, setView }: { state: GameState; order: Order; update: (fn: (previous: GameState) => GameState, spendsSlot?: boolean) => void; setView: (view: View) => void }) {
  if (order.status === 'completed') return <Settlement state={state} order={order} setView={setView} />;
  if (order.status === 'lost') return <EmptyOrders onOrders={() => setView('orders')} />;
  const step = stepIndex(order);
  return (
    <div className="page order-page">
      <div className="order-heading">
        <div><button className="back-button" onClick={() => setView('orders')}>← 全部订单</button><h1>{order.host}的{order.eventType}</h1><p>3 月 {order.date} 日 · {order.village} · {order.tables + order.extraTables} 桌 · {order.venue}</p></div>
        <span className={`type-tag large ${orderTypeClass(order.eventType)}`}>{order.eventType}</span>
      </div>
      <div className="stepper">{ORDER_STEPS.map((label, index) => <div className={`step ${index === step ? 'active' : ''} ${index < step ? 'done' : ''}`} key={label}><i>{index < step ? <Check size={14} /> : index + 1}</i><span>{label}</span>{index < 5 && <em />}</div>)}</div>
      {step === 0 && <Negotiation state={state} order={order} update={update} />}
      {step === 1 && <MenuBuilder state={state} order={order} update={update} />}
      {step === 2 && <Procurement state={state} order={order} update={update} />}
      {step === 3 && <Preparation state={state} order={order} update={update} />}
      {step === 4 && <Ready state={state} order={order} update={update} />}
    </div>
  );
}

function Negotiation({ state, order, update }: { state: GameState; order: Order; update: (fn: (previous: GameState) => GameState, spendsSlot?: boolean) => void }) {
  const tooHigh = order.quote > order.budgetMax && state.reputation < 150;
  return (
    <div className="workspace-grid negotiation-grid">
      <section className="panel host-panel">
        <PanelTitle title="上门谈单" subtitle="看场地、聊餐标，也看看东家好不好说话" />
        <div className="host-card"><span className="host-avatar">{order.host.slice(0, 1)}</span><div><h3>{order.host}</h3><p>{EVENT_TYPES[order.eventType].note}</p></div></div>
        <dl className="detail-list">
          <div><dt>宴席日期</dt><dd>3 月 {order.date} 日 · {WEEKDAYS[(order.date - 1) % 7]}</dd></div>
          <div><dt>场地</dt><dd>{order.venue} · {order.weather}</dd></div>
          <div><dt>桌数</dt><dd>{order.tables} 桌</dd></div>
          <div><dt>距离</dt><dd>{order.distance} km {travelFee(order.distance) ? `· 上门费 ${money(travelFee(order.distance))}` : ''}</dd></div>
          <div><dt>特殊要求</dt><dd>{order.requirements.join('、')}</dd></div>
          <div><dt>必点菜</dt><dd>{order.mustHave}</dd></div>
        </dl>
        <div className="host-words">“{order.faceNeed === 3 ? '钱不是大问题，席面一定要体面。' : order.faceNeed === 1 ? '不用太铺张，干净、准时、让客人吃饱。' : '都是乡里乡亲，菜要硬，礼数也要到。'}”</div>
      </section>
      <section className="panel quote-panel">
        <PanelTitle title="定餐标" subtitle="低于区间可以谈，太高则需要口碑撑着" />
        <div className="budget-range"><span><small>东家低价</small><b>{money(order.budgetMin)}</b></span><i><em style={{ left: `${clamp((order.quote - order.budgetMin) / (order.budgetMax - order.budgetMin) * 100, 0, 100)}%` }} /></i><span><small>东家高价</small><b>{money(order.budgetMax)}</b></span></div>
        <div className="quote-value"><small>你的报价</small><b>{money(order.quote)}<span>/桌</span></b><strong>整席约 {money(order.quote * order.tables)}</strong></div>
        <input className="quote-slider" aria-label="每桌餐标报价" type="range" min={Math.round(order.budgetMin * 0.9)} max={Math.round(order.budgetMax * 1.1)} step={8} value={order.quote} onChange={(event) => update((previous) => setQuote(previous, order.id, Number(event.target.value)))} />
        <div className="range-labels"><span>可低 10%</span><span>可高 10%</span></div>
        <div className="quote-notes"><p><Check size={15} />签约先收 30% 订金，约 {money(order.quote * order.tables * 0.3)}</p><p><Check size={15} />报价合理、菜单够硬，东家可能加红包</p>{tooHigh && <p className="warning"><X size={15} />超过东家区间，需要口碑达到 3 级</p>}</div>
        <button className="primary-button wide" disabled={tooHigh} onClick={() => update((previous) => negotiate(previous, order.id), true)}>谈妥，去定菜单<ArrowRight size={17} /></button>
      </section>
    </div>
  );
}

function MenuBuilder({ state, order, update }: { state: GameState; order: Order; update: (fn: (previous: GameState) => GameState, spendsSlot?: boolean) => void }) {
  const [presetName, setPresetName] = useState('');
  const stats = menuStats(order);
  const categories = ['冷盘', '热炒', '大菜', '汤', '主食', '甜点'] as const;
  return (
    <div className="menu-builder">
      <section className="panel menu-summary">
        <PanelTitle title="本席菜单" subtitle={`${stats.count}/12 道 · 点击菜品可撤下`} />
        <div className="menu-stats">
          <div className={stats.costRate > 0.55 ? 'bad' : stats.costRate > 0.52 ? 'warn' : 'good'}><small>成本率</small><b>{Math.round(stats.costRate * 100)}%</b><span>红线 55%</span></div>
          <div><small>单桌食材</small><b>{money(stats.cost)}</b><span>餐标 {money(order.quote)}</span></div>
          <div><small>大菜面子</small><b>{stats.face.toFixed(1)}</b><span>{'★'.repeat(Math.round(stats.face))}</span></div>
        </div>
        <div className="selected-dishes">{order.menu.map((id) => <button key={id} onClick={() => update((previous) => toggleDish(previous, order.id, id))} title="撤下这道菜"><span>{dishById(id).name}</span><small>{money(dishById(id).cost)}</small><X size={13} /></button>)}</div>
        <div className="preset-save"><label htmlFor="preset-name">存成常用套餐</label><div><input id="preset-name" value={presetName} maxLength={18} placeholder="如：婚宴 ¥688" onChange={(event) => setPresetName(event.target.value)} /><button disabled={!presetName.trim() || !order.menu.length} onClick={() => { update((previous) => saveMenuPreset(previous, presetName, order.menu)); setPresetName(''); }}>保存</button></div></div>
        {state.menuPresets.length > 0 && <div className="preset-list">{state.menuPresets.map((preset) => <div className="preset-item" key={preset.id}><button className="preset-apply" onClick={() => update((previous) => applyMenuPreset(previous, order.id, preset.id))}><span>{preset.name}</span><small>{preset.dishIds.length} 道菜 · 点击套用</small></button><button className="preset-delete" aria-label={`删除${preset.name}`} onClick={() => update((previous) => removeMenuPreset(previous, preset.id))}><X size={13} /></button></div>)}</div>}
        <div className="validation">
          {stats.missing.map((item) => <p className="warning" key={item}><X size={14} />{item}</p>)}
          {stats.allergenHits.map((item) => <p className="warning" key={item}><X size={14} />{item} 与东家忌口冲突</p>)}
          {!stats.missing.length && !stats.allergenHits.length && <p className="success"><Check size={14} />搭配和忌口校验通过</p>}
          {stats.costRate > 0.55 && <p className="warning"><X size={14} />成本率超过 55%，这单可能亏损</p>}
        </div>
        <div className="menu-score"><span>菜单评分</span><b>{stats.score}</b><i><em style={{ width: `${stats.score}%` }} /></i></div>
        <button className="primary-button wide" disabled={!canSign(order)} onClick={() => update((previous) => signOrder(previous, order.id))}>签约并收 30% 订金<ArrowRight size={17} /></button>
      </section>
      <section className="panel dish-library">
        <PanelTitle title="菜谱卡" subtitle="16 道首版菜品 · 成本、火候和忌口都算数" />
        {categories.map((category) => <div className="dish-category" key={category}><h3>{category}</h3><div className="dish-grid">
          {DISHES.filter((dish) => dish.categories.includes(category)).map((dish) => {
            const selected = order.menu.includes(dish.id);
            const conflict = dish.allergens.some((tag) => order.requirements.includes(tag));
            return <button key={`${category}-${dish.id}`} className={`dish-card ${selected ? 'selected' : ''} ${conflict ? 'conflict' : ''}`} onClick={() => update((previous) => toggleDish(previous, order.id, dish.id))}>
              <span className="dish-check">{selected && <Check size={13} />}</span>
              <span className="dish-name">{dish.name}{dish.suited?.includes(order.eventType) && <em>荐</em>}</span>
              <small>{dish.description}</small>
              <span className="dish-meta"><b>{money(dish.cost)}</b><i>{dish.speed}</i><i>面子 {dish.face}</i></span>
              {conflict && <span className="dish-conflict">忌口冲突</span>}
            </button>;
          })}
        </div></div>)}
      </section>
    </div>
  );
}

function Procurement({ state, order, update }: { state: GameState; order: Order; update: (fn: (previous: GameState) => GameState, spendsSlot?: boolean) => void }) {
  const cost = estimatedPurchase(state, order);
  const stats = menuStats(order);
  return (
    <div className="workspace-grid purchase-grid">
      <section className="panel">
        <PanelTitle title="赶集采购" subtitle="耐储食材早买，鲜货正日清早补" />
        <div className="purchase-list">
          <div><Package /><span><b>按菜单备齐食材</b><small>{stats.count} 道菜 × {order.tables} 桌</small></span><b>{money(stats.cost * order.tables)}</b></div>
          <div><Warehouse /><span><b>损耗缓冲</b><small>买多了是损耗，买少了现场缺菜</small></span><b>{Math.round(order.buffer * 100)}%</b></div>
          <div><CloudSun /><span><b>今日行情</b><small>{isMarketDay(state.day) ? '周四集市，部分品类降价' : order.weather === '暴雨' || order.weather === '高温' ? '天气影响，鲜货略涨' : '行情平稳'}</small></span><b>{Math.round(state.marketFactor * 100)}%</b></div>
        </div>
        <h3>损耗缓冲怎么留？</h3>
        <div className="buffer-options">{[{ value: 0.05, name: '精打细算', note: '5% · 可能缺菜' }, { value: 0.07, name: '稳当备货', note: '7% · 推荐' }, { value: 0.1, name: '留有余量', note: '10% · 损耗偏高' }].map((option) => <button key={option.value} className={order.buffer === option.value ? 'active' : ''} onClick={() => update((previous) => setBuffer(previous, order.id, option.value))}><b>{option.name}</b><span>{option.note}</span></button>)}</div>
      </section>
      <section className="panel checkout-panel">
        <PanelTitle title="采购清单" />
        <dl className="bill-list"><div><dt>订金已到账</dt><dd className="income">+{money(order.deposit)}</dd></div><div><dt>本次采购</dt><dd>−{money(cost)}</dd></div><div><dt>当前现金</dt><dd>{money(state.cash)}</dd></div></dl>
        <div className="checkout-total"><span>采购后现金</span><b>{money(state.cash - cost)}</b></div>
        {state.cash < cost && <p className="warning">现金不足，先结算其他订单或缩小菜单。</p>}
        <button className="primary-button wide" disabled={state.cash < cost} onClick={() => update((previous) => buySupplies(previous, order.id), true)}>付钱，安排备料<ArrowRight size={17} /></button>
        <p className="fine-print">食材成本会在结算时计入本场利润。固定班底工资月底统一结算。</p>
      </section>
    </div>
  );
}

function Preparation({ state, order, update }: { state: GameState; order: Order; update: (fn: (previous: GameState) => GameState, spendsSlot?: boolean) => void }) {
  const recommended = recommendStaff(order.tables);
  const totalStaff = eventStaff(state, order);
  const staffCost = order.tempStaff * staffDayRate(order.date);
  const rental = rentalQuote(state, order);
  const checks = [
    { ok: order.prepDone, label: '提前备料', detail: '卤味、干货、半成品' },
    { ok: totalStaff >= recommended, label: '人手到场', detail: `${totalStaff} 人 · 建议 ${recommended} 人` },
    { ok: rental.tableCount === 0, label: rental.tableCount ? '需租桌凳' : '桌凳够用', detail: rental.tableCount ? `缺 ${rental.tableCount} 套 · 租金 ${money(rental.tableCost)}` : `${state.upgrades.tables} 套桌凳，足够 ${order.tables} 桌` },
    { ok: rental.bowlCount === 0, label: rental.bowlCount ? '需租碗碟' : '碗碟周转', detail: rental.bowlCount ? `缺 ${rental.bowlCount} 件 · 租金 ${money(rental.bowlCost)}` : `${state.upgrades.bowls} 件，按每桌 12 件估算` },
    { ok: !rental.needsRainTent, label: '天气预案', detail: order.weather === '晴' ? '晴天，正常搭棚' : rental.needsRainTent ? `${order.weather} · 需租防雨棚 ${money(rental.tentCost)}` : `${order.weather} · 自有棚可挡雨` },
  ];
  return (
    <div className="workspace-grid prep-grid">
      <section className="panel">
        <PanelTitle title="约帮工、借家当" subtitle="周末帮工日薪上浮 20%，人手直接影响出菜空档" />
        <div className="staff-picker"><span className="staff-icon"><Users /></span><div><b>临时帮工</b><small>{money(staffDayRate(order.date))}/人 · 固定班底 {coreStaff(state)} 人已就位</small></div><div className="stepper-control"><button aria-label="减少帮工" onClick={() => update((previous) => setTempStaff(previous, order.id, order.tempStaff - 1))}><Minus size={16} /></button><b>{order.tempStaff}</b><button aria-label="增加帮工" onClick={() => update((previous) => setTempStaff(previous, order.id, order.tempStaff + 1))}><Plus size={16} /></button></div></div>
        <div className={`staff-advice ${totalStaff >= recommended ? 'good' : ''}`}><b>{totalStaff >= recommended ? '人手充足' : '人手偏紧'}</b><span>当前 {totalStaff} 人，建议 {recommended} 人。正日工资 {money(staffCost)}。</span></div>
        <button className={`prep-action ${order.prepDone ? 'done' : ''}`} disabled={order.prepDone} onClick={() => update((previous) => prepareOrder(previous, order.id), true)}>{order.prepDone ? <CheckCircle2 /> : <Flame />}<span><b>{order.prepDone ? '半成品已经备好' : '提前卤煮、发干货'}</b><small>{order.prepDone ? '正日备菜完成度更高' : '消耗一个时段，降低正日压力'}</small></span></button>
      </section>
      <section className="panel readiness-panel">
        <PanelTitle title="备场检查" subtitle="问题现在发现，比开席后发现便宜" />
        <div className="check-list">{checks.map((check) => <div key={check.label} className={check.ok ? 'ok' : 'todo'}>{check.ok ? <CheckCircle2 size={19} /> : <span className="empty-check" />}<span><b>{check.label}</b><small>{check.detail}</small></span></div>)}</div>
        <button className="primary-button wide" disabled={!order.prepDone} onClick={() => update((previous) => markReady(previous, order.id))}>完成备场，等正日<ArrowRight size={17} /></button>
        {!order.prepDone && <p className="fine-print">至少完成提前备料，才能确认备场。</p>}
      </section>
    </div>
  );
}

function Ready({ state, order, update }: { state: GameState; order: Order; update: (fn: (previous: GameState) => GameState, spendsSlot?: boolean) => void }) {
  const staffCost = order.tempStaff * staffDayRate(order.date);
  const rental = rentalQuote(state, order);
  const totalStartCost = staffCost + rental.total;
  const runningOrder = state.eventRun ? getOrder(state, state.eventRun.orderId) : null;
  const eventBusy = !!state.eventRun && !!runningOrder && !['completed', 'lost'].includes(runningOrder.status);
  return (
    <section className="panel ready-panel">
      <span className="ready-icon"><CheckCircle2 size={40} /></span>
      <span className="eyebrow">一切就绪</span><h2>就等 3 月 {order.date} 日这一席</h2>
      <p>{order.host} · {order.eventType} · {order.tables} 桌</p>
      <div className="ready-summary"><div><small>菜单</small><b>{order.menu.length} 道</b></div><div><small>人手</small><b>{eventStaff(state, order)} 人</b></div><div><small>现场成本</small><b>{money(order.purchaseCost + totalStartCost)}</b></div><div><small>天气</small><b>{order.weather}</b></div></div>
      {state.day < order.date ? <button className="primary-button" onClick={() => update((previous) => waitUntil(previous, order.date))}>等到正日<ArrowRight size={17} /></button> :
      state.day === order.date ? <button className="primary-button" disabled={state.cash < totalStartCost || eventBusy} onClick={() => update((previous) => startEvent(previous, order.id))}>搭棚生火，开席<Flame size={17} /></button> : <p>这场已经错过。</p>}
      {eventBusy && <p className="warning">另一场酒席还没收尾，先回去结账。</p>}
      <small className="fine-print">开席时支付临时帮工 {money(staffCost)}{rental.total ? `、设备租赁 ${money(rental.total)}` : ''}。七轮上菜后才能收尾结账。</small>
    </section>
  );
}

function EventKitchen({ state, order, update }: { state: GameState; order: Order; update: (fn: (previous: GameState) => GameState, spendsSlot?: boolean) => void }) {
  const run = state.eventRun!;
  const tables = order.tables + order.extraTables;
  return (
    <div className="event-page">
      <div className="event-heading"><div><span className="live-dot">正日现场 · LIVE</span><h1>{order.host}的{order.eventType}</h1><p>{order.village} · {tables} 桌 · {order.weather}</p></div><div className="event-money"><small>本场已投入</small><b>{money(order.purchaseCost + order.staffCost + order.rentalCost)}</b></div></div>
      <div className="stage-track">{STAGE_NAMES.map((name, index) => <div key={name} className={index < run.stage ? 'done' : index === run.stage && !run.finished ? 'active' : ''}><i>{index < run.stage ? <Check size={13} /> : index + 1}</i><span><b>{name}</b><small>{STAGE_TIMES[index]}</small></span></div>)}</div>
      <div className="event-metrics">
        <div><small>出菜品质</small><b>{run.quality}</b><i><em style={{ width: `${run.quality}%` }} /></i></div>
        <div className={run.cold >= 40 ? 'danger' : ''}><small>冷场值</small><b>{Math.round(run.cold)}</b><i><em style={{ width: `${run.cold}%` }} /></i></div>
        <div><small>现场决策点</small><b>{'◆'.repeat(run.decisionPoints)}{'◇'.repeat(Math.max(0, 4 - run.decisionPoints))}</b><span>处理突发用</span></div>
        <div><small>上菜进度</small><b>{run.served}/7</b><span>{run.finished ? '已全部上齐' : STAGE_NAMES[run.stage]}</span></div>
      </div>
      <div className="event-layout">
        <section className="venue-panel">
          <div className="venue-title"><span>前厅 · {order.venue}</span><small>{run.cold >= 20 ? '有客人开始张望' : '宾客落座，茶水已上'}</small></div>
          <div className="tables-grid">{Array.from({ length: Math.min(tables, 24) }, (_, index) => <div className={`round-table ${index < run.served * Math.ceil(tables / 7) ? 'served' : ''}`} key={index}><span>{index + 1}</span><i /><b>{index + 1}</b></div>)}</div>
          <div className="kitchen-zone">
            <div className="kitchen-label"><Flame size={15} />后厨 · {eventStaff(state, order)} 人</div>
            <div className="equipment"><span className={run.stage === 0 ? 'working' : ''}><Flame />大灶 ×{state.upgrades.stoves}</span><span><Package />蒸笼 {state.upgrades.steamers} 层</span><span><Users />传菜 {Math.max(1, Math.floor(eventStaff(state, order) / 3))} 人</span></div>
          </div>
        </section>
        <aside className="event-controls">
          <PanelTitle title={run.finished ? '七轮菜已上齐' : `现在：${STAGE_NAMES[run.stage]}`} subtitle={run.finished ? '收桌、洗消、剩菜打包' : STAGE_TIMES[run.stage]} />
          {!run.finished ? <>
            <div className="event-actions">
              <button disabled={run.actionUsed || run.decisionPoints <= 0 || !!run.pendingEvent} onClick={() => update((previous) => eventAction(previous, 'focus'))}><Flame /><span><b>亲自盯灶</b><small>1 决策点 · 下一轮提速</small></span></button>
              <button disabled={run.actionUsed || run.decisionPoints <= 0 || !!run.pendingEvent} onClick={() => update((previous) => eventAction(previous, 'runner'))}><Users /><span><b>加传菜</b><small>1 决策点 · 降低冷场</small></span></button>
              <button disabled={run.actionUsed || state.cash < 80 || !!run.pendingEvent} onClick={() => update((previous) => eventAction(previous, 'fruit'))}><Sparkles /><span><b>送果盘</b><small>¥80 · 冷场值 −10</small></span></button>
            </div>
            <button className="primary-button wide serve-button" disabled={!!run.pendingEvent} onClick={() => update(advanceEventStage)}>{run.stage === 6 ? '上甜点，准备收尾' : `推进：${STAGE_NAMES[run.stage]}`}<ArrowRight size={17} /></button>
            <p className="fine-print">每轮按人手、灶具、蒸笼、备菜和菜品速度计算空档。帮工不足会真的拖慢后面的菜。</p>
          </> : <button className="primary-button wide serve-button" onClick={() => update(settleEvent)}>收尾结账<ArrowRight size={17} /></button>}
          <div className="event-log"><h3>现场记录</h3>{run.log.slice(0, 7).map((entry, index) => <p key={`${entry}-${index}`}>{entry}</p>)}</div>
        </aside>
      </div>
    </div>
  );
}

function Settlement({ state, order, setView }: { state: GameState; order: Order; setView: (view: View) => void }) {
  const score = order.score ?? 0;
  const profit = (order.payout ?? 0) + order.deposit - order.purchaseCost - order.staffCost - order.rentalCost;
  return (
    <div className="page settlement-page">
      <section className="settlement-hero">
        <span className="eyebrow">一场席，一本账</span><h1>{order.host}的{order.eventType}办完了</h1>
        <div className="score-seal"><b>{score}</b><span>{score >= 85 ? '非常体面' : score >= 70 ? '稳当' : score >= 60 ? '有惊无险' : '口碑受损'}</span></div>
        <p className="host-review">“{order.review}”</p>
        <div className="rep-change"><Star />口碑 {order.repDelta! >= 0 ? '+' : ''}{order.repDelta} <b>当前 {state.reputation}</b></div>
      </section>
      <div className="settlement-grid">
        <section className="panel"><PanelTitle title="东家这边的账" subtitle="签约时已收 30% 订金" />
          <dl className="bill-list"><div><dt>整席收入（含加桌）</dt><dd>{money(order.quote * (order.tables + order.extraTables))}</dd></div><div><dt>已收订金</dt><dd>−{money(order.deposit)}</dd></div><div><dt>上门费、红包与扣款</dt><dd>{money((order.payout ?? 0) - order.quote * (order.tables + order.extraTables) + order.deposit - travelFee(order.distance))}</dd></div><div><dt>本次到账（含尾款等）</dt><dd className="income">+{money(order.payout ?? 0)}</dd></div></dl>
          <div className="profit-line"><span>本场毛净（未扣月固定工资）</span><b className={profit >= 0 ? 'income' : 'expense'}>{money(profit)}</b></div>
          <p className="fine-print">已扣食材 {money(order.purchaseCost)}、临时帮工 {money(order.staffCost)}{order.rentalCost ? `、设备租赁 ${money(order.rentalCost)}` : ''}。固定班底工资月底统一扣 {money(7600)}。</p>
        </section>
        <section className="panel"><PanelTitle title="分丢在哪里" subtitle="下一场就靠这些细节" />
          <div className="result-list"><div className={score >= 70 ? 'good' : 'bad'}><Flame /><span><b>现场出菜</b><small>{score >= 70 ? '节奏和品质都在线' : '冷场或品质影响了评价'}</small></span></div><div className={menuStats(order).score >= 70 ? 'good' : 'bad'}><Utensils /><span><b>菜单搭配</b><small>菜单评分 {menuStats(order).score} · 成本率 {Math.round(menuStats(order).costRate * 100)}%</small></span></div><div className="good"><Users /><span><b>服务与收尾</b><small>{order.extraTables ? `临时加了 ${order.extraTables} 桌` : '按原定桌数完成'} · 场地已清洁</small></span></div></div>
          <button className="primary-button wide" onClick={() => setView('office')}>回到经营总览<ArrowRight size={17} /></button>
          <button className="ghost-button wide" onClick={() => setView('orders')}>看看下一张信儿</button>
        </section>
      </div>
    </div>
  );
}

function Team({ state, onBuy }: { state: GameState; onBuy: (item: UpgradeItem) => void }) {
  const u = state.upgrades;
  const items: { id: UpgradeItem; name: string; detail: string; cost: number; done: boolean; icon: React.ReactNode }[] = [
    { id: 'stoves', name: '添第二口大灶', detail: '大灶 1 → 2 口 · 提高热炒与蒸菜产能', cost: 4000, done: u.stoves === 2, icon: <Flame /> },
    { id: 'steamers', name: '蒸笼加到 8 层', detail: '4 → 8 层 · 大菜出菜更稳', cost: 1200, done: u.steamers === 8, icon: <Package /> },
    { id: 'tables', name: '桌凳加到 30 套', detail: `${u.tables} → ${u.tables + 10} 套 · 每套省 ¥15 租金`, cost: 3000, done: u.tables === 30, icon: <Warehouse /> },
    { id: 'bowls', name: '碗碟加到 300 件', detail: '120 → 300 件 · 每件省 ¥1 租金', cost: 1440, done: u.bowls === 300, icon: <Utensils /> },
    { id: 'canopy', name: '加固防雨棚', detail: '雨天免租棚，恶劣天气不扣品质', cost: 3500, done: u.canopy, icon: <Home /> },
    { id: 'fridge', name: '添置冷藏箱', detail: '高温采购不涨价，现场品质 +2', cost: 3000, done: u.fridge, icon: <Package /> },
    { id: 'vehicle', name: u.vehicle === '三轮车' ? '换面包车' : '换厢式货车', detail: `当前：${u.vehicle} · 转场品质 +${u.vehicle === '三轮车' ? 1 : 2}`, cost: u.vehicle === '三轮车' ? 18000 : 35000, done: u.vehicle === '厢式货车', icon: <Bike /> },
    { id: 'permit', name: '流动餐饮服务备案', detail: '解锁县城单位订单，检查事件不再出现', cost: 2000, done: u.permit, icon: <BadgeCheck /> },
    { id: 'apprentice', name: '收徒小满', detail: '固定人手 +1，现场决策点 +1', cost: 3000, done: u.apprentice, icon: <Award /> },
  ];
  return <div className="page"><div className="page-heading"><div><span className="eyebrow">厨班 · 家当</span><h1>人手和设备，就是接单的底气</h1><p>旺季帮工难请，大灶和蒸笼也不等人。</p></div></div>
    <section className="crew-strip">{[{ name: '陈师傅', role: '掌勺 · 玩家', note: '现场决策 3 次起' }, { name: '墩子', role: '切配', note: '备菜完成度高' }, { name: '配菜', role: '配菜', note: '可增加决策点' }, { name: '杂工', role: '洗消传菜', note: '收尾麻利' }].map((person, index) => <div className="person-card" key={person.name}><span>{index === 0 ? <ChefHat /> : <Users />}</span><div><b>{person.name}</b><small>{person.role}</small><p>{person.note}</p></div></div>)}</section>
    <h2 className="section-heading">添置设备与资质</h2><div className="upgrade-grid">{items.map((item) => <article className={`upgrade-card ${item.done ? 'done' : ''}`} key={item.id}><span className="upgrade-icon">{item.icon}</span><div><h3>{item.name}</h3><p>{item.detail}</p></div><b>{item.done ? '已有' : money(item.cost)}</b><button disabled={item.done || state.cash < item.cost} onClick={() => onBuy(item.id)}>{item.done ? <Check size={16} /> : '添置'}</button></article>)}</div>
  </div>;
}

function EventDialog({ event, onChoose }: { event: NonNullable<GameState['eventRun']>['pendingEvent']; onChoose: (choice: EventChoice) => void }) {
  if (!event) return null;
  return <div className="modal-backdrop"><section className="event-dialog" role="dialog" aria-modal="true" aria-labelledby="event-title"><span className="event-alert">现场突发</span><h2 id="event-title">{event.title}</h2><p>{event.description}</p><div className="event-choices">{event.choices.map((choice) => <button key={choice.label} onClick={() => onChoose(choice)}><span><b>{choice.label}</b><small>{choice.detail}</small></span><ArrowRight size={17} /></button>)}</div><small className="fine-print">处理突发会计入现场记录，并影响结算。</small></section></div>;
}

function HelpDialog({ onClose, onExport, onImport }: { onClose: () => void; onExport: () => void; onImport: (file?: File) => void }) {
  return <div className="modal-backdrop" onClick={onClose}><section className="help-dialog" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={onClose} aria-label="关闭"><X /></button><span className="eyebrow">怎么玩</span><h2>把一单流水席办圆满</h2><div className="help-steps"><div><b>1</b><span><strong>听信儿、谈单</strong><small>看好日期、桌数、餐标、场地和忌口，签约先收 30% 订金。</small></span></div><div><b>2</b><span><strong>配菜单、备料</strong><small>8—12 道菜，冷盘、大菜、汤、主食和素菜都要齐。成本率红线 55%。</small></span></div><div><b>3</b><span><strong>约帮工、起卤锅</strong><small>提前备料和足够帮工，能缩短正日每一轮的空档。</small></span></div><div><b>4</b><span><strong>正日盯七轮上菜</strong><small>推进阶段，用决策点处理慢菜和突发。冷场值越高，东家评分越低。</small></span></div><div><b>5</b><span><strong>收尾结算</strong><small>固定工资月底扣。30 天后按口碑、单量和利润评定结局。</small></span></div></div><p className="disclaimer">游戏中的食安与卫生内容仅是经营机制，不构成现实餐饮操作建议。白事场景请保持尊重。</p><div className="save-tools"><button className="ghost-button" onClick={onExport}><Download size={16} />导出存档</button><label className="ghost-button file-button"><Upload size={16} />导入存档<input type="file" accept="application/json,.json" onChange={(event) => { onImport(event.target.files?.[0]); event.target.value = ''; }} /></label></div><button className="primary-button wide" onClick={onClose}>知道了，开火</button></section></div>;
}

function DayWarningDialog({ warnings, monthEnd, onCancel, onConfirm }: { warnings: string[]; monthEnd: boolean; onCancel: () => void; onConfirm: () => void }) {
  return <div className="modal-backdrop"><section className="confirm-dialog day-warning" role="alertdialog" aria-modal="true"><h2>{monthEnd ? '要结束这一季吗？' : '今天还有席没办完'}</h2><div className="warning-list">{warnings.map((warning) => <p key={warning}>{warning}</p>)}</div><p>{monthEnd ? '结束后会按口碑、单量和利润评定结局。' : '现在过夜会按错过处理，已收订金可能要退。'}</p><div><button className="ghost-button" onClick={onCancel}>再忙一会儿</button><button className="danger-button" onClick={onConfirm}>{monthEnd ? '结账收工' : '仍要过夜'}</button></div></section></div>;
}

function NewGameDialog({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) {
  return <div className="modal-backdrop"><section className="confirm-dialog" role="alertdialog" aria-modal="true"><h2>重新开一局？</h2><p>当前自动存档会被覆盖，资金、口碑和订单都回到三月一日。</p><div><button className="ghost-button" onClick={onCancel}>再想想</button><button className="danger-button" onClick={onConfirm}>重新开局</button></div></section></div>;
}

function Ending({ state, onRestart }: { state: GameState; onRestart: () => void }) {
  return <div className="ending-page"><span className="ending-seal">年终</span><span className="eyebrow">陈记厨班 · 三月经营评</span><h1>{finalEnding(state)}</h1><p>一口灶、一套碗碟，忙完这一季，十里八乡都记得这口味道。</p><div className="ending-stats"><div><b>{state.completed}</b><span>完成订单</span></div><div><b>{state.totalTables}</b><span>累计桌数</span></div><div><b>{state.reputation}</b><span>最终口碑</span></div><div><b>{money(state.cash)}</b><span>剩余资金</span></div></div><p className="fine-print">固定班底工资 {money(7600)} 已结。事故 {state.totalIncidents} 起，东家好评 {state.goodReviews} 场。</p><button className="primary-button" onClick={onRestart}><RotateCcw size={17} />再干一季</button></div>;
}

export default App;
