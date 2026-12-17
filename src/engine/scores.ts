// 效果表用基础点。恢复、风险和伤害保持比例，长期能力按当前水平递减。
// 此集合为 0..1000 的存储值。tyranny、maskCrack、宫人忠诚、官员权重、概率仍为 0..100。
// 新增效果须明确传入的是基础点还是最终点，不能直接把效果表的点数加到存储值。
const scores = new Set('beauty|cunning|talent|health|luck|prestige|ruthless|mood|family|popularity|military|favor|suspicion|bond|hostility|support|virtue'.split('|'));

export function afterEffect(key: string, current: number, points: number, creation = false, progress?:Record<string,number>) {
  if (key === 'silver') return Math.max(0, current + points);
  if (!scores.has(key)) return Math.max(0, Math.min(100, current + points));
  const volatile = ['health', 'mood', 'suspicion', 'hostility'].includes(key);
  const factor = volatile ? 10 : creation ? 6 : points < 0 ? 3 :
    key === 'bond' ? (current >= 800 ? 3 : 5) :
    current >= 950 ? 0.15 : current >= 850 ? 0.35 : current >= 650 ? 0.8 : 1.8;
  const accumulating=!!progress&&!volatile&&!creation&&points>0&&current>=650&&key!=='bond';
  const raw=Math.abs(points)*factor+(accumulating?(progress[key]??0):0);
  const amount=accumulating?Math.floor(raw+1e-9):Math.ceil(raw);
  if(accumulating)progress[key]=raw-amount;
  const change = Math.sign(points) * amount;
  return Math.max(0, Math.min(1000, current + change));
}

export function migrateScores(record: object) {
  for (const [key, value] of Object.entries(record)) {
    if (scores.has(key) && typeof value === 'number') {
      Object.assign(record, { [key]: Math.max(0, Math.min(1000, Math.round(value * 10))) });
    }
  }
}
