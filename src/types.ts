export type EventType = '婚宴' | '寿宴' | '满月/百日' | '升学宴' | '乔迁/开业' | '白事豆腐饭';
export type DishCategory = '冷盘' | '热炒' | '大菜' | '汤' | '主食' | '甜点';
export type OrderStatus = 'lead' | 'negotiated' | 'signed' | 'purchased' | 'ready' | 'completed' | 'lost';
export type Weather = '晴' | '小雨' | '暴雨' | '高温' | '大风';
export type Venue = '院子' | '祠堂' | '晒场' | '路边' | '县城酒店';
export type Vehicle = '三轮车' | '面包车' | '厢式货车';

export interface Dish {
  id: string;
  name: string;
  categories: DishCategory[];
  cost: number;
  difficulty: number;
  speed: '快' | '中' | '慢';
  face: number;
  description: string;
  allergens: string[];
  prep: '耐储' | '冷鲜' | '鲜货';
  suited?: EventType[];
}

export interface Order {
  id: string;
  host: string;
  village: string;
  distance: number;
  date: number;
  eventType: EventType;
  tables: number;
  budgetMin: number;
  budgetMax: number;
  quote: number;
  venue: Venue;
  weather: Weather;
  faceNeed: 1 | 2 | 3;
  requirements: string[];
  mustHave: string;
  status: OrderStatus;
  menu: string[];
  deposit: number;
  buffer: number;
  tempStaff: number;
  prepDone: boolean;
  purchaseCost: number;
  staffCost: number;
  rentalCost: number;
  extraTables: number;
  score?: number;
  review?: string;
  payout?: number;
  repDelta?: number;
}

export interface Upgrades {
  stoves: number;
  steamers: number;
  tables: number;
  bowls: number;
  canopy: boolean;
  fridge: boolean;
  vehicle: Vehicle;
  permit: boolean;
  apprentice: boolean;
}

export interface EventRun {
  orderId: string;
  stage: number;
  quality: number;
  cold: number;
  decisionPoints: number;
  actionUsed: boolean;
  boost: number;
  served: number;
  incidentCount: number;
  usedEvents: string[];
  pendingEvent: GameEvent | null;
  log: string[];
  finished: boolean;
}

export interface GameEvent {
  id: string;
  title: string;
  description: string;
  choices: EventChoice[];
}

export interface EventChoice {
  label: string;
  detail: string;
  effect: 'bigTent' | 'moveHall' | 'absorbCost' | 'changeMenu' | 'extraHands' | 'familyHelp' | 'addTables' | 'rushDish' | 'calmGuests' | 'apologize' | 'deny' | 'acceptDeal' | 'declineDeal' | 'getPermit' | 'payFine' | 'greenEvent' | 'paperwork' | 'pose' | 'focus' | 'research' | 'askMaster';
}

export interface MenuPreset {
  id: string;
  name: string;
  dishIds: string[];
}

export interface GameState {
  version: 1;
  seed: number;
  day: number;
  slot: number;
  cash: number;
  reputation: number;
  marketFactor: number;
  orders: Order[];
  activeOrderId: string | null;
  menuPresets: MenuPreset[];
  upgrades: Upgrades;
  eventRun: EventRun | null;
  completed: number;
  totalTables: number;
  goodReviews: number;
  totalIncidents: number;
  wagePaid: boolean;
  gameOver: boolean;
  log: string[];
}

export interface MenuStats {
  count: number;
  cost: number;
  costRate: number;
  face: number;
  missing: string[];
  allergenHits: string[];
  score: number;
}
