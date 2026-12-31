import type { Dish, EventType, GameEvent } from './types';

export const DISHES: Dish[] = [
  { id: 'luwei', name: '卤味拼盘', categories: ['冷盘'], cost: 32, difficulty: 2, speed: '快', face: 3, description: '提前一天卤好，稳当。', allergens: [], prep: '冷鲜' },
  { id: 'muer', name: '凉拌木耳', categories: ['冷盘'], cost: 10, difficulty: 1, speed: '快', face: 2, description: '便宜清爽，解腻。', allergens: [], prep: '耐储' },
  { id: 'baiqieji', name: '白切鸡', categories: ['冷盘', '大菜'], cost: 45, difficulty: 3, speed: '中', face: 4, description: '本地席面必备，讲究火候。', allergens: [], prep: '冷鲜' },
  { id: 'baizhuoxia', name: '白灼虾', categories: ['热炒', '大菜'], cost: 68, difficulty: 2, speed: '快', face: 5, description: '撑场面的硬菜。', allergens: ['海鲜'], prep: '鲜货' },
  { id: 'luyu', name: '清蒸鲈鱼', categories: ['大菜'], cost: 52, difficulty: 3, speed: '中', face: 4, description: '图个年年有余。', allergens: ['海鲜'], prep: '鲜货' },
  { id: 'meicai', name: '梅菜扣肉', categories: ['大菜'], cost: 40, difficulty: 3, speed: '慢', face: 4, description: '费工但分量足，老人爱吃。', allergens: ['猪肉'], prep: '冷鲜' },
  { id: 'zhushou', name: '红烧猪手', categories: ['大菜'], cost: 46, difficulty: 3, speed: '慢', face: 4, description: '席上可叫“发财就手”。', allergens: ['猪肉'], prep: '冷鲜' },
  { id: 'paigu', name: '豉汁蒸排骨', categories: ['热炒'], cost: 38, difficulty: 2, speed: '中', face: 3, description: '稳定家常硬菜。', allergens: ['猪肉'], prep: '冷鲜' },
  { id: 'shanbei', name: '蒜蓉粉丝蒸扇贝', categories: ['大菜'], cost: 58, difficulty: 2, speed: '快', face: 5, description: '摆盘好看，成本高。', allergens: ['海鲜'], prep: '鲜货' },
  { id: 'shicai', name: '炒时蔬', categories: ['热炒'], cost: 12, difficulty: 1, speed: '快', face: 2, description: '必须有的素菜。', allergens: [], prep: '鲜货' },
  { id: 'shengcai', name: '蚝油生菜', categories: ['热炒'], cost: 10, difficulty: 1, speed: '快', face: 2, description: '便宜不出错。', allergens: [], prep: '鲜货' },
  { id: 'litang', name: '老火例汤', categories: ['汤'], cost: 22, difficulty: 2, speed: '慢', face: 3, description: '提前两小时上火。', allergens: [], prep: '冷鲜' },
  { id: 'xiangyu', name: '香芋扣肉', categories: ['大菜'], cost: 42, difficulty: 3, speed: '慢', face: 4, description: '与梅菜扣肉二选一，避免重复。', allergens: ['猪肉'], prep: '冷鲜' },
  { id: 'nuomifan', name: '糯米饭', categories: ['主食'], cost: 15, difficulty: 2, speed: '中', face: 3, description: '管饱，升学宴必备。', allergens: [], prep: '耐储' },
  { id: 'shoutao', name: '寿桃包', categories: ['主食', '甜点'], cost: 18, difficulty: 2, speed: '中', face: 4, description: '寿宴必点，需提前订做。', allergens: [], prep: '耐储', suited: ['寿宴'] },
  { id: 'hongdou', name: '红豆糖水', categories: ['甜点'], cost: 8, difficulty: 1, speed: '快', face: 2, description: '满月、婚宴收尾。', allergens: [], prep: '耐储' },
];

export const EVENT_TYPES: Record<EventType, { minTables: number; maxTables: number; minBudget: number; maxBudget: number; note: string }> = {
  婚宴: { minTables: 18, maxTables: 30, minBudget: 688, maxBudget: 1288, note: '大菜要硬，开席要踩吉时。' },
  寿宴: { minTables: 10, maxTables: 20, minBudget: 588, maxBudget: 1088, note: '软烂清淡，少辣，寿面寿桃不能少。' },
  '满月/百日': { minTables: 8, maxTables: 15, minBudget: 488, maxBudget: 888, note: '干净喜庆，少油少辣。' },
  升学宴: { minTables: 10, maxTables: 25, minBudget: 688, maxBudget: 1188, note: '分量要足，饮料管够。' },
  '乔迁/开业': { minTables: 8, maxTables: 15, minBudget: 588, maxBudget: 999, note: '时间卡得紧，场地多在路边。' },
  白事豆腐饭: { minTables: 10, maxTables: 20, minBudget: 388, maxBudget: 688, note: '素净家常，尊重乡俗，准时。' },
};

export const STAGE_NAMES = ['搭棚生火', '备菜', '冷盘上桌', '热炒开场', '大菜压轴', '汤与主食', '甜点收尾'];
export const STAGE_TIMES = ['06:00–08:00', '08:00–11:00', '11:30', '12:00', '12:30–13:20', '13:20', '13:40'];

export const RANDOM_EVENTS: GameEvent[] = [
  {
    id: 'double-booking', title: '好日子又撞单了', description: '李记厨班也接了同村的酒，想分一单给你。',
    choices: [
      { label: '分单合作', detail: '花 ¥300 协调帮工，口碑 +3', effect: 'acceptDeal' },
      { label: '体面婉拒', detail: '保住自己的席面', effect: 'declineDeal' },
      { label: '两班硬接', detail: '多接一单，但现场品质和冷场值受损', effect: 'absorbCost' },
    ],
  },
  {
    id: 'rain', title: '雨点砸下来了', description: '院坝开始积水，后厨的棚角也在滴水。',
    choices: [
      { label: '加钱租大棚', detail: '花 ¥500，保住出菜节奏', effect: 'bigTent' },
      { label: '改到祠堂', detail: '花 ¥200，挪桌要费些功夫', effect: 'moveHall' },
      { label: '硬着头皮顶', detail: '不花钱，菜品质与冷场值受损', effect: 'absorbCost' },
    ],
  },
  {
    id: 'pork-price', title: '肉价临时上涨', description: '阿芳嫂来信：今天的肉禽每桌贵了 ¥8。',
    choices: [
      { label: '自己消化', detail: '每桌多花 ¥8，东家不添麻烦', effect: 'absorbCost' },
      { label: '换两道时蔬', detail: '省下成本，但面子分会下降', effect: 'changeMenu' },
    ],
  },
  {
    id: 'staff-leave', title: '帮工临时告假', description: '两名帮工家里有事，传菜和洗消缺人。',
    choices: [
      { label: '邻村调人', detail: '花 ¥360，马上补上两个人', effect: 'extraHands' },
      { label: '亲戚顶上', detail: '不花钱，但经验不足', effect: 'familyHelp' },
      { label: '老板亲自上', detail: '消耗 1 个决策点，勉强撑住', effect: 'absorbCost' },
    ],
  },
  {
    id: 'extra-table', title: '东家临时加桌', description: '亲戚多来了一车，东家想加 2 桌。',
    choices: [
      { label: '接下加桌', detail: '多收 2 桌餐标，食材和节奏有压力', effect: 'addTables' },
      { label: '婉拒加桌', detail: '保住节奏，东家面子略降', effect: 'declineDeal' },
    ],
  },
  {
    id: 'slow', title: '客人开始催菜', description: '前厅已经有人看表，空档有点长。',
    choices: [
      { label: '亲自盯灶', detail: '消耗 1 个决策点，下一轮更快', effect: 'rushDish' },
      { label: '送果盘安抚', detail: '花 ¥80，立刻降低冷场值', effect: 'calmGuests' },
      { label: '请东家解释', detail: '不花钱，但东家不太高兴', effect: 'absorbCost' },
    ],
  },
  {
    id: 'complaint', title: '客人吃坏肚子', description: '一位客人说不舒服，桌上气氛紧张。',
    choices: [
      { label: '陪同就医并道歉', detail: '花 ¥600，承担该承担的', effect: 'apologize' },
      { label: '推给天气', detail: '不花钱，但口碑可能大损', effect: 'deny' },
    ],
  },
  {
    id: 'wedding-deal', title: '司仪递来长期合作', description: '周司仪愿意介绍婚宴，每单抽成 10%。',
    choices: [
      { label: '签下合作', detail: '花 ¥300 介绍费，后续好评加口碑', effect: 'acceptDeal' },
      { label: '先不签', detail: '保持现在的接单方式', effect: 'declineDeal' },
    ],
  },
  {
    id: 'inspection', title: '流动餐饮检查', description: '检查员要求出示备案与培训证明。',
    choices: [
      { label: '现场补办', detail: '花 ¥2,000，取得备案', effect: 'getPermit' },
      { label: '接受罚款', detail: '花 ¥500，问题暂时过去', effect: 'payFine' },
    ],
  },
  {
    id: 'green', title: '村里倡导文明办酒', description: '减少油烟和鞭炮，可以获得文明厨班评价。',
    choices: [
      { label: '改用清洁灶具', detail: '花 ¥300，口碑 +5', effect: 'greenEvent' },
      { label: '做好清洁记录', detail: '不花钱，品质略升', effect: 'paperwork' },
    ],
  },
  {
    id: 'influencer', title: '有人架起手机直播', description: '县城美食账号来拍流水席，镜头正对着大菜。',
    choices: [
      { label: '把摆盘做足', detail: '消耗 1 个决策点，品质与口碑提升', effect: 'pose' },
      { label: '照常出菜', detail: '不打乱节奏', effect: 'focus' },
    ],
  },
  {
    id: 'old-dish', title: '老人想吃一口老味道', description: '寿星点名一道老辈做法的扣肉。',
    choices: [
      { label: '现学现做', detail: '消耗 1 个决策点，成功则大幅加分', effect: 'research' },
      { label: '请教师傅', detail: '花 ¥200，稳妥复刻', effect: 'askMaster' },
    ],
  },
];
